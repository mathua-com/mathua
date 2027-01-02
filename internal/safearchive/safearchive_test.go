package safearchive

import (
	"archive/zip"
	"bytes"
	"errors"
	"os"
	"strings"
	"testing"
)

type testEntry struct {
	name    string
	content []byte
	mode    os.FileMode
}

func makeTestZip(t *testing.T, entries ...testEntry) []byte {
	t.Helper()
	var buf bytes.Buffer
	writer := zip.NewWriter(&buf)
	for _, entry := range entries {
		header := &zip.FileHeader{Name: entry.name, Method: zip.Deflate}
		if entry.mode != 0 {
			header.SetMode(entry.mode)
		}
		w, err := writer.CreateHeader(header)
		if err != nil {
			t.Fatalf("create zip entry %q: %v", entry.name, err)
		}
		if _, err := w.Write(entry.content); err != nil {
			t.Fatalf("write zip entry %q: %v", entry.name, err)
		}
	}
	if err := writer.Close(); err != nil {
		t.Fatalf("close zip: %v", err)
	}
	return buf.Bytes()
}

func baseOptions() Options {
	return Options{
		MaxEntries:          10,
		MaxFileBytes:        1 << 20,
		MaxTotalBytes:       4 << 20,
		MaxCompressionRatio: 1000,
		AllowedExtensions:   []string{".md", ".txt"},
	}
}

func TestReadZipReadsFilesAndRecordsMetadata(t *testing.T) {
	data := makeTestZip(t,
		testEntry{name: "notes/a.md", content: []byte("alpha")},
		testEntry{name: "notes/b.txt", content: []byte("beta"), mode: 0755},
		testEntry{name: ".obsidian/app.json", content: []byte("{}")},
	)
	opts := baseOptions()
	opts.Skip = func(name string) bool { return strings.HasPrefix(name, ".obsidian/") }
	archive, err := ReadZip(data, opts)
	if err != nil {
		t.Fatalf("ReadZip: %v", err)
	}
	if archive.EntryCount != 2 {
		t.Fatalf("EntryCount = %d, want 2", archive.EntryCount)
	}
	if string(archive.Files["notes/a.md"]) != "alpha" {
		t.Fatalf("a.md = %q", archive.Files["notes/a.md"])
	}
	if string(archive.Files["notes/b.txt"]) != "beta" {
		t.Fatalf("b.txt = %q", archive.Files["notes/b.txt"])
	}
	if len(archive.StrippedExecutables) != 1 || archive.StrippedExecutables[0] != "notes/b.txt" {
		t.Fatalf("StrippedExecutables = %v", archive.StrippedExecutables)
	}
	if len(archive.Skipped) != 1 || archive.Skipped[0] != ".obsidian/app.json" {
		t.Fatalf("Skipped = %v", archive.Skipped)
	}
}

func TestReadZipRejectsInvalidOptionsAndArchives(t *testing.T) {
	for _, mutate := range []func(*Options){
		func(o *Options) { o.MaxEntries = 0 },
		func(o *Options) { o.MaxFileBytes = 0 },
		func(o *Options) { o.MaxTotalBytes = 0 },
		func(o *Options) { o.MaxCompressionRatio = 0 },
		func(o *Options) { o.AllowedExtensions = nil },
	} {
		opts := baseOptions()
		mutate(&opts)
		data := makeTestZip(t, testEntry{name: "a.md", content: []byte("a")})
		if _, err := ReadZip(data, opts); !errors.Is(err, ErrInvalidArchive) {
			t.Errorf("options error = %v, want ErrInvalidArchive", err)
		}
	}
	if _, err := ReadZip([]byte("not a zip"), baseOptions()); !errors.Is(err, ErrInvalidArchive) {
		t.Errorf("malformed zip error = %v, want ErrInvalidArchive", err)
	}
	empty := makeTestZip(t)
	if _, err := ReadZip(empty, baseOptions()); !errors.Is(err, ErrInvalidArchive) {
		t.Errorf("empty archive error = %v, want ErrInvalidArchive", err)
	}
	tooMany := makeTestZip(t,
		testEntry{name: "a.md", content: []byte("a")},
		testEntry{name: "b.md", content: []byte("b")},
	)
	opts := baseOptions()
	opts.MaxEntries = 1
	if _, err := ReadZip(tooMany, opts); !errors.Is(err, ErrInvalidArchive) {
		t.Errorf("too many entries error = %v, want ErrInvalidArchive", err)
	}
}

