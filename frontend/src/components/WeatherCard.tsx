import type { ApiResult, WeatherData } from '../types';
import { formatHumidity, formatTemperature, formatWind } from '../lib/format';
import { CardMeta, OfflineState, Skeleton, StaleBadge } from './Badges';
import { WeatherIcon } from './WeatherIcon';

type WeatherCardProps = {
  result?: ApiResult<WeatherData>;
  loading: boolean;
};

export function WeatherCard({ result, loading }: WeatherCardProps) {
  const data = result?.data;
  const showSkeleton = loading && !data;
  const showOffline = !loading && !data;

  return (
    <article className="flex h-full flex-col justify-between overflow-hidden rounded-xl border border-dark-border bg-dark-surface transition-colors hover:border-dark-border-strong">
      <header className="flex items-center justify-between border-b border-dark-border px-lg py-md">
        <div className="flex items-center gap-sm">
          <span className="h-2 w-2 rounded-full bg-accent-cyan" aria-hidden="true" />
          <h2 className="font-mono text-title-sm uppercase text-dark-ink">02 // BANGKOK WEATHER</h2>
        </div>
        <span className="font-mono text-micro uppercase text-dark-ink-muted">BANGKOK, TH</span>
      </header>

      {data ? (
        <div className="flex flex-1 flex-col justify-between gap-md p-md">
          <div className="flex items-center justify-between gap-md">
            <div className="flex items-center gap-md">
              <div
                className="flex h-16 w-16 shrink-0 items-center justify-center rounded-lg border border-dark-border bg-dark-surface-elevated"
                aria-label={data.descriptionEn}
              >
                <WeatherIcon condition={data.condition} />
              </div>
              <div className="flex flex-col gap-xs">
                <p className="font-display text-hero-xl text-dark-ink tabular-nums">
                  {formatTemperature(data.temperatureC)}
                </p>
                <p className="font-body text-thai-md text-dark-ink-secondary">
                  {data.descriptionTh} · {data.descriptionEn}
                </p>
              </div>
            </div>
            {result?.stale ? <StaleBadge /> : null}
          </div>

          <div className="grid grid-cols-3 gap-md">
            <div className="flex flex-col gap-xs rounded-lg border border-dark-border bg-dark-surface-elevated px-md py-sm">
              <span className="font-mono text-micro uppercase text-dark-ink-muted">FEELS LIKE</span>
              <span className="font-display text-title-lg text-dark-ink tabular-nums">
                {formatTemperature(data.apparentC)}
              </span>
            </div>
            <div className="flex flex-col gap-xs rounded-lg border border-dark-border bg-dark-surface-elevated px-md py-sm">
              <span className="font-mono text-micro uppercase text-dark-ink-muted">HUMIDITY</span>
              <span className="font-display text-title-lg text-dark-ink tabular-nums">
                {formatHumidity(data.humidity)}
              </span>
            </div>
            <div className="flex flex-col gap-xs rounded-lg border border-dark-border bg-dark-surface-elevated px-md py-sm">
              <span className="font-mono text-micro uppercase text-dark-ink-muted">WIND SPEED</span>
              <span className="font-display text-title-lg text-dark-ink tabular-nums">
                {formatWind(data.windKmh)}
              </span>
            </div>
          </div>

          <CardMeta
            updatedAt={result?.updatedAt ?? ''}
            cached={Boolean(result?.cached)}
            stale={Boolean(result?.stale)}
            error={result?.error}
            source={data.source || 'open-meteo'}
          />
        </div>
      ) : showSkeleton ? (
        <div
          className="flex flex-1 flex-col justify-between gap-md p-md"
          aria-label="Loading weather"
        >
          <div className="flex items-center gap-md">
            <Skeleton className="h-20 w-20" />
            <div className="flex flex-1 flex-col gap-sm">
              <Skeleton className="h-12 w-36" />
              <Skeleton className="h-4 w-48" />
            </div>
          </div>
          <div className="grid grid-cols-3 gap-md">
            <Skeleton className="h-16" />
            <Skeleton className="h-16" />
            <Skeleton className="h-16" />
          </div>
          <Skeleton className="h-4 w-40" />
        </div>
      ) : showOffline ? (
        <OfflineState
          message="ไม่สามารถเชื่อมต่อข้อมูลสภาพอากาศกรุงเทพฯ ได้"
          error={result?.error}
        />
      ) : null}
    </article>
  );
}
