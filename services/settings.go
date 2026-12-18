package services

import (
	"encoding/json"
	"errors"
	"fmt"
	"os"
	"path/filepath"
	"sync"
)

const (
	DefaultWindowWidth  = 1280
	DefaultWindowHeight = 800
	MinWindowWidth      = 1024
	MinWindowHeight     = 700
)

// WindowSettings stores the last known window geometry.
type WindowSettings struct {
	Width       int  `json:"width"`
	Height      int  `json:"height"`
	X           int  `json:"x"`
	Y           int  `json:"y"`
	HasPosition bool `json:"hasPosition"`
}

// Settings is the persisted application configuration.
type Settings struct {
	BitcoinCurrency       string         `json:"bitcoinCurrency"`
	ClockFormat           string         `json:"clockFormat"`
	MarketRefreshSeconds  int            `json:"marketRefreshSeconds"`
	WeatherRefreshMinutes int            `json:"weatherRefreshMinutes"`
	StartOnLogin          bool           `json:"startOnLogin"`
	MinimizeToTray        bool           `json:"minimizeToTray"`
	Window                WindowSettings `json:"window"`
}

// DefaultSettings returns valid defaults for every setting.
func DefaultSettings() Settings {
	return Settings{
		BitcoinCurrency:       "both",
		ClockFormat:           "24h",
		MarketRefreshSeconds:  60,
		WeatherRefreshMinutes: 10,
		StartOnLogin:          false,
		MinimizeToTray:        false,
		Window: WindowSettings{
			Width:  DefaultWindowWidth,
			Height: DefaultWindowHeight,
		},
	}
}

// ValidateSettings normalizes invalid values back to safe defaults.
func ValidateSettings(in Settings) Settings {
	out := in
	switch out.BitcoinCurrency {
	case "both", "thb", "usd":
	default:
		out.BitcoinCurrency = "both"
	}
	switch out.ClockFormat {
	case "24h", "12h":
	default:
		out.ClockFormat = "24h"
	}
	switch out.MarketRefreshSeconds {
	case 30, 60:
	default:
		out.MarketRefreshSeconds = 60
	}
	switch out.WeatherRefreshMinutes {
	case 10, 15:
	default:
		out.WeatherRefreshMinutes = 10
	}
	if out.Window.Width < MinWindowWidth || out.Window.Width > 7680 {
		out.Window.Width = DefaultWindowWidth
	}
	if out.Window.Height < MinWindowHeight || out.Window.Height > 4320 {
		out.Window.Height = DefaultWindowHeight
	}
	if !out.Window.HasPosition || out.Window.X < -20000 || out.Window.X > 20000 || out.Window.Y < -20000 || out.Window.Y > 20000 {
		out.Window.HasPosition = false
		out.Window.X = 0
		out.Window.Y = 0
	}
	return out
}

// DefaultSettingsPath resolves the per-user settings file location.
func DefaultSettingsPath() string {
	dir, err := os.UserConfigDir()
	if err != nil || dir == "" {
		if home, homeErr := os.UserHomeDir(); homeErr == nil {
			dir = filepath.Join(home, ".config")
		} else {
			dir = "."
		}
	}
	return filepath.Join(dir, "aurix", "settings.json")
}

// SettingsStore provides thread-safe persisted settings.
type SettingsStore struct {
	mu       sync.RWMutex
	path     string
	settings Settings
	logf     func(string, ...any)
}

// NewSettingsStore loads settings from path, falling back to defaults.
func NewSettingsStore(path string, logf func(string, ...any)) *SettingsStore {
	if logf == nil {
		logf = func(string, ...any) {}
	}
	store := &SettingsStore{
		path:     path,
		settings: DefaultSettings(),
		logf:     logf,
	}
	store.load()
	return store
}

func (s *SettingsStore) load() {
	if s.path == "" {
		return
	}
	raw, err := os.ReadFile(s.path)
	if err != nil {
		if !errors.Is(err, os.ErrNotExist) {
			s.logf("load settings: %v", err)
		}
		return
	}
	var loaded Settings
	if err := json.Unmarshal(raw, &loaded); err != nil {
		s.logf("parse settings: %v; using defaults", err)
		return
	}
	s.settings = ValidateSettings(loaded)
}

// Get returns a copy of the current settings.
func (s *SettingsStore) Get() Settings {
	s.mu.RLock()
	defer s.mu.RUnlock()
	return s.settings
}

// Save validates and persists user settings while preserving window geometry.
func (s *SettingsStore) Save(in Settings) (Settings, error) {
	s.mu.Lock()
	defer s.mu.Unlock()

	currentWindow := s.settings.Window
	in.Window = currentWindow
	validated := ValidateSettings(in)
	if err := s.writeLocked(validated); err != nil {
		return s.settings, err
	}
	s.settings = validated
	return validated, nil
}

// SaveWindow updates and persists window geometry.
func (s *SettingsStore) SaveWindow(window WindowSettings) error {
	s.mu.Lock()
	defer s.mu.Unlock()

	next := s.settings
	next.Window = WindowSettings{
		Width:       window.Width,
		Height:      window.Height,
		X:           window.X,
		Y:           window.Y,
		HasPosition: window.HasPosition,
	}
	validated := ValidateSettings(next)
	if err := s.writeLocked(validated); err != nil {
		return err
	}
	s.settings = validated
	return nil
}

func (s *SettingsStore) writeLocked(settings Settings) error {
	if s.path == "" {
		return errors.New("settings path is empty")
	}
	dir := filepath.Dir(s.path)
	if err := os.MkdirAll(dir, 0o700); err != nil {
		return fmt.Errorf("create settings directory: %w", err)
	}
	data, err := json.MarshalIndent(settings, "", "  ")
	if err != nil {
		return fmt.Errorf("encode settings: %w", err)
	}
	data = append(data, '\n')
	tmp, err := os.CreateTemp(dir, ".settings-*.tmp")
	if err != nil {
		return fmt.Errorf("create temp settings file: %w", err)
	}
	tmpName := tmp.Name()
	defer func() { _ = os.Remove(tmpName) }()
	if err := tmp.Chmod(0o600); err != nil {
		_ = tmp.Close()
		return fmt.Errorf("chmod temp settings file: %w", err)
	}
	if _, err := tmp.Write(data); err != nil {
		_ = tmp.Close()
		return fmt.Errorf("write temp settings file: %w", err)
	}
	if err := tmp.Close(); err != nil {
		return fmt.Errorf("close temp settings file: %w", err)
	}
	if err := os.Rename(tmpName, s.path); err != nil {
		return fmt.Errorf("replace settings file: %w", err)
	}
	return nil
}
