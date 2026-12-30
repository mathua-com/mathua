package storage

import (
	"context"
	"errors"
	"hash/fnv"
	"sync"
)

// DiagnosticSessionLocker serializes mutations for one durable diagnostic run
// across server replicas. The in-memory session map is per process, so two
// replicas answering the same run must take a shared lock before loading,
// mutating and saving it.
type DiagnosticSessionLocker interface {
	LockDiagnosticSession(ctx context.Context, id string) (unlock func(), err error)
}

var _ DiagnosticSessionLocker = (*SQLiteStore)(nil)
var _ DiagnosticSessionLocker = (*PostgresStore)(nil)

type keyedDiagnosticLock struct {
	mu   sync.Mutex
	refs int
}

var (
	diagnosticLocksMu sync.Mutex
	diagnosticLocks   = make(map[string]*keyedDiagnosticLock)
)

// SQLite is single-process in production and test deployments, so a keyed
// in-process mutex is sufficient. The map is reference counted so finished
// sessions do not accumulate lock entries forever.
func (s *SQLiteStore) LockDiagnosticSession(_ context.Context, id string) (func(), error) {
	if id == "" {
		return nil, errors.New("diagnostic lock: empty session id")
	}
	diagnosticLocksMu.Lock()
	lock := diagnosticLocks[id]
	if lock == nil {
		lock = &keyedDiagnosticLock{}
		diagnosticLocks[id] = lock
	}
	lock.refs++
	diagnosticLocksMu.Unlock()

	lock.mu.Lock()
	var once sync.Once
	return func() {
		once.Do(func() {
			lock.mu.Unlock()
			diagnosticLocksMu.Lock()
			lock.refs--
			if lock.refs == 0 {
				delete(diagnosticLocks, id)
			}
			diagnosticLocksMu.Unlock()
		})
	}, nil
}

func diagnosticLockKey(id string) int64 {
	h := fnv.New64a()
	_, _ = h.Write([]byte("mathua-diagnostic-session:"))
	_, _ = h.Write([]byte(id))
	return int64(h.Sum64())
}

// Postgres holds a transaction-scoped advisory lock for the duration of one
// diagnostic request. Opening a transaction pins one PgBouncer backend on
// Neon's transaction-pooling endpoint so rollback always releases the lock on
// the same backend, and a lost connection, timeout or crash releases it
// automatically. Session-scoped pg_advisory_lock leaks across pooled backends
// whenever pg_advisory_unlock lands on a different backend.
func (s *PostgresStore) LockDiagnosticSession(ctx context.Context, id string) (func(), error) {
	if id == "" {
		return nil, errors.New("diagnostic lock: empty session id")
	}
	tx, err := s.db.BeginTx(ctx, nil)
	if err != nil {
		return nil, err
	}
	if _, err := tx.ExecContext(ctx, `SET LOCAL lock_timeout = '15s'`); err != nil {
		_ = tx.Rollback()
		return nil, err
	}
	key := diagnosticLockKey(id)
	if _, err := tx.ExecContext(ctx, `SELECT pg_advisory_xact_lock($1)`, key); err != nil {
		_ = tx.Rollback()
		return nil, err
	}
	var once sync.Once
	return func() {
		once.Do(func() {
			_ = tx.Rollback()
		})
	}, nil
}
