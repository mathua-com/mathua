package ai

import (
	"bufio"
	"io"
	"strings"
)

// sseReader reads server-sent events from a response body. It keeps only the
// event name and data lines; comments and other fields are ignored.
type sseReader struct {
	r *bufio.Reader
}

func newSSEReader(r io.Reader) *sseReader {
	return &sseReader{r: bufio.NewReaderSize(r, 4096)}
}

// next returns the next event's name and joined data. A blank line terminates
// an event. io.EOF is returned when no event remains.
func (s *sseReader) next() (string, string, error) {
	var event string
	var data []string
	for {
		line, err := s.r.ReadString('\n')
		if len(line) > 0 {
			line = strings.TrimSuffix(line, "\n")
			line = strings.TrimSuffix(line, "\r")
			switch {
			case line == "":
				if event != "" || len(data) > 0 {
					return event, strings.Join(data, "\n"), nil
				}
			case strings.HasPrefix(line, ":"):
				// SSE comment or keepalive.
			case strings.HasPrefix(line, "event:"):
				event = strings.TrimSpace(strings.TrimPrefix(line, "event:"))
			case strings.HasPrefix(line, "data:"):
				v := strings.TrimPrefix(line, "data:")
				v = strings.TrimPrefix(v, " ")
				data = append(data, v)
			}
		}
		if err != nil {
			if err == io.EOF {
				if event != "" || len(data) > 0 {
					return event, strings.Join(data, "\n"), nil
				}
				return "", "", io.EOF
			}
			return "", "", err
		}
	}
}
