package storage

import (
	"context"
	"database/sql"
	"database/sql/driver"
	"errors"
	"io"
	"strings"
	"sync"
	"testing"
	"time"
)

// txPoolerBackend simulates a single PostgreSQL backend process sitting behind
// a PgBouncer-style transaction pooler (such as Neon's pooled endpoint).
//
// Session-scoped advisory locks live on the backend process until that exact
// backend runs pg_advisory_unlock. Transaction-scoped advisory locks live on
// the pinned backend only until Commit or Rollback.
type txPoolerState struct {
	mu           sync.Mutex
	cond         *sync.Cond
	backends     int
	nextBackend  int
	sessionOwner map[int64]int // key -> backend id holding pg_advisory_lock
	sessionDepth map[int64]int
	xactOwner    map[int64]int // key -> backend id holding pg_advisory_xact_lock
}

func newTxPoolerState(backends int) *txPoolerState {
	st := &txPoolerState{
		backends:     backends,
		sessionOwner: make(map[int64]int),
		sessionDepth: make(map[int64]int),
		xactOwner:    make(map[int64]int),
	}
	st.cond = sync.NewCond(&st.mu)
	return st
}

func (p *txPoolerState) pickBackend() int {
	p.mu.Lock()
	defer p.mu.Unlock()
	id := p.nextBackend % p.backends
	p.nextBackend++
	return id
}

func (p *txPoolerState) lockKey(ctx context.Context, backend int, key int64, xact bool) error {
	done := make(chan struct{})
	go func() {
		select {
		case <-ctx.Done():
			p.mu.Lock()
			p.cond.Broadcast()
			p.mu.Unlock()
		case <-done:
		}
	}()
	defer close(done)

	p.mu.Lock()
	defer p.mu.Unlock()
	for {
		if ctx.Err() != nil {
			return ctx.Err()
		}
		if owner, held := p.sessionOwner[key]; held && owner != backend {
			p.cond.Wait()
			continue
		}
		if owner, held := p.xactOwner[key]; held && owner != backend {
			p.cond.Wait()
			continue
		}
		if xact {
			p.xactOwner[key] = backend
		} else {
			p.sessionOwner[key] = backend
			p.sessionDepth[key]++
		}
		return nil
	}
}

func (p *txPoolerState) unlockSession(backend int, key int64) {
	p.mu.Lock()
	defer p.mu.Unlock()
	// PgBouncer transaction pooling: if the unlock lands on a different backend
	// than the one holding the session lock, Postgres returns false and leaves
	// the lock leaked on the original backend.
	if owner, held := p.sessionOwner[key]; held && owner == backend {
		p.sessionDepth[key]--
		if p.sessionDepth[key] <= 0 {
			delete(p.sessionOwner, key)
			delete(p.sessionDepth, key)
			p.cond.Broadcast()
		}
	}
}

func (p *txPoolerState) releaseXact(backend int) {
	p.mu.Lock()
	defer p.mu.Unlock()
	released := false
	for k, owner := range p.xactOwner {
		if owner == backend {
			delete(p.xactOwner, k)
			released = true
		}
	}
	if released {
		p.cond.Broadcast()
	}
}

func (p *txPoolerState) leakedSessionLocks() int {
	p.mu.Lock()
	defer p.mu.Unlock()
	return len(p.sessionOwner)
}

type txPoolerConnector struct{ state *txPoolerState }

func (c *txPoolerConnector) Connect(context.Context) (driver.Conn, error) {
	return &txPoolerConn{state: c.state, pinnedBackend: -1}, nil
}
func (c *txPoolerConnector) Driver() driver.Driver { return txPoolerDriver{} }

type txPoolerDriver struct{}

func (txPoolerDriver) Open(string) (driver.Conn, error) {
	return nil, errors.New("use sql.OpenDB with txPoolerConnector")
}

type txPoolerConn struct {
	state         *txPoolerState
	pinnedBackend int
}

func (c *txPoolerConn) Prepare(string) (driver.Stmt, error) { return nil, errors.New("unsupported") }
func (c *txPoolerConn) Close() error                        { return nil }
func (c *txPoolerConn) Begin() (driver.Tx, error) {
	return c.BeginTx(context.Background(), driver.TxOptions{})
}

func (c *txPoolerConn) BeginTx(_ context.Context, _ driver.TxOptions) (driver.Tx, error) {
	// PgBouncer pins a single backend for the lifetime of the transaction.
	c.pinnedBackend = c.state.pickBackend()
	return &txPoolerTx{conn: c}, nil
}

