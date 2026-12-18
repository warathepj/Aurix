import type { ApiResult, BitcoinChartData, BitcoinCurrency, BitcoinData } from '../types';
import { formatCompactTHB, formatCompactUSD, formatTHB, formatUSD } from '../lib/format';
import { CardMeta, ChangeBadge, OfflineState, Skeleton, StaleBadge } from './Badges';

type BitcoinCardProps = {
  result?: ApiResult<BitcoinData>;
  chart?: ApiResult<BitcoinChartData>;
  loading: boolean;
  currency: BitcoinCurrency;
};

function BitcoinSparkline({
  data,
  positive,
  stale,
}: {
  data: BitcoinChartData;
  positive: boolean;
  stale: boolean;
}) {
  const prices = data.prices;
  const min = Math.min(...prices);
  const max = Math.max(...prices);
  const span = max - min;
  const width = 312;
  const offsetX = 4;

  const yFor = (price: number) => (span === 0 ? 28 : 50 - ((price - min) / span) * 44);
  const points = prices
    .map((price, index) => {
      const x = offsetX + (index / (prices.length - 1)) * width;
      return `${x.toFixed(1)},${yFor(price).toFixed(1)}`;
    })
    .join(' ');
  const lastY = yFor(prices[prices.length - 1]);
  const lineColor = positive ? '#34D399' : '#FB7185';
  const rangeLabel =
    data.currency === 'usd'
      ? `L: ${formatCompactUSD(data.low)} · H: ${formatCompactUSD(data.high)}`
      : `L: ${formatCompactTHB(data.low)} · H: ${formatCompactTHB(data.high)}`;

  return (
    <div className="flex flex-col gap-xs rounded-lg border border-dark-border bg-dark-surface-elevated px-md py-sm">
      <div className="flex items-center justify-between gap-sm">
        <span className="font-mono text-micro uppercase text-dark-ink-muted">
          24H TRAJECTORY
          {stale ? <span className="text-status-warning"> · STALE</span> : null}
        </span>
        <span className="font-mono text-micro uppercase text-dark-ink-secondary tabular-nums">
          {rangeLabel}
        </span>
      </div>
      <svg
        className="h-12 w-full"
        viewBox="0 0 320 56"
        preserveAspectRatio="none"
        role="img"
        aria-label="Bitcoin 24-hour price chart"
      >
        <line x1="0" y1="28" x2="320" y2="28" stroke="#1E293B" strokeDasharray="4 4" />
        <polyline fill="none" stroke={lineColor} strokeWidth="2.5" points={points} />
        <circle cx={offsetX + width} cy={lastY} r="3.5" fill="#38BDF8" />
      </svg>
    </div>
  );
}

export function BitcoinCard({ result, chart, loading, currency }: BitcoinCardProps) {
  const data = result?.data;
  const showSkeleton = loading && !data;
  const showOffline = !loading && !data;

  const primaryIsTHB = currency !== 'usd';
  const primaryLabel = primaryIsTHB ? 'BTC / THB PRIMARY' : 'BTC / USD PRIMARY';
  const primaryPrice = data ? (primaryIsTHB ? formatTHB(data.thb) : formatUSD(data.usd)) : '';
  const secondaryPrice =
    data && currency === 'both'
      ? primaryIsTHB
        ? `USD ${formatUSD(data.usd)}`
        : `THB ${formatTHB(data.thb)}`
      : null;
  const primaryChange = data ? (primaryIsTHB ? data.thbChange24h : data.usdChange24h) : undefined;
  const secondaryChange =
    currency === 'both' ? (primaryIsTHB ? data?.usdChange24h : data?.thbChange24h) : undefined;
  const secondaryChangeLabel = primaryIsTHB ? 'USD 24H' : 'THB 24H';
  const headerCurrency =
    currency === 'both' ? 'BTC / THB · USD' : `BTC / ${currency.toUpperCase()}`;
  const expectedChartCurrency = currency === 'usd' ? 'usd' : 'thb';
  const chartData =
    chart?.data && chart.data.currency === expectedChartCurrency && chart.data.prices.length > 1
      ? chart.data
      : undefined;

  return (
    <article className="flex h-full flex-col justify-between overflow-hidden rounded-xl border border-dark-border bg-dark-surface transition-colors hover:border-dark-border-strong">
      <header className="flex items-center justify-between border-b border-dark-border px-lg py-md">
        <div className="flex items-center gap-sm">
          <span className="h-2 w-2 rounded-full bg-status-positive" aria-hidden="true" />
          <h2 className="font-mono text-title-sm uppercase text-dark-ink">04 // BITCOIN</h2>
        </div>
        <span className="font-mono text-micro uppercase text-dark-ink-muted">{headerCurrency}</span>
      </header>

      {data ? (
        <div className="flex flex-1 flex-col justify-between gap-sm p-md">
          <div className="flex items-start justify-between gap-md">
            <div className="flex flex-col gap-xs">
              <span className="font-mono text-micro uppercase text-dark-ink-muted">
                {primaryLabel}
              </span>
              <p className="font-display text-hero-lg text-dark-ink tabular-nums">{primaryPrice}</p>
              {secondaryPrice ? (
                <p className="font-mono text-title-sm text-dark-ink-secondary tabular-nums">
                  {secondaryPrice}
                </p>
              ) : null}
            </div>
            <div className="flex flex-col items-end gap-xs">
              {result?.stale ? <StaleBadge /> : null}
              <ChangeBadge change={primaryChange} label="24H" />
              {currency === 'both' ? (
                <ChangeBadge change={secondaryChange} label={secondaryChangeLabel} />
              ) : null}
            </div>
          </div>

          {chartData ? (
            <BitcoinSparkline
              data={chartData}
              positive={(primaryChange ?? 0) >= 0}
              stale={Boolean(chart?.stale)}
            />
          ) : (
            <div className="flex flex-col gap-xs rounded-lg border border-dark-border bg-dark-surface-elevated px-md py-sm">
              <div className="flex items-center justify-between gap-sm">
                <span className="font-mono text-micro uppercase text-dark-ink-muted">
                  24H TRAJECTORY
                </span>
                <span className="font-mono text-micro uppercase text-dark-ink-muted">
                  {chart?.error ? 'UNAVAILABLE' : 'LOADING...'}
                </span>
              </div>
              {chart?.error ? (
                <div
                  className="flex h-14 items-center justify-center font-mono text-[10px] uppercase text-dark-ink-muted"
                  title={chart.error}
                >
                  24H CHART TEMPORARILY UNAVAILABLE
                </div>
              ) : (
                <Skeleton className="h-14 w-full" />
              )}
            </div>
          )}

          <CardMeta
            updatedAt={result?.updatedAt ?? ''}
            cached={Boolean(result?.cached)}
            stale={Boolean(result?.stale)}
            error={result?.error}
            source={data.source || 'coingecko'}
          />
        </div>
      ) : showSkeleton ? (
        <div
          className="flex flex-1 flex-col justify-between gap-sm p-md"
          aria-label="Loading Bitcoin price"
        >
          <div className="flex flex-col gap-sm">
            <Skeleton className="h-10 w-56" />
            <Skeleton className="h-4 w-36" />
          </div>
          <Skeleton className="h-24 w-full" />
          <Skeleton className="h-4 w-40" />
        </div>
      ) : showOffline ? (
        <OfflineState message="ไม่สามารถเชื่อมต่อข้อมูลราคาบิตคอยน์ได้" error={result?.error} />
      ) : null}
    </article>
  );
}
