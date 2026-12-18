import type { ApiResult, GoldData } from '../types';
import { formatUSD } from '../lib/format';
import { CardMeta, OfflineState, Skeleton, StaleBadge } from './Badges';

type GoldPriceCardProps = {
  result?: ApiResult<GoldData>;
  loading: boolean;
};

export function GoldPriceCard({ result, loading }: GoldPriceCardProps) {
  const data = result?.data;
  const showSkeleton = loading && !data;
  const showOffline = !loading && !data;

  return (
    <article className="flex h-full flex-col justify-between overflow-hidden rounded-xl border border-dark-border bg-dark-surface transition-colors hover:border-accent-gold-border">
      <header className="flex items-center justify-between border-b border-dark-border px-lg py-md">
        <div className="flex items-center gap-sm">
          <span className="h-2 w-2 rounded-full bg-accent-gold" aria-hidden="true" />
          <h2 className="font-mono text-title-sm uppercase text-accent-gold">
            03 // GOLD SPOT · XAU/USD
          </h2>
        </div>
        <span className="font-mono text-micro uppercase text-dark-ink-muted">USD / TROY OZ</span>
      </header>

      {data ? (
        <div className="flex flex-1 flex-col justify-between gap-sm p-md">
          <div className="flex items-center justify-between gap-sm">
            <div className="flex flex-col gap-xs">
              <p className="font-body text-thai-lg text-dark-ink">
                ทองคำสปอต XAU/USD (ไม่ใช่ราคาทองแท่งไทย)
              </p>
              <span className="font-mono text-micro uppercase text-dark-ink-muted">
                INTERNATIONAL SPOT · {data.symbol || 'XAU/USD'}
              </span>
            </div>
            {result?.stale ? <StaleBadge /> : null}
          </div>

          <div className="grid grid-cols-2 gap-md">
            <div className="flex flex-col gap-xs rounded-lg border border-accent-gold-border bg-accent-gold-bg px-md py-sm">
              <span className="font-mono text-micro uppercase text-accent-gold">
                PER TROY OUNCE
              </span>
              <p className="font-display text-hero-lg text-accent-gold tabular-nums">
                {formatUSD(data.priceUsd, 2)}
              </p>
            </div>
            <div className="flex flex-col gap-xs rounded-lg border border-dark-border bg-dark-surface-elevated px-md py-sm">
              <span className="font-mono text-micro uppercase text-dark-ink-muted">PER GRAM</span>
              <p className="font-display text-hero-lg text-dark-ink tabular-nums">
                {formatUSD(data.perGramUsd, 2)}
              </p>
            </div>
          </div>

          <div className="flex flex-col gap-sm">
            <span className="font-mono text-[10px] uppercase tracking-wider text-dark-ink-muted">
              INTERNATIONAL SPOT PRICE · NOT THAI RETAIL GOLD-BAR PRICING
            </span>
            <CardMeta
              updatedAt={result?.updatedAt ?? ''}
              cached={Boolean(result?.cached)}
              stale={Boolean(result?.stale)}
              error={result?.error}
              source={data.source || 'xaus.com'}
            />
          </div>
        </div>
      ) : showSkeleton ? (
        <div
          className="flex flex-1 flex-col justify-between gap-sm p-md"
          aria-label="Loading gold price"
        >
          <div className="flex flex-col gap-sm">
            <Skeleton className="h-6 w-56" />
            <Skeleton className="h-4 w-44" />
          </div>
          <div className="grid grid-cols-2 gap-md">
            <Skeleton className="h-24" />
            <Skeleton className="h-24" />
          </div>
          <Skeleton className="h-4 w-64" />
        </div>
      ) : showOffline ? (
        <OfflineState message="ไม่สามารถเชื่อมต่อข้อมูลราคาทองคำสปอตได้" error={result?.error} />
      ) : null}
    </article>
  );
}
