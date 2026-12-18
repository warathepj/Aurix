export type ApiResult<T> = {
  data?: T;
  updatedAt: string;
  stale: boolean;
  cached: boolean;
  error?: string;
};

export type GoldData = {
  symbol: string;
  currency: string;
  unit: string;
  priceUsd: number;
  perGramUsd: number;
  source: string;
  priceAsOf: string;
};

export type BitcoinData = {
  thb: number;
  usd: number;
  thbChange24h?: number;
  usdChange24h?: number;
  lastUpdated: string;
  source: string;
};

export type BitcoinChartData = {
  currency: string;
  prices: number[];
  high: number;
  low: number;
  source: string;
};

export type WeatherCondition =
  | 'clear'
  | 'partly-cloudy'
  | 'cloudy'
  | 'fog'
  | 'rain'
  | 'snow'
  | 'thunder'
  | (string & {});

export type WeatherData = {
  temperatureC: number;
  apparentC: number;
  humidity: number;
  weatherCode: number;
  windKmh: number;
  isDay: boolean;
  condition: WeatherCondition;
  descriptionTh: string;
  descriptionEn: string;
  observedAt: string;
  source: string;
};

export type BitcoinCurrency = 'both' | 'thb' | 'usd';
export type ClockFormat = '24h' | '12h';

export type WindowSettings = {
  width: number;
  height: number;
  x: number;
  y: number;
  hasPosition: boolean;
};

export type Settings = {
  bitcoinCurrency: BitcoinCurrency;
  clockFormat: ClockFormat;
  marketRefreshSeconds: 30 | 60;
  weatherRefreshMinutes: 10 | 15;
  startOnLogin: boolean;
  minimizeToTray: boolean;
  window: WindowSettings;
};

export type ResourceKey = 'gold' | 'bitcoin' | 'weather';

export type DashboardResults = {
  gold?: ApiResult<GoldData>;
  bitcoin?: ApiResult<BitcoinData>;
  weather?: ApiResult<WeatherData>;
};

export const DEFAULT_SETTINGS: Settings = {
  bitcoinCurrency: 'both',
  clockFormat: '24h',
  marketRefreshSeconds: 60,
  weatherRefreshMinutes: 10,
  startOnLogin: false,
  minimizeToTray: false,
  window: {
    width: 1280,
    height: 800,
    x: 0,
    y: 0,
    hasPosition: false,
  },
};
