package services

import (
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"
	"time"
)

func TestMapWeatherCode(t *testing.T) {
	tests := []struct {
		code      int
		condition string
		th        string
		en        string
	}{
		{0, "clear", "ท้องฟ้าแจ่มใส", "CLEAR SKY"},
		{1, "partly-cloudy", "มีเมฆเล็กน้อย", "MAINLY CLEAR"},
		{2, "partly-cloudy", "มีเมฆบางส่วน", "PARTLY CLOUDY"},
		{3, "cloudy", "เมฆมาก", "OVERCAST"},
		{45, "fog", "หมอก", "FOG"},
		{48, "fog", "หมอก", "FOG"},
		{51, "rain", "ฝนละออง", "DRIZZLE"},
		{61, "rain", "ฝนตก", "RAIN"},
		{66, "rain", "ฝนตก", "RAIN"},
		{71, "snow", "หิมะตก", "SNOW"},
		{77, "snow", "หิมะตก", "SNOW"},
		{80, "rain", "ฝนตกเป็นช่วง ๆ", "RAIN SHOWERS"},
		{85, "snow", "หิมะตกเป็นช่วง ๆ", "SNOW SHOWERS"},
		{95, "thunder", "พายุฟ้าคะนอง", "THUNDERSTORM"},
		{99, "thunder", "พายุฟ้าคะนอง", "THUNDERSTORM"},
		{123, "cloudy", "สภาพอากาศไม่ทราบ", "UNKNOWN"},
	}
	for _, tc := range tests {
		condition, th, en := MapWeatherCode(tc.code)
		if condition != tc.condition || th != tc.th || en != tc.en {
			t.Errorf("MapWeatherCode(%d) = (%q, %q, %q), want (%q, %q, %q)", tc.code, condition, th, en, tc.condition, tc.th, tc.en)
		}
	}
}

func TestWeatherServiceFetchAndCache(t *testing.T) {
	server := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		_, _ = w.Write([]byte(`{
			"current": {
				"time": "2026-12-18T08:15",
				"temperature_2m": 28.8,
				"relative_humidity_2m": 81,
				"apparent_temperature": 35.2,
				"weather_code": 2,
				"wind_speed_10m": 2.7,
				"is_day": 1
			}
		}`))
	}))
	defer server.Close()

	svc := NewWeatherService(server.Client(), server.URL, nil)
	first := svc.Get(false, 10*time.Minute)
	if first.Error != "" || first.Data == nil {
		t.Fatalf("unexpected result: %+v", first)
	}
	data := first.Data
	if data.TemperatureC != 28.8 || data.ApparentC != 35.2 || data.Humidity != 81 || data.WindKmh != 2.7 {
		t.Fatalf("unexpected measurements: %+v", data)
	}
	if data.WeatherCode != 2 || data.Condition != "partly-cloudy" {
		t.Fatalf("unexpected condition: %+v", data)
	}
	if data.DescriptionTH != "มีเมฆบางส่วน" || data.DescriptionEN != "PARTLY CLOUDY" {
		t.Fatalf("unexpected description: %+v", data)
	}
	if !data.IsDay || data.ObservedAt != "2026-12-18T08:15" || data.Source != "open-meteo" {
		t.Fatalf("unexpected metadata: %+v", data)
	}
	if first.Cached || first.Stale || first.UpdatedAt == "" {
		t.Fatalf("unexpected result metadata: %+v", first)
	}

	second := svc.Get(false, 10*time.Minute)
	if !second.Cached {
		t.Fatalf("expected cached weather result: %+v", second)
	}
}

func TestWeatherServiceErrors(t *testing.T) {
	t.Run("missing current", func(t *testing.T) {
		server := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
			_, _ = w.Write([]byte(`{}`))
		}))
		defer server.Close()
		res := NewWeatherService(server.Client(), server.URL, nil).Get(false, time.Minute)
		if res.Data != nil || !strings.Contains(res.Error, "missing current conditions") {
			t.Fatalf("expected missing current error, got %+v", res)
		}
	})

	t.Run("invalid humidity", func(t *testing.T) {
		server := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
			_, _ = w.Write([]byte(`{"current":{"time":"2026-12-18T08:15","relative_humidity_2m":150}}`))
		}))
		defer server.Close()
		res := NewWeatherService(server.Client(), server.URL, nil).Get(false, time.Minute)
		if res.Data != nil || !strings.Contains(res.Error, "invalid humidity") {
			t.Fatalf("expected invalid humidity error, got %+v", res)
		}
	})

	t.Run("malformed json", func(t *testing.T) {
		server := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
			_, _ = w.Write([]byte(`{"current":`))
		}))
		defer server.Close()
		res := NewWeatherService(server.Client(), server.URL, nil).Get(false, time.Minute)
		if res.Data != nil || !strings.Contains(res.Error, "decode") {
			t.Fatalf("expected decode error, got %+v", res)
		}
	})
}