func (c *txPoolerConn) ExecContext(ctx context.Context, query string, args []driver.NamedValue) (driver.Result, error) {
	backend := c.pinnedBackend
	if backend < 0 {
		// Standalone statement outside a transaction: pooler assigns the next
		// available backend connection.
		backend = c.state.pickBackend()
	}
	q := strings.ToLower(strings.TrimSpace(query))
	switch {
	case strings.Contains(q, "set local lock_timeout"):
		if c.pinnedBackend < 0 {
			return nil, errors.New("SET LOCAL outside transaction")
		}
		return driver.RowsAffected(0), nil
	case strings.Contains(q, "pg_advisory_xact_lock"):
		if c.pinnedBackend < 0 {
			return nil, errors.New("pg_advisory_xact_lock outside transaction")
		}
		key, _ := args[0].Value.(int64)
		if err := c.state.lockKey(ctx, backend, key, true); err != nil {
			return nil, err
		}
		return driver.RowsAffected(0), nil
	case strings.Contains(q, "pg_advisory_lock"):
		key, _ := args[0].Value.(int64)
		if err := c.state.lockKey(ctx, backend, key, false); err != nil {
			return nil, err
		}
		return driver.RowsAffected(0), nil
	case strings.Contains(q, "pg_advisory_unlock"):
		key, _ := args[0].Value.(int64)
		c.state.unlockSession(backend, key)
		return driver.RowsAffected(0), nil
	default:
		return driver.RowsAffected(0), nil
	}
}

func (c *txPoolerConn) QueryContext(context.Context, string, []driver.NamedValue) (driver.Rows, error) {
	return &emptyRows{}, nil
}

type txPoolerTx struct{ conn *txPoolerConn }

func (t *txPoolerTx) Commit() error {
	b := t.conn.pinnedBackend
	t.conn.pinnedBackend = -1
	if b >= 0 {
		t.conn.state.releaseXact(b)
	}
	return nil
}

func (t *txPoolerTx) Rollback() error {
	return t.Commit()
}

type emptyRows struct{}

func (*emptyRows) Columns() []string         { return nil }
func (*emptyRows) Close() error              { return nil }
func (*emptyRows) Next([]driver.Value) error { return io.EOF }

// Regression test for production Neon PgBouncer deadlocks:
// Session-scoped pg_advisory_lock leaks across transaction-pooled backends when
// pg_advisory_unlock lands on a different backend, causing later answers (and
// skip/retry/resume) on the same diagnostic session to block until timeout.
func TestPostgresDiagnosticLock_SurvivesTransactionPooler(t *testing.T) {
	pooler := newTxPoolerState(3)
	db := sql.OpenDB(&txPoolerConnector{state: pooler})
	t.Cleanup(func() { _ = db.Close() })
	store := &PostgresStore{db: db}

	// Simulate answering 6 sequential questions on the same diagnostic session
	// through a 3-backend PgBouncer transaction pooler.
	for i := 1; i <= 6; i++ {
		ctx, cancel := context.WithTimeout(context.Background(), 200*time.Millisecond)
		unlock, err := store.LockDiagnosticSession(ctx, "3166c5ca-5ff7-45e5-9d1d-e71049637b8e")
		if err != nil {
			cancel()
			t.Fatalf("answer %d deadlocked acquiring diagnostic lock through transaction pooler: %v", i, err)
		}
		unlock()
		cancel()
	}

	if leaked := pooler.leakedSessionLocks(); leaked != 0 {
		t.Fatalf("leaked %d session-scoped advisory locks on pooled backends", leaked)
	}
}

func TestPostgresDiagnosticLock_ContextCancelReleasesWithoutLeak(t *testing.T) {
	pooler := newTxPoolerState(3)
	db := sql.OpenDB(&txPoolerConnector{state: pooler})
	t.Cleanup(func() { _ = db.Close() })
	store := &PostgresStore{db: db}

	ctx, cancel := context.WithCancel(context.Background())
	unlock, err := store.LockDiagnosticSession(ctx, "run-cancel")
	if err != nil {
		cancel()
		t.Fatalf("acquire lock: %v", err)
	}
	// Cancel the request context (simulating client disconnect or gradingTimeout)
	// before unlock runs, then verify a subsequent request acquires cleanly.
	cancel()
	unlock()

	ctx2, cancel2 := context.WithTimeout(context.Background(), 200*time.Millisecond)
	defer cancel2()
	unlock2, err := store.LockDiagnosticSession(ctx2, "run-cancel")
	if err != nil {
		t.Fatalf("re-acquire after context cancel failed: %v", err)
	}
	unlock2()
}

func TestPostgresDiagnosticLock_SerializesConcurrentCallersOnPooler(t *testing.T) {
	pooler := newTxPoolerState(3)
	db := sql.OpenDB(&txPoolerConnector{state: pooler})
	t.Cleanup(func() { _ = db.Close() })
	store := &PostgresStore{db: db}

	unlock1, err := store.LockDiagnosticSession(context.Background(), "run-concurrent")
	if err != nil {
		t.Fatalf("first lock: %v", err)
	}

	acquired := make(chan error, 1)
	go func() {
		ctx, cancel := context.WithTimeout(context.Background(), 2*time.Second)
		defer cancel()
		unlock2, lockErr := store.LockDiagnosticSession(ctx, "run-concurrent")
		if lockErr == nil {
			unlock2()
		}
		acquired <- lockErr
	}()

	select {
	case err := <-acquired:
		t.Fatalf("second caller acquired lock before first released (err=%v)", err)
	case <-time.After(40 * time.Millisecond):
	}

	unlock1()

	select {
	case err := <-acquired:
		if err != nil {
			t.Fatalf("second caller failed after release: %v", err)
		}
	case <-time.After(2 * time.Second):
		t.Fatal("second caller stayed blocked after first released")
	}
}
