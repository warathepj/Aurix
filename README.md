# Aurix — Precision Telemetry Dashboard

A desktop dashboard built with **Wails v2 + React + TypeScript + Go**. It shows a Bangkok clock, Bangkok weather, international XAU/USD spot gold, and Bitcoin prices (BTC/THB and BTC/USD).

The UI follows the dark **Modern 2040** design from `aurix_modern_2040_dashboard/code.html`.

![Aurix dashboard](images/dashboard.png)

## Features

- Bangkok clock with Thai Buddhist-calendar date, blinking separators, and 24h/12h switch
- Bangkok weather from Open-Meteo (temperature, apparent temperature, humidity, wind, Thai description, condition icon)
- XAU/USD spot gold from XAUS in USD per troy ounce and USD per gram
- Bitcoin market data from CoinGecko: BTC/THB, BTC/USD, 24h change, and a 24h sparkline
- Loading skeletons, stale-data fallback, offline states, last-updated times, and API status LEDs
- In-memory caching with mutex protection and duplicate-fetch prevention
- Manual refresh (`Refresh` button, `Ctrl/Cmd + R`, tray menu)
- Settings modal persisted as JSON in the OS config directory
- System tray (Show, Refresh, Settings, Quit), minimize-to-tray, start with system, and saved window geometry

## Data sources

All provider requests are made from Go only; the React frontend never calls external APIs directly.

| Data | Provider | Refresh / cache |
|---|---|---:|
| Gold spot XAU/USD | `https://xaus.com/api/v1/spot?compact=1` | 60 seconds |
| Bitcoin price | CoinGecko `simple/price` | 30 or 60 seconds |
| Bitcoin 24h sparkline | CoinGecko `market_chart` | 5 minutes |
| Bangkok weather | Open-Meteo (`13.7563, 100.5018`) | 10 or 15 minutes |

Gold is the **international XAU/USD spot price per troy ounce**, not Thai retail gold-bar buy/sell pricing. USD per gram is calculated as `spot_usd_oz / 31.1035`. No API keys or credentials are required.

If a refresh fails, the Go cache keeps and returns the last successful value with `stale: true` and an error message, and the UI shows a `STALE` badge.

## Prerequisites

- Go 1.26+ (per `go.mod`)
- Node.js LTS + npm
- Wails CLI v2: `go install github.com/wailsapp/wails/v2/cmd/wails@v2.17.3`
- Platform build dependencies:
  - **Windows**: WebView2 runtime (preinstalled on Windows 10/11); no extra packages needed
  - **macOS**: no extra dependencies
  - **Linux**: GTK 3, WebKit2GTK 4.0 or 4.1, `pkg-config`; system tray uses StatusNotifier/AppIndicator over D-Bus

On Ubuntu 24.04, WebKit2GTK 4.1 is available and requires the `webkit2_41` build tag:

```bash
sudo apt-get install libgtk-3-dev libwebkit2gtk-4.1-dev pkg-config
wails dev -tags webkit2_41
```

On systems with WebKit2GTK 4.0 installed, omit the tag:

```bash
wails dev
```

## Build

```bash
# Windows (produces aurix.exe)
wails build

# macOS (produces an .app bundle)
wails build

# Linux
wails build -tags webkit2_41   # Ubuntu 24.04 / WebKit2GTK 4.1
wails build                    # WebKit2GTK 4.0 systems
```

The production binary is written to `build/bin/` (`aurix` on Linux/macOS, `aurix.exe` on Windows). Production metadata (name, version, icon, bundle identifier) is configured in `wails.json`, `build/`, and `build/appicon.svg`.

## Tests and checks

```bash
go test -race ./services/...
cd frontend
npm test
npm run lint
npm run build
```

Go tests cover troy-ounce-to-gram conversion, HTTP errors/timeouts, malformed JSON, cache TTL and stale fallback, concurrent fetch deduplication, BTC chart parsing, weather code mapping, and settings validation/persistence.

Frontend tests cover Thai/English formatting, clock formatting, and card loading/stale/offline states.

## Settings

Settings are saved to:

- Linux: `$XDG_CONFIG_HOME/aurix/settings.json` or `~/.config/aurix/settings.json`
- macOS: `~/Library/Application Support/aurix/settings.json`
- Windows: `%AppData%\aurix\settings.json`

Options:

- Bitcoin display currency: `THB + USD`, `THB`, or `USD`
- Clock format: `24H` or `12H`
- Market refresh: `30` or `60` seconds
- Weather refresh: `10` or `15` minutes
- Start with system
- Minimize to tray instead of closing
- Last window size and position

Invalid or missing values fall back to defaults. `startOnLogin` uses the OS login-item mechanism (XDG autostart `.desktop` on Linux, LaunchAgent on macOS, HKCU `Run` registry value on Windows).

## Keyboard shortcuts

- `Ctrl + R` / `Cmd + R`: refresh all data (disabled while a refresh is running)

## Project structure

```text
app.go                  Wails-bound methods, tray/window lifecycle
main.go                 Wails window options
tray.go                 System tray controller
autostart.go            Start-on-login integration (XDG / macOS)
autostart_windows.go    Windows login-item (HKCU Run) autostart
CHANGELOG.md            Release history
services/
  endpoints.go          Centralized provider URLs (swappable in tests)
  gold.go               XAUS XAU/USD service
  bitcoin.go            CoinGecko price service
  chart.go              CoinGecko 24h sparkline service
  weather.go            Open-Meteo Bangkok weather
  weathercodes.go       WMO code → Thai/English text + condition
  cache.go              TTL cache with single-flight and stale fallback
  http.go               10s HTTP client and safe JSON fetching
  settings.go           Validated JSON settings store
frontend/src/
  components/           Header, cards, status bar, settings modal
  hooks/useDashboard.ts Data loading, timers, refresh coordination
  lib/format.ts         Locale-aware formatting
```

Release history is in `CHANGELOG.md`.

## Notes

- The `LIVE / LOADING / STALE / OFFLINE` demo switcher from the static mockup was intentionally replaced with real backend-driven states and a Settings button.
- The mockup's Thai gold-bar card was replaced with the international XAU/USD spot card required by `docs/dev-checklist.md` and `docs/5.md`.
- The tray icon on Linux requires a StatusNotifier/AppIndicator host (for example GNOME with the AppIndicator extension); the app still runs normally without a tray.
