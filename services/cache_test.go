package services

import (
	"errors"
	"sync"
	"sync/atomic"
	"testing"
	"time"
)

func TestCacheServesWithinTTLAndRefreshesExpired(t *testing.T) {
	now := time.Date(2026, 12, 17, 7, 0, 0, 0, time.UTC)
	var calls atomic.Int32
	cache := NewCache[int](nil)
	cache.now = func() time.Time { return now }

	fetch := func() (int, time.Time, bool, error) {
		return int(calls.Add(1)), now, false, nil
	}

	first := cache.Do(60*time.Second, false, fetch)
	if first.Data == nil || *first.Data != 1 || first.Cached || first.Stale {
		t.Fatalf("unexpected first result: %+v", first)
	}

	now = now.Add(30 * time.Second)
	second := cache.Do(60*time.Second, false, fetch)
	if second.Data == nil || *second.Data != 1 || !second.Cached {
		t.Fatalf("expected cached value within TTL: %+v", second)
	}
	if calls.Load() != 1 {
		t.Fatalf("expected 1 fetch, got %d", calls.Load())
	}

	now = now.Add(31 * time.Second)
	third := cache.Do(60*time.Second, false, fetch)
	if third.Data == nil || *third.Data != 2 || third.Cached {
		t.Fatalf("expected refreshed value after TTL: %+v", third)
	}
	if calls.Load() != 2 {
		t.Fatalf("expected 2 fetches, got %d", calls.Load())
	}
}

func TestCacheForceBypassesTTL(t *testing.T) {
	now := time.Date(2026, 12, 17, 7, 0, 0, 0, time.UTC)
	var calls atomic.Int32
	cache := NewCache[int](nil)
	cache.now = func() time.Time { return now }
	fetch := func() (int, time.Time, bool, error) {
		return int(calls.Add(1)), now, false, nil
	}

	_ = cache.Do(60*time.Second, false, fetch)
	forced := cache.Do(60*time.Second, true, fetch)
	if forced.Data == nil || *forced.Data != 2 || forced.Cached {
		t.Fatalf("expected forced refresh: %+v", forced)
	}
	if calls.Load() != 2 {
		t.Fatalf("expected 2 fetches, got %d", calls.Load())
	}
}

func TestCacheDeduplicatesConcurrentFetches(t *testing.T) {
	now := time.Date(2026, 12, 17, 7, 0, 0, 0, time.UTC)
	var calls atomic.Int32
	cache := NewCache[int](nil)
	cache.now = func() time.Time { return now }

	started := make(chan struct{})
	release := make(chan struct{})
	fetch := func() (int, time.Time, bool, error) {
		calls.Add(1)
		close(started)
		<-release
		return 42, now, false, nil
	}

	const goroutines = 8
	results := make(chan Result[int], goroutines)
	var wg sync.WaitGroup
	wg.Add(goroutines)
	for i := 0; i < goroutines; i++ {
		go func() {
			defer wg.Done()
			results <- cache.Do(60*time.Second, false, fetch)
		}()
	}

	<-started
	// Give the other goroutines a moment to attach to the in-flight fetch.
	time.Sleep(20 * time.Millisecond)
	close(release)
	wg.Wait()
	close(results)

	if calls.Load() != 1 {
		t.Fatalf("expected a single fetch, got %d", calls.Load())
	}
	for res := range results {
		if res.Data == nil || *res.Data != 42 || res.Error != "" {
			t.Fatalf("unexpected concurrent result: %+v", res)
		}
	}
}

func TestCachePreservesLastGoodOnFailure(t *testing.T) {
	now := time.Date(2026, 12, 17, 7, 0, 0, 0, time.UTC)
	cache := NewCache[int](nil)
	cache.now = func() time.Time { return now }

	first := cache.Do(60*time.Second, false, func() (int, time.Time, bool, error) {
		return 100, now, false, nil
	})
	if first.Data == nil || *first.Data != 100 {
		t.Fatalf("unexpected first result: %+v", first)
	}

	now = now.Add(61 * time.Second)
	failed := cache.Do(60*time.Second, false, func() (int, time.Time, bool, error) {
		return 0, time.Time{}, false, errors.New("provider unavailable")
	})
	if failed.Data == nil || *failed.Data != 100 {
		t.Fatalf("expected last good data, got %+v", failed)
	}
	if !failed.Stale || !failed.Cached || failed.Error != "provider unavailable" {
		t.Fatalf("expected stale cached error result, got %+v", failed)
	}

	recovered := cache.Do(60*time.Second, false, func() (int, time.Time, bool, error) {
		return 200, now, false, nil
	})
	if recovered.Data == nil || *recovered.Data != 200 || recovered.Stale || recovered.Error != "" {
		t.Fatalf("expected recovered fresh result, got %+v", recovered)
	}
}

func TestCacheFirstFailureReturnsNoData(t *testing.T) {
	cache := NewCache[int](nil)
	res := cache.Do(60*time.Second, false, func() (int, time.Time, bool, error) {
		return 0, time.Time{}, false, errors.New("network down")
	})
	if res.Data != nil {
		t.Fatalf("expected nil data, got %+v", res.Data)
	}
	if !res.Stale || res.Error != "network down" {
		t.Fatalf("expected stale error result, got %+v", res)
	}
}

func TestCachePropagatesProviderStaleFlag(t *testing.T) {
	now := time.Date(2026, 12, 17, 7, 0, 0, 0, time.UTC)
	cache := NewCache[int](nil)
	cache.now = func() time.Time { return now }
	fetch := func() (int, time.Time, bool, error) {
		return 5, now, true, nil
	}
	first := cache.Do(60*time.Second, false, fetch)
	if !first.Stale || first.Cached {
		t.Fatalf("expected provider stale flag on fresh fetch: %+v", first)
	}
	second := cache.Do(60*time.Second, false, fetch)
	if !second.Stale || !second.Cached {
		t.Fatalf("expected cached stale flag: %+v", second)
	}
}
