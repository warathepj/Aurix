package services

// Endpoints groups all provider URLs so tests can replace them with local
// httptest servers.
type Endpoints struct {
	GoldSpot        string
	BitcoinPrice    string
	BitcoinChartTHB string
	BitcoinChartUSD string
	Weather         string
}

// DefaultEndpoints returns the free, no-credential provider endpoints.
func DefaultEndpoints() Endpoints {
	return Endpoints{
		GoldSpot:        "https://xaus.com/api/v1/spot?compact=1",
		BitcoinPrice:    "https://api.coingecko.com/api/v3/simple/price?ids=bitcoin&vs_currencies=thb,usd&include_24hr_change=true&include_last_updated_at=true",
		BitcoinChartTHB: "https://api.coingecko.com/api/v3/coins/bitcoin/market_chart?vs_currency=thb&days=1&interval=hourly",
		BitcoinChartUSD: "https://api.coingecko.com/api/v3/coins/bitcoin/market_chart?vs_currency=usd&days=1&interval=hourly",
		Weather:         "https://api.open-meteo.com/v1/forecast?latitude=13.7563&longitude=100.5018&current=temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m,is_day&timezone=Asia%2FBangkok",
	}
}
