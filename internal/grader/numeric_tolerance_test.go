package grader

import "testing"

func TestExactIntegerKeyRejectsRelativeToleranceWindow(t *testing.T) {
	r := NewRouter()
	for _, tc := range []struct{ key, answer string }{
		{"10000000000000", "10000000007.25"},
		{"10000000000000", "10000000007"},
	} {
		res := r.Grade(GradingNumeric, tc.key, tc.answer)
		if res.Correct {
			t.Fatalf("key %q wrongly accepted %q", tc.key, tc.answer)
		}
	}
	if res := r.Grade(GradingNumeric, "4", "4.0"); !res.Correct {
		t.Fatalf("integer key should accept 4.0: %+v", res)
	}
}
