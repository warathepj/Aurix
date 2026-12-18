import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { GoldPriceCard } from './GoldPriceCard';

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

describe('GoldPriceCard', () => {
  it('renders the loading skeleton', () => {
    render(<GoldPriceCard loading />);
    expect(screen.getByLabelText('Loading gold price')).toBeInTheDocument();
  });

  it('renders gold spot values and labels', () => {
    render(<GoldPriceCard loading={false} result={sampleGold} />);
    expect(screen.getByText(/03 \/\/ GOLD SPOT/)).toBeInTheDocument();
    expect(screen.getByText('$3,704.22')).toBeInTheDocument();
    expect(screen.getByText('$119.09')).toBeInTheDocument();
    expect(screen.getByText(/NOT THAI RETAIL GOLD-BAR PRICING/)).toBeInTheDocument();
    expect(screen.getByText(/14:32:18 ICT/)).toBeInTheDocument();
  });

  it('shows stale data with the last good value', () => {
    render(
      <GoldPriceCard
        loading={false}
        result={{
          ...sampleGold,
          stale: true,
          cached: true,
          error: 'gold provider: unexpected HTTP status 503',
        }}
      />,
    );
    expect(screen.getByText('STALE')).toBeInTheDocument();
    expect(screen.getByText('$3,704.22')).toBeInTheDocument();
    expect(screen.getByText('REFRESH FAILED')).toBeInTheDocument();
  });

  it('shows the offline state when there is no data', () => {
    render(
      <GoldPriceCard
        loading={false}
        result={{
          updatedAt: '',
          stale: true,
          cached: false,
          error: 'gold provider: request failed',
        }}
      />,
    );
    expect(screen.getByText('NO SIGNAL // OFFLINE')).toBeInTheDocument();
    expect(screen.getByText(/ไม่สามารถเชื่อมต่อข้อมูลราคาทองคำสปอตได้/)).toBeInTheDocument();
  });
});
