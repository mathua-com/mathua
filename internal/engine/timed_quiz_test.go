package engine

import (
	"testing"
	"time"

	"github.com/chuma-beep/mathua/internal/mastery"
	"github.com/chuma-beep/mathua/internal/storage"
	"github.com/chuma-beep/mathua/internal/timedquiz"
)

func TestTimedQuizGateAndFSRSIsolation(t *testing.T) {
	e := testEngine(t)
	st, err := e.CreateStudent("timed-quiz-learner")
	if err != nil {
		t.Fatalf("create student: %v", err)
	}
	if err := e.repo.UpsertProgress(&storage.ConceptProgress{
		StudentID:       st.ID,
		ConceptID:       "a",
		Status:          string(mastery.StatusLearning),
		Streak:          2,
		Attempts:        2,
		AvgResponseTime: 8,
		SM2EFactor:      2.5,
		SM2Interval:     3,
	}); err != nil {
		t.Fatalf("seed progress: %v", err)
	}

	if due, err := e.TimedQuizDue(st.ID); err != nil || due {
		t.Fatalf("new learner due = %v, err = %v; want false", due, err)
	}
	if err := e.repo.AwardXP(st.ID, timedquiz.GateXP-1, "test", "timed-gate-1"); err != nil {
		t.Fatalf("award xp: %v", err)
	}
	if due, err := e.TimedQuizDue(st.ID); err != nil || due {
		t.Fatalf("learner at %d XP due = %v, err = %v; want false", timedquiz.GateXP-1, due, err)
	}
	if err := e.repo.AwardXP(st.ID, 1, "test", "timed-gate-2"); err != nil {
		t.Fatalf("award final xp: %v", err)
	}
	if due, err := e.TimedQuizDue(st.ID); err != nil || !due {
		t.Fatalf("learner at gate due = %v, err = %v; want true", due, err)
	}

	run, items, err := e.StartTimedQuiz(st.ID)
	if err != nil {
		t.Fatalf("start timed quiz: %v", err)
	}
	if run == nil || len(items) == 0 {
		t.Fatalf("start returned run=%+v items=%d", run, len(items))
	}
	if run.DeadlineAt.Before(run.StartedAt.Add(timedquiz.Duration - time.Second)) {
		t.Fatalf("deadline = %v, want roughly %v after start", run.DeadlineAt, timedquiz.Duration)
	}
	resumed, resumedItems, err := e.StartTimedQuiz(st.ID)
	if err != nil {
		t.Fatalf("resume timed quiz: %v", err)
	}
	if resumed.ID != run.ID || len(resumedItems) != len(items) {
		t.Fatalf("resume returned a different run: %s vs %s", resumed.ID, run.ID)
	}

	item := items[0]
	res, err := e.SubmitTimedQuizAnswer(st.ID, item.ConceptID, item.ExpectedAnswer, item.ExpectedAnswer, 5, item.Question, item.Difficulty, "timed-sub-1")
	if err != nil {
		t.Fatalf("submit timed answer: %v", err)
	}
	if !res.Correct {
		t.Fatalf("timed answer was not correct: %+v", res)
	}
	progress, err := e.repo.GetProgress(st.ID, item.ConceptID)
	if err != nil || progress == nil {
		t.Fatalf("get progress: %+v %v", progress, err)
	}
	if progress.FSRSStability == nil || progress.FSRSDifficulty == nil || progress.NextReviewDue == nil {
		t.Fatalf("passing timed quiz should advance FSRS: stability=%v difficulty=%v due=%v", progress.FSRSStability, progress.FSRSDifficulty, progress.NextReviewDue)
	}
	if !progress.NextReviewDue.After(time.Now().UTC()) {
		t.Fatalf("passing timed quiz should schedule future review, got %v", progress.NextReviewDue)
	}
	stored := progress
	totalBefore, _, err := e.repo.GetXP(st.ID)
	if err != nil {
		t.Fatalf("get xp: %v", err)
	}
	// Replaying the same submission must not add a second attempt or XP.
	if _, err := e.SubmitTimedQuizAnswer(st.ID, item.ConceptID, item.ExpectedAnswer, item.ExpectedAnswer, 5, item.Question, item.Difficulty, "timed-sub-1"); err != nil {
		t.Fatalf("replay timed answer: %v", err)
	}
	totalAfter, _, err := e.repo.GetXP(st.ID)
	if err != nil {
		t.Fatalf("get xp after replay: %v", err)
	}
	if totalAfter != totalBefore {
		t.Fatalf("replay changed XP: %d -> %d", totalBefore, totalAfter)
	}
	progressAfter, err := e.repo.GetProgress(st.ID, item.ConceptID)
	if err != nil {
		t.Fatalf("get progress after replay: %v", err)
	}
	if progressAfter.Attempts != stored.Attempts {
		t.Fatalf("replay added an attempt: %d -> %d", stored.Attempts, progressAfter.Attempts)
	}

	// Complete the run and verify the gate is consumed: XP earned before the
	// completion does not make the next timed quiz due.
	store := e.repo.(storage.TimedQuizStore)
	if _, err := store.FinalizeTimedQuizRun(run.ID, st.ID, time.Now().UTC()); err != nil {
		t.Fatalf("finalize run: %v", err)
	}
	if due, err := e.TimedQuizDue(st.ID); err != nil || due {
		t.Fatalf("after completion due = %v, err = %v; want false", due, err)
	}
}

