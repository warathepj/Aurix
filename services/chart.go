package services

import (
	"fmt"
	"net/http"
	"time"
)

// BitcoinChartTTL keeps the 24h sparkline refresh light on the provider.
const BitcoinChartTTL = 5 * time.Minute

// BitcoinChartData holds a compact 24-hour price series.
type BitcoinChartData struct {
	Currency string    `json:"currency"`
	Prices   []float64 `json:"prices"`
	High     float64   `json:"high"`
	Low      float64   `json:"low"`
	Source   string    `json:"source"`
}

// BitcoinChartResult is the Wails-friendly chart response shape.
type BitcoinChartResult struct {
	Data      *BitcoinChartData `json:"data"`
	UpdatedAt string            `json:"updatedAt"`
	Stale     bool              `json:"stale"`
	Cached    bool              `json:"cached"`
	Error     string            `json:"error"`
}

// BitcoinChartService fetches and caches 24h BTC sparkline data per currency.
type BitcoinChartService struct {
	client      *http.Client
	thbEndpoint string
	usdEndpoint string
	thbCache    *Cache[BitcoinChartData]
	usdCache    *Cache[BitcoinChartData]
}

// NewBitcoinChartService creates a chart service with separate THB and USD caches.
func NewBitcoinChartService(client *http.Client, thbEndpoint, usdEndpoint string, logf func(string, ...any)) *BitcoinChartService {
	return &BitcoinChartService{
		client:      client,
		thbEndpoint: thbEndpoint,
		usdEndpoint: usdEndpoint,
		thbCache:    NewCache[BitcoinChartData](logf),
		usdCache:    NewCache[BitcoinChartData](logf),
	}
}

type coinGeckoChartResponse struct {
	Prices [][]float64 `json:"prices"`
}

// Get returns a 24h sparkline for THB or USD.
func (s *BitcoinChartService) Get(currency string, force bool) BitcoinChartResult {
	if currency != "usd" {
		currency = "thb"
	}
	cache := s.thbCache
	endpoint := s.thbEndpoint
	if currency == "usd" {
		cache = s.usdCache
		endpoint = s.usdEndpoint
	}
	res := cache.Do(BitcoinChartTTL, force, func() (BitcoinChartData, time.Time, bool, error) {
		return s.fetch(endpoint, currency)
	})
	return toBitcoinChartResult(res)
}

func (s *BitcoinChartService) fetch(endpoint, currency string) (BitcoinChartData, time.Time, bool, error) {
	var payload coinGeckoChartResponse
	if err := fetchJSON(s.client, endpoint, &payload); err != nil {
		return BitcoinChartData{}, time.Time{}, false, fmt.Errorf("bitcoin chart provider: %w", err)
	}

	prices := make([]float64, 0, len(payload.Prices))
	for _, point := range payload.Prices {
		if len(point) < 2 || point[1] <= 0 {
			continue
		}
		prices = append(prices, point[1])
	}
	if len(prices) < 2 {
		return BitcoinChartData{}, time.Time{}, false, fmt.Errorf("bitcoin chart provider: not enough price points")
	}

	high, low := prices[0], prices[0]
	for _, price := range prices[1:] {
		if price > high {
			high = price
		}
		if price < low {
			low = price
		}
	}

	data := BitcoinChartData{
		Currency: currency,
		Prices:   prices,
		High:     high,
		Low:      low,
		Source:   "coingecko",
	}
	return data, time.Now(), false, nil
}

func toBitcoinChartResult(res Result[BitcoinChartData]) BitcoinChartResult {
	return BitcoinChartResult{
		Data:      res.Data,
		UpdatedAt: formatTime(res.UpdatedAt),
		Stale:     res.Stale,
		Cached:    res.Cached,
		Error:     res.Error,
	}
}
