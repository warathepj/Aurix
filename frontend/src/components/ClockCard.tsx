import { useEffect, useState } from 'react';
import { formatThaiDate, getClockParts } from '../lib/format';
import type { ClockFormat } from '../types';

export function ClockCard({ clockFormat }: { clockFormat: ClockFormat }) {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  const parts = getClockParts(now, clockFormat);
  const thaiDate = formatThaiDate(now);

  return (
    <article className="flex h-full flex-col justify-between rounded-xl border border-dark-border bg-dark-surface transition-colors hover:border-dark-border-strong">
      <header className="flex items-center justify-between border-b border-dark-border px-lg py-md">
        <div className="flex items-center gap-sm">
          <span className="h-2 w-2 rounded-full bg-accent-cyan" aria-hidden="true" />
          <h2 className="font-mono text-title-sm uppercase text-dark-ink">01 // CHRONOGRAPH</h2>
        </div>
        <span className="font-mono text-micro uppercase text-dark-ink-muted">ICT · UTC+7</span>
      </header>

      <div className="flex flex-1 flex-col justify-between gap-md p-md">
        <div className="flex items-center justify-between gap-md rounded-lg border border-dark-border bg-dark-surface-elevated px-lg py-md">
          <p
            className="font-display text-hero-xl text-dark-ink tabular-nums"
            aria-label={`Bangkok time ${parts.hours}:${parts.minutes}:${parts.seconds} ${parts.period}`}
          >
            <span>{parts.hours}</span>
            <span className="blink-colon">:</span>
            <span>{parts.minutes}</span>
            <span className="blink-colon">:</span>
            <span>{parts.seconds}</span>
          </p>
          <span className="rounded border border-dark-border-strong bg-dark-bg px-sm py-xs font-mono text-micro uppercase text-accent-cyan">
            {parts.period}
          </span>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-sm border-t border-dark-border pt-sm">
          <div className="flex flex-col gap-xs">
            <span className="font-mono text-micro uppercase text-dark-ink-muted">
              THAI CALENDAR (พ.ศ.)
            </span>
            <p className="font-body text-thai-lg text-dark-ink">{thaiDate}</p>
          </div>
          <span className="rounded border border-dark-border bg-dark-surface-elevated px-sm py-xs font-mono text-micro uppercase text-dark-ink-secondary">
            ASIA/BANGKOK
          </span>
        </div>
      </div>
    </article>
  );
}
