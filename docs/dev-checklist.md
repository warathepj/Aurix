## Dev Checklist — React + Wails Desktop Dashboard

### 1. Project Setup
- [ ] Install Go, Node.js LTS, Wails CLI, and platform build prerequisites
- [ ] Create the project with React + TypeScript template
- [ ] Confirm `wails dev` launches the desktop window
- [ ] Set application name, icon, version, and bundle identifier
- [ ] Configure ESLint, Prettier, and TypeScript strict mode
- [ ] Create `.gitignore` for Go, Node, Wails build files, and local settings

### 2. App Architecture
- [ ] Separate Go backend services from React UI components
- [ ] Define shared TypeScript types for every backend response
- [ ] Keep API calls in Go, not in the React frontend
- [ ] Use a single `GetDashboard()` endpoint initially, or separate methods:
  - [ ] `GetGoldPrice()`
  - [ ] `GetBitcoinPrice()`
  - [ ] `GetBangkokWeather()`
  - [ ] `GetAppSettings()`
- [ ] Add a consistent response shape: data, updated time, cache status, and error message

```ts
type ApiResult<T> = {
  data?: T;
  updatedAt: string;
  stale: boolean;
  error?: string;
};
```

### 3. Dashboard UI
- [ ] Build the main 2×2 dashboard grid
- [ ] Create reusable components:
  - [ ] `Header`
  - [ ] `ClockCard`
  - [ ] `WeatherCard`
  - [ ] `GoldPriceCard`
  - [ ] `BitcoinCard`
  - [ ] `StatusBar`
- [ ] Implement Famicom/8-bit visual rules:
  - [ ] Square corners only
  - [ ] Pixel-style borders
  - [ ] Limited retro palette
  - [ ] Pixel/monospace typography
  - [ ] No glassmorphism, blur, or large gradients
- [ ] Support Thai text for dates and labels
- [ ] Ensure readable font size at 1024px to 1440px window width
- [ ] Create loading skeletons or “LOADING DATA…” states
- [ ] Create error and offline states
- [ ] Display “last updated” time on each data card

### 4. Clock
- [ ] Use local system time in React; no API required
- [ ] Update every 1 second
- [ ] Use `Asia/Bangkok` formatting where required
- [ ] Show time in `HH:mm:ss`
- [ ] Show Thai full date beneath the clock
- [ ] Add optional blinking pixel separator between hours, minutes, and seconds

### 5. Gold Price: XAU/USD
- [ ] Select a free XAU/USD source that explicitly permits your intended usage
- [ ] Verify the endpoint, rate limit, reliability, and terms before implementation
- [ ] Fetch through Go backend only
- [ ] Store gold price as USD per troy ounce
- [ ] Calculate USD per gram:

```go
usdPerGram := usdPerTroyOunce / 31.1035
```

- [ ] Display:
  - [ ] `GOLD SPOT · XAU/USD`
  - [ ] USD per troy ounce
  - [ ] USD per gram
  - [ ] Price change and percentage, if API provides it
  - [ ] Last updated time
- [ ] Cache API result for 60 seconds
- [ ] Refresh every 60 seconds
- [ ] Keep the last successful response if the provider is temporarily unavailable
- [ ] Clearly label this as international spot gold, not Thai retail gold-bar pricing

### 6. Bitcoin Price
- [ ] Select a public Bitcoin market-data API
- [ ] Fetch BTC/THB as the main price
- [ ] Fetch BTC/USD as secondary price
- [ ] Fetch 24-hour percentage change if available
- [ ] Cache results for 30–60 seconds
- [ ] Refresh at a rate allowed by the provider
- [ ] Format values properly:
  - [ ] THB with `th-TH`
  - [ ] USD with `en-US`
  - [ ] Positive change in muted green
  - [ ] Negative change in muted red
- [ ] Add a simple mini chart only after core pricing works

### 7. Bangkok Weather
- [ ] Use Bangkok coordinates: `13.7563, 100.5018`
- [ ] Fetch current temperature, humidity, weather code, wind speed, and apparent temperature
- [ ] Convert weather codes to Thai display text
- [ ] Map each weather condition to a pixel icon
- [ ] Refresh every 10–15 minutes
- [ ] Cache the latest successful result
- [ ] Show data timestamp and stale-data warning

### 8. Backend Reliability
- [ ] Set HTTP client timeouts, e.g. 10 seconds
- [ ] Check non-2xx HTTP status codes
- [ ] Handle malformed JSON safely
- [ ] Avoid exposing API keys in frontend code
- [ ] Add in-memory cache with mutex protection
- [ ] Prevent duplicate fetches when a refresh is already running
- [ ] Return the last cached response when refresh fails
- [ ] Log backend errors without crashing the application

```go
client := &http.Client{
    Timeout: 10 * time.Second,
}
```

### 9. Refresh Strategy
| Data | Refresh interval | Cache |
|---|---:|---:|
| Clock | 1 second | Not needed |
| Bitcoin | 30–60 seconds | 30–60 seconds |
| XAU/USD gold | 60 seconds | 60 seconds |
| Bangkok weather | 10–15 minutes | 10–15 minutes |

- [ ] Clean up React `setInterval()` timers on component unmount
- [ ] Add a manual refresh button
- [ ] Disable manual refresh while data is currently loading
- [ ] Show an indicator when values are cached or stale

### 10. Settings
- [ ] Add a settings screen or modal
- [ ] Let users choose:
  - [ ] Bitcoin display currency: THB, USD, or both
  - [ ] 12-hour or 24-hour clock
  - [ ] Refresh frequency
  - [ ] Start application with system
  - [ ] Minimize to tray instead of closing
- [ ] Store settings locally in JSON or SQLite
- [ ] Validate saved settings and fall back to defaults

### 11. Desktop Features
- [ ] Add a system tray icon
- [ ] Add tray menu: Show, Refresh, Settings, Quit
- [ ] Implement minimize-to-tray behavior
- [ ] Add optional startup on login
- [ ] Preserve window size and position
- [ ] Confirm app behavior on close button
- [ ] Add keyboard shortcut for refresh, e.g. `Ctrl/Cmd + R`

### 12. Testing
- [ ] Unit test price conversion: troy ounce → gram
- [ ] Unit test number and currency formatting
- [ ] Unit test weather code mapping
- [ ] Test API timeout and unavailable-provider behavior
- [ ] Test stale cache fallback
- [ ] Test responsive layout at small desktop sizes
- [ ] Test on Windows, macOS, and Linux if cross-platform release is planned
- [ ] Test offline startup
- [ ] Test long-running use for memory leaks and duplicate refresh timers

### 13. Build and Release
- [ ] Set production app metadata
- [ ] Generate proper icons for Windows, macOS, and Linux
- [ ] Run production build locally
- [ ] Test the packaged app on a clean machine
- [ ] Confirm API access works after packaging
- [ ] Add version number and release notes
- [ ] Set up GitHub Actions for build artifacts, if needed
- [ ] Consider code signing/notarization before distributing publicly

### MVP Definition of Done
- [ ] App opens as a polished Famicom-style dashboard
- [ ] Clock updates every second
- [ ] Bangkok weather loads and refreshes automatically
- [ ] BTC/THB and BTC/USD load and refresh automatically
- [ ] XAU/USD gold spot price loads without user credentials
- [ ] Each card shows update time, loading state, and error state
- [ ] API failures preserve the last valid data and show “STALE DATA”
- [ ] App builds into a working desktop executable
