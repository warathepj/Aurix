import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { BitcoinCard } from './BitcoinCard';

const sampleBitcoin = {
  data: {
    thb: 1537755,
    usd: 45217,
    thbChange24h: 1.55,
    usdChange24h: -0.42,
    lastUpdated: '2026-12-17T07:32:18Z',
    source: 'coingecko',
  },
  updatedAt: '2026-12-17T07:32:18Z',
  stale: false,
  cached: false,
  error: '',
};

describe('BitcoinCard', () => {
  it('shows BTC/THB primary and BTC/USD secondary by default', () => {
    render(<BitcoinCard loading={false} currency="both" result={sampleBitcoin} />);
    expect(screen.getByText('BTC / THB PRIMARY')).toBeInTheDocument();
    expect(screen.getByText(/1,537,755/)).toBeInTheDocument();
    expect(screen.getByText(/USD \$45,217\.00/)).toBeInTheDocument();
    expect(screen.getByText('+1.55% (24H)')).toBeInTheDocument();
    expect(screen.getByText('-0.42% (USD 24H)')).toBeInTheDocument();
  });

  it('switches the primary currency and change to USD when configured', () => {
    render(<BitcoinCard loading={false} currency="usd" result={sampleBitcoin} />);
    expect(screen.getByText('BTC / USD PRIMARY')).toBeInTheDocument();
    expect(screen.getByText('$45,217.00')).toBeInTheDocument();
    expect(screen.getByText('-0.42% (24H)')).toBeInTheDocument();
  });

  it('renders the 24h sparkline when chart data matches the display currency', () => {
    render(
      <BitcoinCard
        loading={false}
        currency="both"
        result={sampleBitcoin}
        chart={{
          data: {
            currency: 'thb',
            prices: [1500000, 1520000, 1510000, 1540000],
            high: 1540000,
            low: 1500000,
            source: 'coingecko',
          },
          updatedAt: '2026-12-17T07:32:18Z',
          stale: false,
          cached: false,
          error: '',
        }}
      />,
    );
    expect(screen.getByLabelText('Bitcoin 24-hour price chart')).toBeInTheDocument();
    expect(screen.getByText(/24H TRAJECTORY/)).toBeInTheDocument();
  });
});
