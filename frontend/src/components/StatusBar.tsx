import { formatTimeICT } from '../lib/format';
import type { DashboardResults, ResourceKey } from '../types';

type StatusBarProps = {
  results: DashboardResults;
  loading: Record<ResourceKey, boolean>;
  refreshing: boolean;
};

type FeedState = 'ok' | 'warn' | 'error' | 'idle';

function feedState(result: DashboardResults[ResourceKey], loading: boolean): FeedState {
  if (result?.data) {
    return result.stale || result.error ? 'warn' : 'ok';
  }
  if (result?.error) {
    return 'error';
  }
  if (loading) {
    return 'warn';
  }
  return 'idle';
}

function ledClass(state: FeedState): string {
  switch (state) {
    case 'ok':
      return 'bg-status-positive';
    case 'warn':
      return 'bg-status-warning';
    case 'error':
      return 'bg-status-negative';
    default:
      return 'bg-dark-ink-muted';
  }
}

const FEEDS: Array<{ key: ResourceKey; label: string }> = [
  { key: 'gold', label: 'XAU/USD' },
  { key: 'bitcoin', label: 'BTC FEED' },
  { key: 'weather', label: 'BKK METEO' },
];

export function StatusBar({ results, loading, refreshing }: StatusBarProps) {
  const keys: ResourceKey[] = ['gold', 'bitcoin', 'weather'];
  const anyData = keys.some((key) => Boolean(results[key]?.data));
  const anyLoading = keys.some((key) => loading[key]);
  const anyStale = keys.some((key) => results[key]?.stale || Boolean(results[key]?.error));
  const allOffline = keys.every((key) => !results[key]?.data && Boolean(results[key]?.error));

  let systemState: 'online' | 'syncing' | 'stale' | 'offline';
  let systemText: string;
  if (!anyData && (refreshing || anyLoading)) {
    systemState = 'syncing';
    systemText = 'SYNCING TELEMETRY...';
  } else if (allOffline || (!anyData && !anyLoading)) {
    systemState = 'offline';
    systemText = 'SYSTEM OFFLINE';
  } else if (refreshing || anyLoading) {
    systemState = 'syncing';
    systemText = 'SYNCING TELEMETRY...';
  } else if (anyStale) {
    systemState = 'stale';
    systemText = 'STALE DATA';
  } else {
    systemState = 'online';
    systemText = 'SYSTEM ONLINE';
  }

  const systemLed =
    systemState === 'online'
      ? 'bg-status-positive'
      : systemState === 'offline'
        ? 'bg-status-negative'
        : 'bg-status-warning';

  const timestamps = keys
    .map((key) => results[key]?.updatedAt)
    .filter((value): value is string => Boolean(value))
    .map((value) => new Date(value).getTime())
    .filter((value) => !Number.isNaN(value));
  const latest = timestamps.length > 0 ? Math.max(...timestamps) : 0;
  const lastUpdated = latest > 0 ? formatTimeICT(new Date(latest).toISOString()) : '--:--:-- ICT';

  return (
    <footer className="flex flex-wrap items-center justify-between gap-md border-t border-dark-border bg-dark-surface px-lg py-sm">
      <div className="flex items-center gap-sm">
        <span
          id="system-led"
          className={`inline-block h-2.5 w-2.5 shrink-0 rounded-full ${systemLed}`}
          role="status"
          aria-label={systemText}
        />
        <span id="system-status-text" className="font-mono text-micro uppercase text-dark-ink">
          {systemText}
        </span>
      </div>

      <div className="flex items-center gap-sm">
        <span className="font-mono text-micro uppercase text-dark-ink-muted">LAST UPDATED:</span>
        <span
          id="last-updated-time"
          className="font-mono text-micro uppercase text-dark-ink tabular-nums"
        >
          {lastUpdated}
        </span>
      </div>

      <div className="flex flex-wrap items-center gap-md" aria-label="API connection indicators">
        {FEEDS.map((feed) => {
          const state = feedState(results[feed.key], loading[feed.key]);
          return (
            <div
              className="flex items-center gap-xs"
              key={feed.key}
              title={`${feed.label}: ${state}`}
            >
              <span className={`api-led inline-block h-2 w-2 rounded-full ${ledClass(state)}`} />
              <span className="font-mono text-micro uppercase text-dark-ink-secondary">
                {feed.label}
              </span>
            </div>
          );
        })}
      </div>
    </footer>
  );
}
