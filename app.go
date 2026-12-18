package main

import (
	"context"
	_ "embed"
	"fmt"
	"log"
	"os"
	"sync/atomic"
	"time"

	"aurix/services"

	"github.com/wailsapp/wails/v2/pkg/runtime"
)

//go:embed build/appicon.png
var trayIcon []byte

// App is the Wails-bound application backend.
type App struct {
	ctx    context.Context
	logger *log.Logger

	settings     *services.SettingsStore
	gold         *services.GoldService
	bitcoin      *services.BitcoinService
	bitcoinChart *services.BitcoinChartService
	weather      *services.WeatherService

	tray           *trayController
	quitting       atomic.Bool
	applyAutostart func(bool) error
}

// NewApp creates the application with OS-backed settings and live services.
func NewApp() *App {
	logger := log.New(os.Stderr, "aurix: ", log.LstdFlags)
	client := services.HTTPClient()
	endpoints := services.DefaultEndpoints()
	store := services.NewSettingsStore(services.DefaultSettingsPath(), logger.Printf)

	app := &App{
		logger:       logger,
		settings:     store,
		gold:         services.NewGoldService(client, endpoints.GoldSpot, logger.Printf),
		bitcoin:      services.NewBitcoinService(client, endpoints.BitcoinPrice, logger.Printf),
		bitcoinChart: services.NewBitcoinChartService(client, endpoints.BitcoinChartTHB, endpoints.BitcoinChartUSD, logger.Printf),
		weather:      services.NewWeatherService(client, endpoints.Weather, logger.Printf),
	}
	app.applyAutostart = syncAutostart
	app.tray = &trayController{
		icon:       trayIcon,
		logf:       logger.Printf,
		onShow:     app.showWindow,
		onRefresh:  app.trayRefresh,
		onSettings: app.traySettings,
		onQuit:     app.quit,
	}
	return app
}

func (a *App) startup(ctx context.Context) {
	a.ctx = ctx

	win := a.settings.Get().Window
	if win.HasPosition {
		runtime.WindowSetPosition(ctx, win.X, win.Y)
	}

	if a.settings.Get().StartOnLogin {
		if err := a.applyAutostart(true); err != nil {
			a.logger.Printf("startup autostart: %v", err)
		}
	}

	a.tray.start()
}

func (a *App) shutdown(ctx context.Context) {
	a.persistWindowBounds(ctx)
	a.tray.stop()
}

func (a *App) beforeClose(ctx context.Context) (prevent bool) {
	if a.quitting.Load() {
		a.persistWindowBounds(ctx)
		return false
	}
	if a.settings.Get().MinimizeToTray {
		a.persistWindowBounds(ctx)
		runtime.WindowHide(ctx)
		return true
	}
	a.persistWindowBounds(ctx)
	return false
}

func (a *App) persistWindowBounds(ctx context.Context) {
	if ctx == nil {
		return
	}
	defer func() {
		if r := recover(); r != nil {
			a.logger.Printf("persist window: %v", r)
		}
	}()
	width, height := runtime.WindowGetSize(ctx)
	x, y := runtime.WindowGetPosition(ctx)
	if width <= 0 || height <= 0 {
		return
	}
	if err := a.settings.SaveWindow(services.WindowSettings{
		Width:       width,
		Height:      height,
		X:           x,
		Y:           y,
		HasPosition: true,
	}); err != nil {
		a.logger.Printf("save window bounds: %v", err)
	}
}

func (a *App) showWindow() {
	if a.ctx == nil {
		return
	}
	runtime.WindowShow(a.ctx)
	runtime.WindowUnminimise(a.ctx)
}

func (a *App) trayRefresh() {
	if a.ctx == nil {
		return
	}
	runtime.EventsEmit(a.ctx, "tray:refresh")
}

func (a *App) traySettings() {
	if a.ctx == nil {
		return
	}
	a.showWindow()
	runtime.EventsEmit(a.ctx, "tray:settings")
}

func (a *App) quit() {
	a.quitting.Store(true)
	if a.ctx != nil {
		runtime.Quit(a.ctx)
	}
}

func (a *App) initialWindow() services.WindowSettings {
	win := a.settings.Get().Window
	if win.Width < services.MinWindowWidth {
		win.Width = services.DefaultWindowWidth
	}
	if win.Height < services.MinWindowHeight {
		win.Height = services.DefaultWindowHeight
	}
	return win
}

// GetGoldPrice returns XAU/USD spot data. Passing force bypasses the 60s cache.
func (a *App) GetGoldPrice(force bool) services.GoldResult {
	return a.gold.Get(force)
}

// GetBitcoinPrice returns BTC/THB and BTC/USD market data.
func (a *App) GetBitcoinPrice(force bool) services.BitcoinResult {
	settings := a.settings.Get()
	ttl := time.Duration(settings.MarketRefreshSeconds) * time.Second
	return a.bitcoin.Get(force, ttl)
}

// GetBitcoinChart returns a cached 24h BTC sparkline in THB or USD.
func (a *App) GetBitcoinChart(currency string, force bool) services.BitcoinChartResult {
	return a.bitcoinChart.Get(currency, force)
}

// GetBangkokWeather returns current Bangkok conditions.
func (a *App) GetBangkokWeather(force bool) services.WeatherResult {
	settings := a.settings.Get()
	ttl := time.Duration(settings.WeatherRefreshMinutes) * time.Minute
	return a.weather.Get(force, ttl)
}

// GetAppSettings returns the persisted user settings.
func (a *App) GetAppSettings() services.Settings {
	return a.settings.Get()
}

// SaveAppSettings validates, persists, and applies user settings.
func (a *App) SaveAppSettings(input services.Settings) (services.Settings, error) {
	previous := a.settings.Get()
	saved, err := a.settings.Save(input)
	if err != nil {
		a.logger.Printf("save settings: %v", err)
		return previous, err
	}
	if previous.StartOnLogin != saved.StartOnLogin {
		if err := a.applyAutostart(saved.StartOnLogin); err != nil {
			a.logger.Printf("apply autostart: %v", err)
			reverted := saved
			reverted.StartOnLogin = previous.StartOnLogin
			if restored, saveErr := a.settings.Save(reverted); saveErr == nil {
				return restored, fmt.Errorf("apply autostart: %w", err)
			}
			return saved, fmt.Errorf("apply autostart: %w", err)
		}
	}
	return saved, nil
}
