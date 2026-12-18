package services

import (
	"fmt"
	"net/http"
	"time"
)

// BitcoinData contains BTC prices in THB and USD plus 24h changes.
type BitcoinData struct {
	THB          float64  `json:"thb"`
	USD          float64  `json:"usd"`
	THBChange24h *float64 `json:"thbChange24h"`
	USDChange24h *float64 `json:"usdChange24h"`
	LastUpdated  string   `json:"lastUpdated"`
	Source       string   `json:"source"`
}

// BitcoinResult is the Wails-friendly response shape.
type BitcoinResult struct {
	Data      *BitcoinData `json:"data"`
	UpdatedAt string       `json:"updatedAt"`
	Stale     bool         `json:"stale"`
	Cached    bool         `json:"cached"`
	Error     string       `json:"error"`
}

// BitcoinService fetches and caches CoinGecko BTC market data.
type BitcoinService struct {
	client   *http.Client
	endpoint string
	cache    *Cache[BitcoinData]
}

// NewBitcoinService creates a Bitcoin market-data service.
func NewBitcoinService(client *http.Client, endpoint string, logf func(string, ...any)) *BitcoinService {
	return &BitcoinService{
		client:   client,
		endpoint: endpoint,
		cache:    NewCache[BitcoinData](logf),
	}
}

type coinGeckoResponse struct {
	Bitcoin struct {
		THB           float64  `json:"thb"`
		USD           float64  `json:"usd"`
		THB24hChange  *float64 `json:"thb_24h_change"`
		USD24hChange  *float64 `json:"usd_24h_change"`
		LastUpdatedAt int64    `json:"last_updated_at"`
	} `json:"bitcoin"`
}

// Get returns BTC data using the provided cache TTL.
func (s *BitcoinService) Get(force bool, ttl time.Duration) BitcoinResult {
	if ttl <= 0 {
		ttl = 60 * time.Second
	}
	res := s.cache.Do(ttl, force, s.fetch)
	return toBitcoinResult(res)
}

func (s *BitcoinService) fetch() (BitcoinData, time.Time, bool, error) {
	var payload coinGeckoResponse
	if err := fetchJSON(s.client, s.endpoint, &payload); err != nil {
		return BitcoinData{}, time.Time{}, false, fmt.Errorf("bitcoin provider: %w", err)
	}
	if payload.Bitcoin.THB <= 0 || payload.Bitcoin.USD <= 0 {
		return BitcoinData{}, time.Time{}, false, fmt.Errorf("bitcoin provider: invalid price data")
	}

	updatedAt := time.Now()
	if payload.Bitcoin.LastUpdatedAt > 0 {
		updatedAt = time.Unix(payload.Bitcoin.LastUpdatedAt, 0).UTC()
	}

	data := BitcoinData{
		THB:          payload.Bitcoin.THB,
		USD:          payload.Bitcoin.USD,
		THBChange24h: payload.Bitcoin.THB24hChange,
		USDChange24h: payload.Bitcoin.USD24hChange,
		LastUpdated:  formatTime(updatedAt),
		Source:       "coingecko",
	}
	return data, updatedAt, false, nil
}

func toBitcoinResult(res Result[BitcoinData]) BitcoinResult {
	return BitcoinResult{
		Data:      res.Data,
		UpdatedAt: formatTime(res.UpdatedAt),
		Stale:     res.Stale,
		Cached:    res.Cached,
		Error:     res.Error,
	}
}
