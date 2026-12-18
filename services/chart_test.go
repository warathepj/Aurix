package services

import (
	"net/http"
	"net/http/httptest"
	"strings"
	"sync/atomic"
	"testing"
)

func TestBitcoinChartServiceFetchesAndCachesPerCurrency(t *testing.T) {
	var thbRequests, usdRequests atomic.Int32
	handler := func(counter *atomic.Int32, body string) http.HandlerFunc {
		return func(w http.ResponseWriter, r *http.Request) {
			counter.Add(1)
			_, _ = w.Write([]byte(body))
		}
	}
	thbServer := httptest.NewServer(handler(&thbRequests, `{
		"prices": [[1797472800000, 1527876.79], [1797476400000, 1519078.94], [1797483600000, 1533715.70]]
	}`))
	defer thbServer.Close()
	usdServer := httptest.NewServer(handler(&usdRequests, `{
		"prices": [[1797472800000, 45000], [1797476400000, 44000], [1797480000000, 45500]]
	}`))
	defer usdServer.Close()

	svc := NewBitcoinChartService(thbServer.Client(), thbServer.URL, usdServer.URL, nil)

	thb := svc.Get("thb", false)
	if thb.Error != "" || thb.Data == nil {
		t.Fatalf("unexpected THB chart result: %+v", thb)
	}
	if len(thb.Data.Prices) != 3 || thb.Data.Currency != "thb" {
		t.Fatalf("unexpected THB chart data: %+v", thb.Data)
	}
	if thb.Data.High != 1533715.70 || thb.Data.Low != 1519078.94 {
		t.Fatalf("unexpected THB range: high=%v low=%v", thb.Data.High, thb.Data.Low)
	}
	if thb.Cached || thbRequests.Load() != 1 {
		t.Fatalf("expected fresh THB chart: cached=%v requests=%d", thb.Cached, thbRequests.Load())
	}

	again := svc.Get("thb", false)
	if !again.Cached || thbRequests.Load() != 1 {
		t.Fatalf("expected cached THB chart: cached=%v requests=%d", again.Cached, thbRequests.Load())
	}

	usd := svc.Get("usd", false)
	if usd.Error != "" || usd.Data == nil || usd.Data.Currency != "usd" || usd.Data.High != 45500 {
		t.Fatalf("unexpected USD chart result: %+v", usd)
	}
	if usdRequests.Load() != 1 || thbRequests.Load() != 1 {
		t.Fatalf("expected independent caches: thb=%d usd=%d", thbRequests.Load(), usdRequests.Load())
	}
}

func TestBitcoinChartServiceErrors(t *testing.T) {
	t.Run("too few points", func(t *testing.T) {
		server := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
			_, _ = w.Write([]byte(`{"prices":[[1,100]]}`))
		}))
		defer server.Close()
		res := NewBitcoinChartService(server.Client(), server.URL, server.URL, nil).Get("thb", false)
		if res.Data != nil || !strings.Contains(res.Error, "not enough price points") {
			t.Fatalf("expected point count error, got %+v", res)
		}
	})

	t.Run("non-2xx", func(t *testing.T) {
		server := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
			http.Error(w, "down", http.StatusBadGateway)
		}))
		defer server.Close()
		res := NewBitcoinChartService(server.Client(), server.URL, server.URL, nil).Get("usd", false)
		if res.Data != nil || !strings.Contains(res.Error, "502") {
			t.Fatalf("expected 502 error, got %+v", res)
		}
	})
}
