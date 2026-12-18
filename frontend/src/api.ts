import {
  GetAppSettings,
  GetBangkokWeather,
  GetBitcoinChart,
  GetBitcoinPrice,
  GetGoldPrice,
  SaveAppSettings,
} from '../wailsjs/go/main/App';
import { services } from '../wailsjs/go/models';
import {
  DEFAULT_SETTINGS,
  type ApiResult,
  type BitcoinChartData,
  type BitcoinCurrency,
  type BitcoinData,
  type ClockFormat,
  type GoldData,
  type Settings,
  type WeatherCondition,
  type WeatherData,
} from './types';

function normalizeResult<T>(
  raw: {
    data?: unknown;
    updatedAt?: string;
    stale?: boolean;
    cached?: boolean;
    error?: string;
  } | null,
): ApiResult<T> {
  const data =
    raw?.data && typeof raw.data === 'object'
      ? ({ ...(raw.data as Record<string, unknown>) } as unknown as T)
      : undefined;
  return {
    data,
    updatedAt: raw?.updatedAt ?? '',
    stale: Boolean(raw?.stale),
    cached: Boolean(raw?.cached),
    error: raw?.error || undefined,
  };
}

function normalizeBitcoin(raw: services.BitcoinResult): ApiResult<BitcoinData> {
  const result = normalizeResult<BitcoinData>(raw);
  if (result.data) {
    result.data = {
      ...result.data,
      thbChange24h:
        typeof result.data.thbChange24h === 'number' ? result.data.thbChange24h : undefined,
      usdChange24h:
        typeof result.data.usdChange24h === 'number' ? result.data.usdChange24h : undefined,
    };
  }
  return result;
}

function normalizeWeather(raw: services.WeatherResult): ApiResult<WeatherData> {
  const result = normalizeResult<WeatherData>(raw);
  if (result.data) {
    result.data = {
      ...result.data,
      condition: (result.data.condition || 'cloudy') as WeatherCondition,
    };
  }
  return result;
}

export async function getGoldPrice(force = false): Promise<ApiResult<GoldData>> {
  return normalizeResult<GoldData>(await GetGoldPrice(force));
}

export async function getBitcoinPrice(force = false): Promise<ApiResult<BitcoinData>> {
  return normalizeBitcoin(await GetBitcoinPrice(force));
}

export async function getBitcoinChart(
  currency: 'thb' | 'usd',
  force = false,
): Promise<ApiResult<BitcoinChartData>> {
  return normalizeResult<BitcoinChartData>(await GetBitcoinChart(currency, force));
}

export async function getBangkokWeather(force = false): Promise<ApiResult<WeatherData>> {
  return normalizeWeather(await GetBangkokWeather(force));
}

function normalizeSettings(raw: services.Settings | null): Settings {
  if (!raw) {
    return DEFAULT_SETTINGS;
  }
  const currency = raw.bitcoinCurrency;
  const clock = raw.clockFormat;
  return {
    bitcoinCurrency: (currency === 'thb' || currency === 'usd'
      ? currency
      : 'both') as BitcoinCurrency,
    clockFormat: (clock === '12h' ? '12h' : '24h') as ClockFormat,
    marketRefreshSeconds: raw.marketRefreshSeconds === 30 ? 30 : 60,
    weatherRefreshMinutes: raw.weatherRefreshMinutes === 15 ? 15 : 10,
    startOnLogin: Boolean(raw.startOnLogin),
    minimizeToTray: Boolean(raw.minimizeToTray),
    window: {
      width: raw.window?.width || DEFAULT_SETTINGS.window.width,
      height: raw.window?.height || DEFAULT_SETTINGS.window.height,
      x: raw.window?.x || 0,
      y: raw.window?.y || 0,
      hasPosition: Boolean(raw.window?.hasPosition),
    },
  };
}

export async function getSettings(): Promise<Settings> {
  return normalizeSettings(await GetAppSettings());
}

export async function saveSettings(settings: Settings): Promise<Settings> {
  return normalizeSettings(await SaveAppSettings(new services.Settings(settings)));
}
