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

func TestFixedDecimalKeyDoesNotUseRelativeToleranceWindow(t *testing.T) {
	r := NewRouter()
	if res := r.Grade(GradingNumeric, "9218138713.786", "9218138721.036"); res.Correct {
		t.Fatalf("fixed decimal key wrongly accepted an answer 7.25 away: %+v", res)
	}
	if res := r.Grade(GradingNumeric, "9218138713.786", "9218138713.786"); !res.Correct {
		t.Fatalf("fixed decimal key should accept its own value: %+v", res)
	}
}
