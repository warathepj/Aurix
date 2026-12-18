import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { StatusBar } from './StatusBar';

const idleLoading = { gold: false, bitcoin: false, weather: false };

const sampleGold = {
  data: {
    symbol: 'XAU/USD',
    currency: 'USD',
    unit: 'troy_oz',
    priceUsd: 3704.22,
    perGramUsd: 119.09,
    source: 'xaus.com',
    priceAsOf: '2026-12-17T07:32:18Z',
  },
  updatedAt: '2026-12-17T07:32:18Z',
  stale: false,
  cached: false,
  error: '',
};

const sampleWeather = {
  data: {
    temperatureC: 28.8,
    apparentC: 35.2,
    humidity: 81,
    weatherCode: 2,
    windKmh: 2.7,
    isDay: true,
    condition: 'partly-cloudy',
    descriptionTh: 'มีเมฆบางส่วน',
    descriptionEn: 'PARTLY CLOUDY',
    observedAt: '2026-12-18T08:15',
    source: 'open-meteo',
  },
  updatedAt: '2026-12-18T08:15:00Z',
  stale: false,
  cached: false,
  error: '',
};

describe('StatusBar', () => {
  it('shows syncing while the initial load is running', () => {
    render(
      <StatusBar
        results={{}}
        loading={{ gold: true, bitcoin: true, weather: true }}
        refreshing={false}
      />,
    );
    expect(screen.getByText('SYNCING TELEMETRY...')).toBeInTheDocument();
  });

  it('shows offline when every feed fails on startup', () => {
    const failure = {
      updatedAt: '',
      stale: true,
      cached: false,
      error: 'network unavailable',
    };
    render(
      <StatusBar
        results={{ gold: failure, bitcoin: failure, weather: failure }}
        loading={idleLoading}
        refreshing={false}
      />,
    );
    expect(screen.getByText('SYSTEM OFFLINE')).toBeInTheDocument();
  });

  it('shows stale data when a feed has an error alongside live data', () => {
    render(
      <StatusBar
        results={{
          gold: sampleGold,
          weather: sampleWeather,
          bitcoin: {
            updatedAt: '',
            stale: true,
            cached: false,
            error: 'rate limited',
          },
        }}
        loading={idleLoading}
        refreshing={false}
      />,
    );
    expect(screen.getByText('STALE DATA')).toBeInTheDocument();
    expect(screen.getByText(/15:15:00 ICT/)).toBeInTheDocument();
  });

  it('shows system online and latest update time when feeds are healthy', () => {
    render(
      <StatusBar
        results={{ gold: sampleGold, weather: sampleWeather }}
        loading={idleLoading}
        refreshing={false}
      />,
    );
    expect(screen.getByText('SYSTEM ONLINE')).toBeInTheDocument();
    expect(screen.getByText('15:15:00 ICT')).toBeInTheDocument();
  });
});
