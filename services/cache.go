package services

import (
	"sync"
	"time"
)

// Result is the internal outcome of a cached data fetch. App-level methods
// convert it into the JSON-friendly result shapes bound to the frontend.
type Result[T any] struct {
	Data      *T
	UpdatedAt time.Time
	Cached    bool
	Stale     bool
	Error     string
}

// Cache keeps the last successful value and deduplicates concurrent refreshes.
type Cache[T any] struct {
	mu            sync.Mutex
	data          *T
	updatedAt     time.Time
	fetchedAt     time.Time
	providerStale bool
	loaded        bool
	inFlight      chan struct{}
	lastErr       error
	now           func() time.Time
	logf          func(string, ...any)
}

// NewCache builds an empty cache. logf may be nil.
func NewCache[T any](logf func(string, ...any)) *Cache[T] {
	if logf == nil {
		logf = func(string, ...any) {}
	}
	return &Cache[T]{now: time.Now, logf: logf}
}

// Do returns a fresh cached value when possible, otherwise runs fetch. Only one
// fetch can run at a time; concurrent callers wait for the active refresh.
// Failed refreshes preserve the last successful value and mark it stale.
func (c *Cache[T]) Do(ttl time.Duration, force bool, fetch func() (T, time.Time, bool, error)) Result[T] {
	for {
		c.mu.Lock()

		if c.inFlight != nil {
			wait := c.inFlight
			c.mu.Unlock()
			<-wait
			c.mu.Lock()
			res := c.snapshotLocked(true)
			c.mu.Unlock()
			return res
		}

		if c.loaded && !force && c.now().Sub(c.fetchedAt) < ttl {
			res := c.snapshotLocked(true)
			c.mu.Unlock()
			return res
		}

		inFlight := make(chan struct{})
		c.inFlight = inFlight
		c.mu.Unlock()

		data, updatedAt, providerStale, err := fetch()

		c.mu.Lock()
		if err != nil {
			c.lastErr = err
			c.logf("refresh failed: %v", err)
			res := c.snapshotLocked(c.loaded)
			c.inFlight = nil
			close(inFlight)
			c.mu.Unlock()
			return res
		}

		if updatedAt.IsZero() {
			updatedAt = c.now()
		}
		c.data = &data
		c.updatedAt = updatedAt
		c.fetchedAt = c.now()
		c.providerStale = providerStale
		c.loaded = true
		c.lastErr = nil

		res := c.snapshotLocked(false)
		c.inFlight = nil
		close(inFlight)
		c.mu.Unlock()
		return res
	}
}

func (c *Cache[T]) snapshotLocked(cached bool) Result[T] {
	res := Result[T]{
		UpdatedAt: c.updatedAt,
		Cached:    cached && c.loaded,
	}
	if c.lastErr != nil {
		res.Error = c.lastErr.Error()
	}
	if !c.loaded {
		res.Stale = true
		res.Cached = false
		return res
	}
	value := *c.data
	res.Data = &value
	res.Stale = c.providerStale || c.lastErr != nil
	return res
}
