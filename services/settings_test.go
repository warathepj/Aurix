package services

import (
	"encoding/json"
	"os"
	"path/filepath"
	"testing"
)

func TestDefaultSettingsAreValid(t *testing.T) {
	defaults := DefaultSettings()
	if validated := ValidateSettings(defaults); validated != defaults {
		t.Fatalf("defaults changed during validation: %+v -> %+v", defaults, validated)
	}
	if defaults.BitcoinCurrency != "both" || defaults.ClockFormat != "24h" {
		t.Fatalf("unexpected defaults: %+v", defaults)
	}
	if defaults.MarketRefreshSeconds != 60 || defaults.WeatherRefreshMinutes != 10 {
		t.Fatalf("unexpected refresh defaults: %+v", defaults)
	}
	if defaults.Window.Width != 1280 || defaults.Window.Height != 800 || defaults.Window.HasPosition {
		t.Fatalf("unexpected window defaults: %+v", defaults.Window)
	}
}

func TestValidateSettingsFallsBackToDefaults(t *testing.T) {
	invalid := Settings{
		BitcoinCurrency:       "eur",
		ClockFormat:           "military",
		MarketRefreshSeconds:  7,
		WeatherRefreshMinutes: 99,
		StartOnLogin:          true,
		MinimizeToTray:        true,
		Window: WindowSettings{
			Width:       200,
			Height:      100,
			X:           999999,
			Y:           -999999,
			HasPosition: true,
		},
	}
	got := ValidateSettings(invalid)
	if got.BitcoinCurrency != "both" || got.ClockFormat != "24h" {
		t.Fatalf("invalid enums were not reset: %+v", got)
	}
	if got.MarketRefreshSeconds != 60 || got.WeatherRefreshMinutes != 10 {
		t.Fatalf("invalid refresh values were not reset: %+v", got)
	}
	if got.Window.Width != DefaultWindowWidth || got.Window.Height != DefaultWindowHeight {
		t.Fatalf("invalid window size was not reset: %+v", got.Window)
	}
	if got.Window.HasPosition || got.Window.X != 0 || got.Window.Y != 0 {
		t.Fatalf("invalid window position was not reset: %+v", got.Window)
	}
	if !got.StartOnLogin || !got.MinimizeToTray {
		t.Fatalf("valid boolean settings should be preserved: %+v", got)
	}
}

func TestValidateSettingsKeepsValidValues(t *testing.T) {
	valid := Settings{
		BitcoinCurrency:       "usd",
		ClockFormat:           "12h",
		MarketRefreshSeconds:  30,
		WeatherRefreshMinutes: 15,
		StartOnLogin:          true,
		MinimizeToTray:        true,
		Window: WindowSettings{
			Width:       1440,
			Height:      900,
			X:           -50,
			Y:           80,
			HasPosition: true,
		},
	}
	if got := ValidateSettings(valid); got != valid {
		t.Fatalf("valid settings were modified: %+v -> %+v", valid, got)
	}
}

func TestSettingsStorePersistsValidatedValues(t *testing.T) {
	path := filepath.Join(t.TempDir(), "nested", "settings.json")
	store := NewSettingsStore(path, nil)

	defaults := store.Get()
	if defaults.Window.Width != DefaultWindowWidth {
		t.Fatalf("unexpected default window: %+v", defaults.Window)
	}

	input := defaults
	input.BitcoinCurrency = "thb"
	input.ClockFormat = "12h"
	input.MarketRefreshSeconds = 30
	input.WeatherRefreshMinutes = 15
	input.StartOnLogin = true
	input.Window = WindowSettings{Width: 10, Height: 10, X: 500, Y: 500, HasPosition: true}

	saved, err := store.Save(input)
	if err != nil {
		t.Fatalf("Save() error = %v", err)
	}
	if saved.BitcoinCurrency != "thb" || saved.ClockFormat != "12h" || saved.MarketRefreshSeconds != 30 {
		t.Fatalf("unexpected saved settings: %+v", saved)
	}
	if saved.Window != defaults.Window {
		t.Fatalf("window should be preserved, got %+v want %+v", saved.Window, defaults.Window)
	}

	reloaded := NewSettingsStore(path, nil).Get()
	if reloaded != saved {
		t.Fatalf("reloaded settings mismatch: %+v vs %+v", reloaded, saved)
	}

	window := WindowSettings{Width: 1111, Height: 777, X: 120, Y: 90, HasPosition: true}
	if err := store.SaveWindow(window); err != nil {
		t.Fatalf("SaveWindow() error = %v", err)
	}
	if store.Get().Window != window {
		t.Fatalf("window was not updated: %+v", store.Get().Window)
	}

	// Saving user preferences must not overwrite persisted geometry.
	input.ClockFormat = "24h"
	if _, err := store.Save(input); err != nil {
		t.Fatalf("second Save() error = %v", err)
	}
	if store.Get().Window != window {
		t.Fatalf("window geometry lost after user save: %+v", store.Get().Window)
	}

	fileInfo, err := os.Stat(path)
	if err != nil {
		t.Fatalf("settings file missing: %v", err)
	}
	if fileInfo.Mode().Perm()&0o077 != 0 {
		t.Fatalf("settings file permissions too broad: %v", fileInfo.Mode().Perm())
	}
}

func TestSettingsStoreFallsBackOnMalformedFile(t *testing.T) {
	path := filepath.Join(t.TempDir(), "settings.json")
	if err := os.WriteFile(path, []byte(`{not valid json`), 0o600); err != nil {
		t.Fatal(err)
	}
	store := NewSettingsStore(path, nil)
	if got := store.Get(); got != DefaultSettings() {
		t.Fatalf("expected defaults after malformed file, got %+v", got)
	}
}

func TestSettingsStoreValidatesPartiallyMissingFile(t *testing.T) {
	path := filepath.Join(t.TempDir(), "settings.json")
	raw, _ := json.Marshal(map[string]any{
		"bitcoinCurrency": "usd",
		"window":          map[string]any{"width": 50, "height": 50},
	})
	if err := os.WriteFile(path, raw, 0o600); err != nil {
		t.Fatal(err)
	}
	got := NewSettingsStore(path, nil).Get()
	if got.BitcoinCurrency != "usd" || got.ClockFormat != "24h" {
		t.Fatalf("unexpected merged settings: %+v", got)
	}
	if got.Window.Width != DefaultWindowWidth || got.Window.Height != DefaultWindowHeight {
		t.Fatalf("invalid window in file was not reset: %+v", got.Window)
	}
}
