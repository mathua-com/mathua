// Package safearchive reads untrusted ZIP archives with bounded memory, path
// and content validation. Callers decide what the extracted text means; this
// package only rejects archives that are unsafe to read.
package safearchive

import (
	"archive/zip"
	"bytes"
	"errors"
	"fmt"
	"io"
	"os"
	"path"
	"strings"
	"unicode/utf8"
)

const (
	// SmallFileThreshold is the size below which a highly compressed file is
	// not treated as a zip bomb. Small Markdown files compress well.
	SmallFileThreshold = 64 << 10
)

var (
	ErrInvalidArchive   = errors.New("archive is invalid")
	ErrArchiveBomb      = errors.New("archive expands too much")
	ErrTooLarge         = errors.New("archive entry is too large")
	ErrUnsupportedEntry = errors.New("archive contains an unsupported entry")
	ErrSymlink          = errors.New("archive contains a symlink")
)

// Options bounds what one archive may contain. All limits are required to be
// positive except Skip, which is optional.
type Options struct {
	MaxEntries          int
	MaxFileBytes        int64
	MaxTotalBytes       int64
	MaxCompressionRatio int64
	AllowedExtensions   []string
	// Skip receives a cleaned archive path before extension and count checks.
	// It lets a caller ignore a directory such as .obsidian while still
	// rejecting unsafe paths and symlinks.
	Skip func(name string) bool
}

// Archive is the validated text content of one ZIP.
type Archive struct {
	EntryCount          int
	Files               map[string][]byte
	StrippedExecutables []string
	Skipped             []string
}

// ReadZip validates every entry in data and returns the accepted files keyed
// by cleaned archive path. Directories are not returned.
func ReadZip(data []byte, opt Options) (Archive, error) {
	if opt.MaxEntries <= 0 || opt.MaxFileBytes <= 0 || opt.MaxTotalBytes <= 0 || opt.MaxCompressionRatio <= 0 || len(opt.AllowedExtensions) == 0 {
		return Archive{}, fmt.Errorf("%w: archive limits are incomplete", ErrInvalidArchive)
	}
	zr, err := zip.NewReader(bytes.NewReader(data), int64(len(data)))
	if err != nil {
		return Archive{}, fmt.Errorf("%w: %v", ErrInvalidArchive, err)
	}
	if len(zr.File) == 0 || len(zr.File) > opt.MaxEntries {
		return Archive{}, fmt.Errorf("%w: archive entry count is outside the limit", ErrInvalidArchive)
	}
	allowed := make(map[string]bool, len(opt.AllowedExtensions))
	for _, ext := range opt.AllowedExtensions {
		allowed[strings.ToLower(ext)] = true
	}

	out := Archive{Files: make(map[string][]byte, len(zr.File))}
	var total int64
	for _, f := range zr.File {
		clean, isDir, err := cleanEntryName(f.Name)
		if err != nil {
			return Archive{}, err
		}
		mode := f.Mode()
		if mode&os.ModeSymlink != 0 || os.FileMode(f.ExternalAttrs>>16)&os.ModeSymlink != 0 {
			return Archive{}, fmt.Errorf("%w: %s", ErrSymlink, clean)
		}
		if isDir {
			continue
		}
		if opt.Skip != nil && opt.Skip(clean) {
			out.Skipped = append(out.Skipped, clean)
			continue
		}
		out.EntryCount++
		if out.EntryCount > opt.MaxEntries {
			return Archive{}, fmt.Errorf("%w: too many files", ErrInvalidArchive)
		}
		if mode.Type() != 0 && !mode.IsRegular() {
			return Archive{}, fmt.Errorf("%w: %s", ErrUnsupportedEntry, clean)
		}
		if mode.Perm()&0111 != 0 {
			out.StrippedExecutables = append(out.StrippedExecutables, clean)
		}
		if !allowed[strings.ToLower(path.Ext(clean))] {
			return Archive{}, fmt.Errorf("%w: %s", ErrUnsupportedEntry, clean)
		}
		if _, exists := out.Files[clean]; exists {
			return Archive{}, fmt.Errorf("%w: duplicate entry %s", ErrInvalidArchive, clean)
		}
		if f.UncompressedSize64 > uint64(opt.MaxFileBytes) {
			return Archive{}, fmt.Errorf("%w: %s", ErrTooLarge, clean)
		}
		if compressionTooHigh(f.UncompressedSize64, f.CompressedSize64, opt.MaxCompressionRatio) {
			return Archive{}, fmt.Errorf("%w: %s", ErrArchiveBomb, clean)
		}
		rc, err := f.Open()
		if err != nil {
			return Archive{}, fmt.Errorf("%w: open %s: %v", ErrInvalidArchive, clean, err)
		}
		content, readErr := io.ReadAll(io.LimitReader(rc, opt.MaxFileBytes+1))
		closeErr := rc.Close()
		if readErr != nil {
			return Archive{}, fmt.Errorf("%w: read %s: %v", ErrInvalidArchive, clean, readErr)
		}
		if closeErr != nil {
			return Archive{}, fmt.Errorf("%w: close %s: %v", ErrInvalidArchive, clean, closeErr)
		}
		if int64(len(content)) > opt.MaxFileBytes {
			return Archive{}, fmt.Errorf("%w: %s", ErrTooLarge, clean)
		}
		if uint64(len(content)) != f.UncompressedSize64 {
			return Archive{}, fmt.Errorf("%w: size mismatch in %s", ErrInvalidArchive, clean)
		}
		if compressionTooHigh(uint64(len(content)), f.CompressedSize64, opt.MaxCompressionRatio) {
			return Archive{}, fmt.Errorf("%w: %s", ErrArchiveBomb, clean)
		}
		if !utf8.Valid(content) || bytes.IndexByte(content, 0) >= 0 {
			return Archive{}, fmt.Errorf("%w: %s", ErrUnsupportedEntry, clean)
		}
		total += int64(len(content))
		if total > opt.MaxTotalBytes {
			return Archive{}, fmt.Errorf("%w: archive text is too large", ErrTooLarge)
		}
		out.Files[clean] = content
	}
	sortStrings(out.StrippedExecutables)
	sortStrings(out.Skipped)
	return out, nil
}

func cleanEntryName(raw string) (string, bool, error) {
	if raw == "" || strings.ContainsRune(raw, 0) || strings.Contains(raw, "\\") || strings.HasPrefix(raw, "/") {
		return "", false, fmt.Errorf("%w: unsafe entry name", ErrInvalidArchive)
	}
	isDir := strings.HasSuffix(raw, "/")
	if isDir {
		raw = strings.TrimSuffix(raw, "/")
	}
	clean := path.Clean(raw)
	if clean == "." || clean == ".." || strings.HasPrefix(clean, "../") || clean != raw {
		return "", false, fmt.Errorf("%w: unsafe entry path", ErrInvalidArchive)
	}
	for _, part := range strings.Split(clean, "/") {
		if part == "" || part == "." || part == ".." {
			return "", false, fmt.Errorf("%w: unsafe entry path", ErrInvalidArchive)
		}
	}
	return clean, isDir, nil
}

func compressionTooHigh(uncompressed, compressed uint64, ratio int64) bool {
	if uncompressed <= SmallFileThreshold {
		return false
	}
	if compressed == 0 {
		return true
	}
	return uncompressed/compressed > uint64(ratio)
}

func sortStrings(values []string) {
	for i := 1; i < len(values); i++ {
		for j := i; j > 0 && values[j] < values[j-1]; j-- {
			values[j], values[j-1] = values[j-1], values[j]
		}
	}
}
