package services

import (
	"fmt"
	"net/http"
	"time"
)

// WeatherData is the Bangkok current-conditions snapshot.
type WeatherData struct {
	TemperatureC  float64 `json:"temperatureC"`
	ApparentC     float64 `json:"apparentC"`
	Humidity      int     `json:"humidity"`
	WeatherCode   int     `json:"weatherCode"`
	WindKmh       float64 `json:"windKmh"`
	IsDay         bool    `json:"isDay"`
	Condition     string  `json:"condition"`
	DescriptionTH string  `json:"descriptionTh"`
	DescriptionEN string  `json:"descriptionEn"`
	ObservedAt    string  `json:"observedAt"`
	Source        string  `json:"source"`
}

// WeatherResult is the Wails-friendly response shape.
type WeatherResult struct {
	Data      *WeatherData `json:"data"`
	UpdatedAt string       `json:"updatedAt"`
	Stale     bool         `json:"stale"`
	Cached    bool         `json:"cached"`
	Error     string       `json:"error"`
}

// WeatherService fetches and caches Bangkok weather from Open-Meteo.
type WeatherService struct {
	client   *http.Client
	endpoint string
	cache    *Cache[WeatherData]
}

// NewWeatherService creates a Bangkok weather service.
func NewWeatherService(client *http.Client, endpoint string, logf func(string, ...any)) *WeatherService {
	return &WeatherService{
		client:   client,
		endpoint: endpoint,
		cache:    NewCache[WeatherData](logf),
	}
}

type openMeteoResponse struct {
	Current struct {
		Time        string  `json:"time"`
		Temperature float64 `json:"temperature_2m"`
		Humidity    int     `json:"relative_humidity_2m"`
		Apparent    float64 `json:"apparent_temperature"`
		WeatherCode int     `json:"weather_code"`
		WindSpeed   float64 `json:"wind_speed_10m"`
		IsDay       int     `json:"is_day"`
	} `json:"current"`
}

// Get returns weather data using the provided cache TTL.
func (s *WeatherService) Get(force bool, ttl time.Duration) WeatherResult {
	if ttl <= 0 {
		ttl = 10 * time.Minute
	}
	res := s.cache.Do(ttl, force, s.fetch)
	return toWeatherResult(res)
}

func (s *WeatherService) fetch() (WeatherData, time.Time, bool, error) {
	var payload openMeteoResponse
	if err := fetchJSON(s.client, s.endpoint, &payload); err != nil {
		return WeatherData{}, time.Time{}, false, fmt.Errorf("weather provider: %w", err)
	}
	if payload.Current.Time == "" {
		return WeatherData{}, time.Time{}, false, fmt.Errorf("weather provider: missing current conditions")
	}
	if payload.Current.Humidity < 0 || payload.Current.Humidity > 100 {
		return WeatherData{}, time.Time{}, false, fmt.Errorf("weather provider: invalid humidity")
	}

	condition, th, en := MapWeatherCode(payload.Current.WeatherCode)
	updatedAt := time.Now()
	data := WeatherData{
		TemperatureC:  payload.Current.Temperature,
		ApparentC:     payload.Current.Apparent,
		Humidity:      payload.Current.Humidity,
		WeatherCode:   payload.Current.WeatherCode,
		WindKmh:       payload.Current.WindSpeed,
		IsDay:         payload.Current.IsDay == 1,
		Condition:     condition,
		DescriptionTH: th,
		DescriptionEN: en,
		ObservedAt:    payload.Current.Time,
		Source:        "open-meteo",
	}
	return data, updatedAt, false, nil
}

func toWeatherResult(res Result[WeatherData]) WeatherResult {
	return WeatherResult{
		Data:      res.Data,
		UpdatedAt: formatTime(res.UpdatedAt),
		Stale:     res.Stale,
		Cached:    res.Cached,
		Error:     res.Error,
	}
}