func TestReadZipRejectsUnsafeNames(t *testing.T) {
	for _, name := range []string{
		"../evil.md",
		"/abs.md",
		"a/../b.md",
		"a//b.md",
		`a\b.md`,
		"./a.md",
	} {
		data := makeTestZip(t, testEntry{name: name, content: []byte("x")})
		if _, err := ReadZip(data, baseOptions()); !errors.Is(err, ErrInvalidArchive) {
			t.Errorf("name %q error = %v, want ErrInvalidArchive", name, err)
		}
	}
}

func TestReadZipRejectsSymlinkAndUnsupportedEntries(t *testing.T) {
	symlink := makeTestZip(t, testEntry{name: "link.md", content: []byte("x"), mode: os.ModeSymlink | 0777})
	if _, err := ReadZip(symlink, baseOptions()); !errors.Is(err, ErrSymlink) {
		t.Errorf("symlink error = %v, want ErrSymlink", err)
	}
	script := makeTestZip(t, testEntry{name: "run.sh", content: []byte("x")})
	if _, err := ReadZip(script, baseOptions()); !errors.Is(err, ErrUnsupportedEntry) {
		t.Errorf("unsupported extension error = %v, want ErrUnsupportedEntry", err)
	}
}

func TestReadZipRejectsDuplicates(t *testing.T) {
	data := makeTestZip(t,
		testEntry{name: "a.md", content: []byte("one")},
		testEntry{name: "a.md", content: []byte("two")},
	)
	if _, err := ReadZip(data, baseOptions()); !errors.Is(err, ErrInvalidArchive) {
		t.Errorf("duplicate error = %v, want ErrInvalidArchive", err)
	}
}

func TestReadZipEnforcesSizesAndCompressionRatio(t *testing.T) {
	large := makeTestZip(t, testEntry{name: "a.md", content: []byte("abcdefghij")})
	opts := baseOptions()
	opts.MaxFileBytes = 4
	if _, err := ReadZip(large, opts); !errors.Is(err, ErrTooLarge) {
		t.Errorf("file size error = %v, want ErrTooLarge", err)
	}

	bomb := makeTestZip(t, testEntry{name: "a.md", content: bytes.Repeat([]byte("a"), 300<<10)})
	opts = baseOptions()
	opts.MaxCompressionRatio = 10
	if _, err := ReadZip(bomb, opts); !errors.Is(err, ErrArchiveBomb) {
		t.Errorf("compression bomb error = %v, want ErrArchiveBomb", err)
	}

	first := makeTestZip(t, testEntry{name: "a.md", content: bytes.Repeat([]byte("a"), 6000)})
	opts = baseOptions()
	opts.MaxFileBytes = 10 << 10
	opts.MaxTotalBytes = 5 << 10
	opts.MaxCompressionRatio = 100000
	opts.MaxEntries = 10
	if _, err := ReadZip(first, opts); !errors.Is(err, ErrTooLarge) {
		t.Errorf("total size error = %v, want ErrTooLarge", err)
	}

	data := makeTestZip(t,
		testEntry{name: "a.md", content: bytes.Repeat([]byte("a"), 4000)},
		testEntry{name: "b.md", content: bytes.Repeat([]byte("b"), 4000)},
	)
	opts = baseOptions()
	opts.MaxFileBytes = 10 << 10
	opts.MaxTotalBytes = 5 << 10
	opts.MaxCompressionRatio = 100000
	if _, err := ReadZip(data, opts); !errors.Is(err, ErrTooLarge) {
		t.Errorf("cumulative size error = %v, want ErrTooLarge", err)
	}
}

func TestReadZipRejectsInvalidText(t *testing.T) {
	invalid := makeTestZip(t, testEntry{name: "a.md", content: []byte{0xff, 0xfe}})
	if _, err := ReadZip(invalid, baseOptions()); !errors.Is(err, ErrUnsupportedEntry) {
		t.Errorf("invalid utf8 error = %v, want ErrUnsupportedEntry", err)
	}
	nul := makeTestZip(t, testEntry{name: "a.md", content: []byte("a\x00b")})
	if _, err := ReadZip(nul, baseOptions()); !errors.Is(err, ErrUnsupportedEntry) {
		t.Errorf("nul error = %v, want ErrUnsupportedEntry", err)
	}
}
