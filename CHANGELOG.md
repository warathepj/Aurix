# Changelog

## [1.0.0] — 2026-12-18

### Added

- Initial Aurix desktop dashboard (Wails v2 + React + TypeScript + Go).
- Modern 2040 dashboard UI from `aurix_modern_2040_dashboard/code.html` with a 2×2 card grid.
- Bangkok clock with Thai full date, blinking separators, and 24h/12h format.
- XAU/USD spot gold card using XAUS, with USD per troy ounce and USD per gram.
- Bitcoin card using CoinGecko with BTC/THB, BTC/USD, 24h change, and a 24h sparkline.
- Bangkok weather card using Open-Meteo with Thai condition text and condition icons.
- Go backend cache with TTL, single-flight refresh deduplication, 10s HTTP timeouts, and stale-cache fallback.
- Per-card loading skeletons, stale badges, offline states, last-updated timestamps, and refresh failure handling.
- Settings modal persisted to JSON with validation and defaults.
- System tray menu (Show, Refresh, Settings, Quit), minimize-to-tray, start-on-login, saved window geometry, and `Ctrl/Cmd + R` refresh.
- Go and frontend test suites, ESLint, Prettier, strict TypeScript, production metadata, and app icons.
