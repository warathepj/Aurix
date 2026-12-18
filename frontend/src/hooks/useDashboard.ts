import { useCallback, useEffect, useRef, useState } from 'react';
import {
  getBangkokWeather,
  getBitcoinChart,
  getBitcoinPrice,
  getGoldPrice,
  getSettings,
  saveSettings,
} from '../api';
import type {
  ApiResult,
  BitcoinChartData,
  DashboardResults,
  ResourceKey,
  Settings,
} from '../types';
import { DEFAULT_SETTINGS } from '../types';

type LoadingMap = Record<ResourceKey, boolean>;
type Fetcher = (force: boolean) => Promise<ApiResult<unknown>>;

function errorMessage(error: unknown): string {
  if (error instanceof Error && error.message) {
    return error.message;
  }
  if (typeof error === 'string' && error.length > 0) {
    return error;
  }
  return 'REQUEST FAILED';
}

const INITIAL_LOADING: LoadingMap = { gold: true, bitcoin: true, weather: true };

export function useDashboard() {
  const [settings, setSettings] = useState<Settings>(DEFAULT_SETTINGS);
  const [results, setResults] = useState<DashboardResults>({});
  const [chart, setChart] = useState<ApiResult<BitcoinChartData> | undefined>();
  const [loading, setLoading] = useState<LoadingMap>(INITIAL_LOADING);
  const [refreshing, setRefreshing] = useState(false);
  const [ready, setReady] = useState(false);

  const mountedRef = useRef(true);
  const initialLoadedRef = useRef(false);
  const refreshingRef = useRef(false);
  const chartRequestRef = useRef(0);
  const inFlightKeys = useRef<Record<ResourceKey, boolean>>({
    gold: false,
    bitcoin: false,
    weather: false,
  });

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const loadResource = useCallback(async (key: ResourceKey, fetcher: Fetcher, force: boolean) => {
    if (inFlightKeys.current[key]) {
      return;
    }
    inFlightKeys.current[key] = true;
    setLoading((previous) => ({ ...previous, [key]: true }));

    try {
      const result = await fetcher(force);
      if (!mountedRef.current) {
        return;
      }
      setResults((previous) => ({ ...previous, [key]: result }));
    } catch (error) {
      if (!mountedRef.current) {
        return;
      }
      const message = errorMessage(error);
      setResults((previous) => {
        const existing = previous[key];
        if (existing?.data) {
          return {
            ...previous,
            [key]: { ...existing, stale: true, error: message },
          };
        }
        return {
          ...previous,
          [key]: { updatedAt: '', stale: true, cached: false, error: message },
        };
      });
    } finally {
      inFlightKeys.current[key] = false;
      if (mountedRef.current) {
        setLoading((previous) => ({ ...previous, [key]: false }));
      }
    }
  }, []);

  const loadChart = useCallback(async (currency: 'thb' | 'usd', force: boolean) => {
    const requestId = chartRequestRef.current + 1;
    chartRequestRef.current = requestId;
    try {
      const result = await getBitcoinChart(currency, force);
      if (mountedRef.current && requestId === chartRequestRef.current) {
        setChart(result);
      }
    } catch (error) {
      if (!mountedRef.current || requestId !== chartRequestRef.current) {
        return;
      }
      const message = errorMessage(error);
      setChart((previous) => {
        if (previous?.data) {
          return { ...previous, stale: true, error: message };
        }
        return { updatedAt: '', stale: true, cached: false, error: message };
      });
    }
  }, []);

  const chartCurrency: 'thb' | 'usd' = settings.bitcoinCurrency === 'usd' ? 'usd' : 'thb';

  useEffect(() => {
    let cancelled = false;
    getSettings()
      .then((loaded) => {
        if (!cancelled) {
          setSettings(loaded);
        }
      })
      .catch((error) => {
        console.error('โหลดการตั้งค่าไม่สำเร็จ', error);
      })
      .finally(() => {
        if (!cancelled) {
          setReady(true);
        }
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!ready || initialLoadedRef.current) {
      return;
    }
    initialLoadedRef.current = true;
    void loadResource('gold', getGoldPrice, false);
    void loadResource('bitcoin', getBitcoinPrice, false);
    void loadResource('weather', getBangkokWeather, false);
  }, [ready, loadResource]);

  useEffect(() => {
    if (!ready) {
      return;
    }
    void loadChart(chartCurrency, false);
  }, [ready, chartCurrency, loadChart]);

  useEffect(() => {
    if (!ready) {
      return;
    }

    const poll = (key: ResourceKey, fetcher: Fetcher) => {
      if (refreshingRef.current || inFlightKeys.current[key]) {
        return;
      }
      void loadResource(key, fetcher, false);
    };

    // Poll slightly after each backend cache TTL so the request is not served
    // the just-expiring cached value and missed until the following interval.
    const goldTimer = window.setInterval(() => poll('gold', getGoldPrice), 61_000);
    const bitcoinTimer = window.setInterval(
      () => poll('bitcoin', getBitcoinPrice),
      settings.marketRefreshSeconds * 1000 + 1_000,
    );
    const weatherTimer = window.setInterval(
      () => poll('weather', getBangkokWeather),
      settings.weatherRefreshMinutes * 60_000 + 5_000,
    );
    const chartTimer = window.setInterval(
      () => void loadChart(chartCurrency, false),
      5 * 60_000 + 5_000,
    );

    return () => {
      window.clearInterval(goldTimer);
      window.clearInterval(bitcoinTimer);
      window.clearInterval(weatherTimer);
      window.clearInterval(chartTimer);
    };
  }, [
    ready,
    chartCurrency,
    settings.marketRefreshSeconds,
    settings.weatherRefreshMinutes,
    loadChart,
    loadResource,
  ]);

  const refreshAll = useCallback(async () => {
    if (
      refreshingRef.current ||
      inFlightKeys.current.gold ||
      inFlightKeys.current.bitcoin ||
      inFlightKeys.current.weather
    ) {
      return;
    }
    refreshingRef.current = true;
    setRefreshing(true);
    try {
      await Promise.allSettled([
        loadResource('gold', getGoldPrice, true),
        loadResource('bitcoin', getBitcoinPrice, true),
        loadChart(chartCurrency, true),
        loadResource('weather', getBangkokWeather, true),
      ]);
    } finally {
      refreshingRef.current = false;
      if (mountedRef.current) {
        setRefreshing(false);
      }
    }
  }, [chartCurrency, loadChart, loadResource]);

  const saveUserSettings = useCallback(async (next: Settings) => {
    const saved = await saveSettings(next);
    setSettings(saved);
  }, []);

  const busy = refreshing || loading.gold || loading.bitcoin || loading.weather;

  return {
    settings,
    results,
    chart,
    loading,
    refreshing,
    busy,
    refreshAll,
    saveUserSettings,
  };
}
