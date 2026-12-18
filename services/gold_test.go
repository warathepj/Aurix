package services

import (
	"math"
	"net/http"
	"net/http/httptest"
	"strings"
	"sync/atomic"
	"testing"
	"time"
)

func TestTroyOunceToGram(t *testing.T) {
	got := TroyOunceToGram(3704.22)
	want := 3704.22 / 31.1035
	if math.Abs(got-want) > 1e-12 {
		t.Fatalf("TroyOunceToGram() = %v, want %v", got, want)
	}
	if math.Abs(got-119.0934) > 0.001 {
		t.Fatalf("TroyOunceToGram() = %v, expected about 119.0934", got)
	}
	if got := TroyOunceToGram(0); got != 0 {
		t.Fatalf("expected 0, got %v", got)
	}
}

func TestHTTPClientHasTimeout(t *testing.T) {
	if got := HTTPClient().Timeout; got != 10*time.Second {
		t.Fatalf("HTTPClient timeout = %v, want 10s", got)
	}
}

func TestGoldServiceFetchesAndCaches(t *testing.T) {
	var requests atomic.Int32
	server := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		requests.Add(1)
		w.Header().Set("Content-Type", "application/json")
		_, _ = w.Write([]byte(`{
			"spot_usd_oz": 3704.219971,
			"stale": false,
			"price_as_of": "2026-12-18T01:22:38.000Z",
			"updated_at": "2026-12-18T01:23:01.349Z",
			"source": "xaus.com",
			"data_state": {"status": "fresh", "as_of": "2026-12-18T01:22:38.000Z", "source": "upstream", "age_seconds": 23}
		}`))
	}))
	defer server.Close()

	svc := NewGoldService(server.Client(), server.URL, nil)
	first := svc.Get(false)
	if first.Error != "" || first.Data == nil {
		t.Fatalf("unexpected result: %+v", first)
	}
	if first.Data.Symbol != "XAU/USD" || first.Data.Currency != "USD" || first.Data.Unit != "troy_oz" {
		t.Fatalf("unexpected metadata: %+v", first.Data)
	}
	if math.Abs(first.Data.PriceUSD-3704.219971) > 1e-9 {
		t.Fatalf("unexpected price: %v", first.Data.PriceUSD)
	}
	if math.Abs(first.Data.PerGramUSD-TroyOunceToGram(3704.219971)) > 1e-9 {
		t.Fatalf("unexpected per gram price: %v", first.Data.PerGramUSD)
	}
	if first.Cached || first.Stale {
		t.Fatalf("expected fresh non-cached result: %+v", first)
	}
	if first.UpdatedAt != "2026-12-18T01:22:38Z" {
		t.Fatalf("unexpected updatedAt: %q", first.UpdatedAt)
	}

	second := svc.Get(false)
	if !second.Cached || second.Error != "" {
		t.Fatalf("expected cached second result: %+v", second)
	}
	if requests.Load() != 1 {
		t.Fatalf("expected 1 provider request, got %d", requests.Load())
	}

	third := svc.Get(true)
	if third.Cached {
		t.Fatalf("expected forced refresh: %+v", third)
	}
	if requests.Load() != 2 {
		t.Fatalf("expected 2 provider requests, got %d", requests.Load())
	}
}

func TestGoldServiceMarksProviderStale(t *testing.T) {
	server := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		_, _ = w.Write([]byte(`{"spot_usd_oz": 4000.5, "stale": true, "data_state": {"status": "stale"}}`))
	}))
	defer server.Close()

	svc := NewGoldService(server.Client(), server.URL, nil)
	res := svc.Get(false)
	if res.Error != "" || res.Data == nil || !res.Stale {
		t.Fatalf("expected stale provider result, got %+v", res)
	}
}

func TestGoldServiceErrors(t *testing.T) {
	t.Run("non-2xx", func(t *testing.T) {
		server := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
			http.Error(w, "upstream down", http.StatusServiceUnavailable)
		}))
		defer server.Close()
		res := NewGoldService(server.Client(), server.URL, nil).Get(false)
		if res.Data != nil || res.Error == "" || !strings.Contains(res.Error, "503") {
			t.Fatalf("expected 503 error result, got %+v", res)
		}
	})

	t.Run("malformed json", func(t *testing.T) {
		server := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
			_, _ = w.Write([]byte(`{"spot_usd_oz": `))
		}))
		defer server.Close()
		res := NewGoldService(server.Client(), server.URL, nil).Get(false)
		if res.Data != nil || !strings.Contains(res.Error, "decode") {
			t.Fatalf("expected decode error result, got %+v", res)
		}
	})

	t.Run("invalid price", func(t *testing.T) {
		server := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
			_, _ = w.Write([]byte(`{"spot_usd_oz": 0}`))
		}))
		defer server.Close()
		res := NewGoldService(server.Client(), server.URL, nil).Get(false)
		if res.Data != nil || !strings.Contains(res.Error, "invalid spot price") {
			t.Fatalf("expected invalid price error, got %+v", res)
		}
	})

	t.Run("unavailable state", func(t *testing.T) {
		server := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
			_, _ = w.Write([]byte(`{"spot_usd_oz": 3700, "data_state": {"status": "unavailable"}}`))
		}))
		defer server.Close()
		res := NewGoldService(server.Client(), server.URL, nil).Get(false)
		if res.Data != nil || !strings.Contains(res.Error, "unavailable") {
			t.Fatalf("expected unavailable error, got %+v", res)
		}
	})

	t.Run("timeout", func(t *testing.T) {
		server := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
			select {
			case <-r.Context().Done():
			case <-time.After(200 * time.Millisecond):
			}
			_, _ = w.Write([]byte(`{"spot_usd_oz": 3700}`))
		}))
		defer server.Close()
		client := server.Client()
		client.Timeout = 25 * time.Millisecond
		start := time.Now()
		res := NewGoldService(client, server.URL, nil).Get(false)
		if res.Data != nil || res.Error == "" {
			t.Fatalf("expected timeout error result, got %+v", res)
		}
		if elapsed := time.Since(start); elapsed > time.Second {
			t.Fatalf("timeout took too long: %v", elapsed)
		}
	})
}