func TestTimedQuizMissQueuesRemediationAndUnlocksRetakeAfterReview(t *testing.T) {
	e := testEngine(t)
	st, err := e.CreateStudent("timed-quiz-retake-learner")
	if err != nil {
		t.Fatalf("create student: %v", err)
	}
	if err := e.repo.UpsertProgress(&storage.ConceptProgress{
		StudentID:       st.ID,
		ConceptID:       "a",
		Status:          string(mastery.StatusMastered),
		Streak:          3,
		Attempts:        4,
		AvgResponseTime: 8,
		SM2EFactor:      2.5,
		SM2Interval:     5,
	}); err != nil {
		t.Fatalf("seed progress: %v", err)
	}
	if err := e.repo.AwardXP(st.ID, timedquiz.GateXP, "test", "timed-retake-gate"); err != nil {
		t.Fatalf("award xp: %v", err)
	}

	run, items, err := e.StartTimedQuiz(st.ID)
	if err != nil || len(items) == 0 {
		t.Fatalf("start timed quiz: run=%+v items=%d err=%v", run, len(items), err)
	}
	item := items[0]
	store := e.repo.(storage.TimedQuizStore)
	if ok, err := store.ClaimTimedQuizItem(item.ID, run.ID, "miss-1"); err != nil || !ok {
		t.Fatalf("claim item: %v %v", ok, err)
	}
	res, err := e.SubmitTimedQuizAnswer(st.ID, item.ConceptID, "wrong-answer", item.ExpectedAnswer, 6, item.Question, item.Difficulty, "miss-1")
	if err != nil {
		t.Fatalf("submit miss: %v", err)
	}
	if res.Correct {
		t.Fatalf("expected incorrect grade")
	}
	if _, err := store.UpdateTimedQuizItem(item.ID, run.ID, "wrong-answer", "miss-1", false, 6, 0, timedquiz.ItemAnswered); err != nil {
		t.Fatalf("update item: %v", err)
	}
	completedAt := time.Now().UTC().Add(-time.Second)
	if _, err := store.FinalizeTimedQuizRun(run.ID, st.ID, completedAt); err != nil {
		t.Fatalf("finalize run: %v", err)
	}
	e.FinalizeTimedQuizEffects(st.ID, items)

	// Missed concept must be queued for follow-up remediation and FSRS lapsed.
	rem, err := e.repo.GetRemedialQueue(st.ID)
	if err != nil || len(rem) == 0 || rem[0] != item.ConceptID {
		t.Fatalf("remedial queue = %v, err = %v; want %q", rem, err, item.ConceptID)
	}
	prog, err := e.repo.GetProgress(st.ID, item.ConceptID)
	if err != nil || prog == nil || prog.NextReviewDue == nil || prog.NextReviewDue.After(time.Now().UTC().Add(time.Second)) {
		t.Fatalf("expected immediate FSRS lapse due date, got %+v", prog)
	}

	// Retake must stay locked until the missed concept is answered correctly.
	rs, err := e.TimedQuizRetakeStatus(st.ID)
	if err != nil {
		t.Fatalf("retake status: %v", err)
	}
	if rs.Available || len(rs.PendingConceptIDs) != 1 || rs.PendingConceptIDs[0] != item.ConceptID {
		t.Fatalf("retake before review = %+v, want pending=[%s]", rs, item.ConceptID)
	}
	if _, _, err := e.StartTimedQuizWithOptions(st.ID, true); err != timedquiz.ErrRetakeUnavailable {
		t.Fatalf("retake before review err = %v, want ErrRetakeUnavailable", err)
	}

	// Record a successful follow-up attempt after the quiz completed -> retake unlocks!
	sess, err := e.repo.CreateSession(st.ID)
	if err != nil {
		t.Fatalf("create session: %v", err)
	}
	if _, err := e.repo.RecordAttempt(storage.AttemptEntry{
		SessionID:      sess.ID,
		StudentID:      st.ID,
		ConceptID:      item.ConceptID,
		Answer:         item.ExpectedAnswer,
		Expected:       item.ExpectedAnswer,
		Correct:        true,
		ElapsedSeconds: 5,
		Timestamp:      time.Now().UTC(),
		Question:       item.Question,
		Source:         "practice",
	}); err != nil {
		t.Fatalf("record follow-up attempt: %v", err)
	}

	rs, err = e.TimedQuizRetakeStatus(st.ID)
	if err != nil {
		t.Fatalf("retake status after review: %v", err)
	}
	if !rs.Available || len(rs.PendingConceptIDs) != 0 {
		t.Fatalf("retake after review = %+v, want available", rs)
	}
	retakeRun, retakeItems, err := e.StartTimedQuizWithOptions(st.ID, true)
	if err != nil || retakeRun == nil || len(retakeItems) == 0 {
		t.Fatalf("start retake run: run=%+v items=%d err=%v", retakeRun, len(retakeItems), err)
	}
	if retakeRun.ID == run.ID {
		t.Fatalf("retake returned original run id %s", run.ID)
	}
}
