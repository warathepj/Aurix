package services

import (
	"fmt"
	"net/http"
	"strings"
	"time"
)

const (
	// TroyOunceGrams is the number of grams in one troy ounce.
	TroyOunceGrams = 31.1035
	// GoldCacheTTL is fixed at 60 seconds per the dashboard requirements.
	GoldCacheTTL = 60 * time.Second
)

// GoldData is the provider-independent gold spot quote (USD per troy ounce).
type GoldData struct {
	Symbol     string  `json:"symbol"`
	Currency   string  `json:"currency"`
	Unit       string  `json:"unit"`
	PriceUSD   float64 `json:"priceUsd"`
	PerGramUSD float64 `json:"perGramUsd"`
	Source     string  `json:"source"`
	PriceAsOf  string  `json:"priceAsOf"`
}

// GoldResult is returned through Wails. It intentionally avoids Go generics so
// binding generation stays reliable.
type GoldResult struct {
	Data      *GoldData `json:"data"`
	UpdatedAt string    `json:"updatedAt"`
	Stale     bool      `json:"stale"`
	Cached    bool      `json:"cached"`
	Error     string    `json:"error"`
}

// TroyOunceToGram converts a USD per troy ounce price to USD per gram.
func TroyOunceToGram(usdPerTroyOunce float64) float64 {
	return usdPerTroyOunce / TroyOunceGrams
}

// GoldService fetches and caches XAU/USD spot pricing.
type GoldService struct {
	client   *http.Client
	endpoint string
	cache    *Cache[GoldData]
}

// NewGoldService creates a gold service backed by XAUS.
func NewGoldService(client *http.Client, endpoint string, logf func(string, ...any)) *GoldService {
	return &GoldService{
		client:   client,
		endpoint: endpoint,
		cache:    NewCache[GoldData](logf),
	}
}

type goldAPIResponse struct {
	SpotUSDoz float64 `json:"spot_usd_oz"`
	Stale     bool    `json:"stale"`
	UpdatedAt string  `json:"updated_at"`
	PriceAsOf string  `json:"price_as_of"`
	Source    string  `json:"source"`
	PriceSrc  string  `json:"price_source"`
	DataState struct {
		Status     string `json:"status"`
		AsOf       string `json:"as_of"`
		AgeSeconds int    `json:"age_seconds"`
	} `json:"data_state"`
}

// Get returns gold data, refreshing at most once per TTL unless forced.
func (s *GoldService) Get(force bool) GoldResult {
	res := s.cache.Do(GoldCacheTTL, force, s.fetch)
	return toGoldResult(res)
}

func (s *GoldService) fetch() (GoldData, time.Time, bool, error) {
	var payload goldAPIResponse
	if err := fetchJSON(s.client, s.endpoint, &payload); err != nil {
		return GoldData{}, time.Time{}, false, fmt.Errorf("gold provider: %w", err)
	}
	if payload.SpotUSDoz <= 0 {
		return GoldData{}, time.Time{}, false, fmt.Errorf("gold provider: invalid spot price")
	}
	status := strings.ToLower(payload.DataState.Status)
	if status == "unavailable" {
		return GoldData{}, time.Time{}, false, fmt.Errorf("gold provider: price unavailable")
	}

	asOf := parseProviderTime(payload.PriceAsOf)
	if asOf.IsZero() {
		asOf = parseProviderTime(payload.DataState.AsOf)
	}
	updatedAt := parseProviderTime(payload.UpdatedAt)
	if !asOf.IsZero() {
		updatedAt = asOf
	}
	if updatedAt.IsZero() {
		updatedAt = time.Now()
	}
	if asOf.IsZero() {
		asOf = updatedAt
	}

	source := payload.Source
	if source == "" {
		source = payload.PriceSrc
	}
	if source == "" {
		source = "xaus.com"
	}

	data := GoldData{
		Symbol:     "XAU/USD",
		Currency:   "USD",
		Unit:       "troy_oz",
		PriceUSD:   payload.SpotUSDoz,
		PerGramUSD: TroyOunceToGram(payload.SpotUSDoz),
		Source:     source,
		PriceAsOf:  formatTime(asOf),
	}
	providerStale := payload.Stale || status == "stale"
	return data, updatedAt, providerStale, nil
}

func toGoldResult(res Result[GoldData]) GoldResult {
	return GoldResult{
		Data:      res.Data,
		UpdatedAt: formatTime(res.UpdatedAt),
		Stale:     res.Stale,
		Cached:    res.Cached,
		Error:     res.Error,
	}
}
