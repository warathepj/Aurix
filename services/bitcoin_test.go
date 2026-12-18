package services

import (
	"net/http"
	"net/http/httptest"
	"strings"
	"sync/atomic"
	"testing"
	"time"
)

func TestBitcoinServiceFetchAndCache(t *testing.T) {
	var requests atomic.Int32
	server := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		requests.Add(1)
		_, _ = w.Write([]byte(`{
			"bitcoin": {
				"thb": 1537755,
				"thb_24h_change": 1.5486,
				"usd": 45217,
				"usd_24h_change": -0.25,
				"last_updated_at": 1797556986
			}
		}`))
	}))
	defer server.Close()

	svc := NewBitcoinService(server.Client(), server.URL, nil)
	first := svc.Get(false, 60*time.Second)
	if first.Error != "" || first.Data == nil {
		t.Fatalf("unexpected result: %+v", first)
	}
	if first.Data.THB != 1537755 || first.Data.USD != 45217 {
		t.Fatalf("unexpected prices: %+v", first.Data)
	}
	if first.Data.THBChange24h == nil || *first.Data.THBChange24h != 1.5486 {
		t.Fatalf("unexpected THB change: %v", first.Data.THBChange24h)
	}
	if first.Data.USDChange24h == nil || *first.Data.USDChange24h != -0.25 {
		t.Fatalf("unexpected USD change: %v", first.Data.USDChange24h)
	}
	if first.UpdatedAt != "2026-12-18T01:23:06Z" {
		t.Fatalf("unexpected updatedAt: %q", first.UpdatedAt)
	}
	if first.Cached || first.Stale || first.Data.Source != "coingecko" {
		t.Fatalf("unexpected metadata: %+v", first)
	}

	second := svc.Get(false, 60*time.Second)
	if !second.Cached || requests.Load() != 1 {
		t.Fatalf("expected cached result with 1 request, got cached=%v requests=%d", second.Cached, requests.Load())
	}
}

func TestBitcoinServiceWithoutChanges(t *testing.T) {
	server := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		_, _ = w.Write([]byte(`{"bitcoin":{"thb":1500000,"usd":45000}}`))
	}))
	defer server.Close()

	res := NewBitcoinService(server.Client(), server.URL, nil).Get(false, 60*time.Second)
	if res.Data == nil || res.Error != "" {
		t.Fatalf("unexpected result: %+v", res)
	}
	if res.Data.THBChange24h != nil || res.Data.USDChange24h != nil {
		t.Fatalf("expected nil change values, got %+v", res.Data)
	}
}

func TestBitcoinServiceErrors(t *testing.T) {
	t.Run("malformed json", func(t *testing.T) {
		server := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
			_, _ = w.Write([]byte(`not json`))
		}))
		defer server.Close()
		res := NewBitcoinService(server.Client(), server.URL, nil).Get(false, 60*time.Second)
		if res.Data != nil || !strings.Contains(res.Error, "decode") {
			t.Fatalf("expected decode error, got %+v", res)
		}
	})

	t.Run("non-2xx", func(t *testing.T) {
		server := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
			http.Error(w, "rate limited", http.StatusTooManyRequests)
		}))
		defer server.Close()
		res := NewBitcoinService(server.Client(), server.URL, nil).Get(false, 60*time.Second)
		if res.Data != nil || !strings.Contains(res.Error, "429") {
			t.Fatalf("expected 429 error, got %+v", res)
		}
	})

	t.Run("missing price", func(t *testing.T) {
		server := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
			_, _ = w.Write([]byte(`{"bitcoin":{"thb":0,"usd":0}}`))
		}))
		defer server.Close()
		res := NewBitcoinService(server.Client(), server.URL, nil).Get(false, 60*time.Second)
		if res.Data != nil || !strings.Contains(res.Error, "invalid price") {
			t.Fatalf("expected invalid price error, got %+v", res)
		}
	})
}
