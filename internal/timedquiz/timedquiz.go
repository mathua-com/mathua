// Package timedquiz holds the policy for Mathua's unified timed quiz.
// Every 150 earned XP unlocks an 8-question, 15-minute closed-book assessment
// over recently learned and mastered concepts, updating FSRS scheduling and
// queueing mandatory follow-up reviews (and an earned retake) for any misses.
package timedquiz

import (
	"errors"
	"time"
)

var (
	ErrNotDue            = errors.New("timed quiz is not due")
	ErrNoCandidates      = errors.New("no studied concepts are available for a timed quiz")
	ErrNotFound          = errors.New("timed quiz not found")
	ErrExpired           = errors.New("timed quiz deadline has passed")
	ErrRetakeUnavailable = errors.New("complete follow-up reviews before retaking the timed quiz")
)

const (
	// GateXP is the amount of positive XP a learner must earn after their
	// rollout baseline (or latest completed quiz) before a timed quiz becomes due.
	GateXP = 150

	// QuizSize is the number of concepts sampled in one timed quiz.
	QuizSize = 8

	// Duration is the total server-authoritative run time (15 minutes for 8
	// closed-book questions).
	Duration = 15 * time.Minute
)

const (
	StatusActive    = "active"
	StatusCompleted = "completed"

	ItemServed     = "served"
	ItemSubmitting = "submitting"
	ItemAnswered   = "answered"
	ItemSkipped    = "skipped"
)
