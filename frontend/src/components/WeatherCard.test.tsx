import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { WeatherCard } from './WeatherCard';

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

describe('WeatherCard', () => {
  it('renders the loading skeleton', () => {
    render(<WeatherCard loading />);
    expect(screen.getByLabelText('Loading weather')).toBeInTheDocument();
  });

  it('renders current Bangkok conditions with Thai and English labels', () => {
    render(<WeatherCard loading={false} result={sampleWeather} />);
    expect(screen.getByText('28.8°C')).toBeInTheDocument();
    expect(screen.getByText('มีเมฆบางส่วน · PARTLY CLOUDY')).toBeInTheDocument();
    expect(screen.getByText('35.2°C')).toBeInTheDocument();
    expect(screen.getByText('81%')).toBeInTheDocument();
    expect(screen.getByText('2.7 KM/H')).toBeInTheDocument();
    expect(screen.getByText(/15:15:00 ICT/)).toBeInTheDocument();
  });

  it('shows a stale warning while keeping the last value', () => {
    render(
      <WeatherCard
        loading={false}
        result={{ ...sampleWeather, stale: true, cached: true, error: 'provider timeout' }}
      />,
    );
    expect(screen.getByText('STALE')).toBeInTheDocument();
    expect(screen.getByText('28.8°C')).toBeInTheDocument();
    expect(screen.getByText('REFRESH FAILED')).toBeInTheDocument();
  });

  it('shows the offline state without data', () => {
    render(
      <WeatherCard
        loading={false}
        result={{
          updatedAt: '',
          stale: true,
          cached: false,
          error: 'weather provider: request failed',
        }}
      />,
    );
    expect(screen.getByText('NO SIGNAL // OFFLINE')).toBeInTheDocument();
    expect(screen.getByText(/ไม่สามารถเชื่อมต่อข้อมูลสภาพอากาศกรุงเทพฯ ได้/)).toBeInTheDocument();
  });
});
