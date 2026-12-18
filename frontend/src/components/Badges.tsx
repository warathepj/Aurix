import type { ReactNode } from 'react';
import { formatSignedPercent, formatTimeICT } from '../lib/format';

export function StaleBadge() {
  return (
    <span
      className="rounded border border-status-warning-border bg-status-warning-bg px-sm py-xs font-mono text-micro uppercase text-status-warning"
      role="status"
    >
      STALE
    </span>
  );
}

export function CachedTag() {
  return (
    <span className="rounded border border-dark-border bg-dark-surface-elevated px-sm py-0.5 font-mono text-[10px] uppercase tracking-wider text-dark-ink-muted">
      CACHED
    </span>
  );
}

export function ChangeBadge({ change, label = '24H' }: { change?: number | null; label?: string }) {
  if (change === undefined || change === null || Number.isNaN(change)) {
    return (
      <span className="inline-flex items-center gap-xs rounded border border-dark-border bg-dark-surface-elevated px-sm py-xs font-mono text-micro uppercase text-dark-ink-muted tabular-nums">
        --% ({label})
      </span>
    );
  }

  const positive = change >= 0;
  const colors = positive
    ? 'border-status-positive-border bg-status-positive-bg text-status-positive'
    : 'border-status-negative-border bg-status-negative-bg text-status-negative';

  return (
    <span
      className={`inline-flex items-center gap-xs rounded border px-sm py-xs font-mono text-micro uppercase tabular-nums ${colors}`}
      aria-label={`${label} change ${formatSignedPercent(change)}`}
    >
      <svg className="h-3 w-3" viewBox="0 0 12 12" fill="currentColor" aria-hidden="true">
        <polygon points={positive ? '6,2 11,9 1,9' : '6,10 1,3 11,3'} />
      </svg>
      <span>
        {formatSignedPercent(change)} ({label})
      </span>
    </span>
  );
}

export function Skeleton({ className = '' }: { className?: string }) {
  return <div className={`skeleton-pulse rounded bg-dark-surface-elevated ${className}`} />;
}

export function OfflineState({ message, error }: { message: ReactNode; error?: string }) {
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-sm rounded-b-xl bg-status-negative-bg p-lg text-center">
      <span className="rounded border border-status-negative-border bg-dark-bg px-md py-xs font-mono text-micro uppercase text-status-negative">
        NO SIGNAL // OFFLINE
      </span>
      <p className="font-body text-thai-md text-dark-ink-secondary">{message}</p>
      {error ? (
        <p
          className="max-w-full break-words font-mono text-[10px] uppercase leading-4 text-status-negative/80"
          title={error}
        >
          {error}
        </p>
      ) : null}
    </div>
  );
}

export function CardMeta({
  updatedAt,
  cached,
  stale,
  error,
  source,
}: {
  updatedAt: string;
  cached: boolean;
  stale: boolean;
  error?: string;
  source: string;
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-sm border-t border-dark-border pt-sm">
      <span className="font-mono text-micro uppercase text-dark-ink-muted">
        LAST UPDATED:{' '}
        <span className="text-dark-ink-secondary tabular-nums">{formatTimeICT(updatedAt)}</span>
      </span>
      <div className="flex flex-wrap items-center gap-sm">
        {error ? (
          <span
            className="font-mono text-[10px] uppercase tracking-wider text-status-warning"
            title={error}
          >
            REFRESH FAILED
          </span>
        ) : null}
        {cached && !stale ? <CachedTag /> : null}
        <span className="font-mono text-[10px] uppercase tracking-wider text-dark-ink-muted">
          {source}
        </span>
      </div>
    </div>
  );
}
