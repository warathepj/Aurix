type HeaderProps = {
  busy: boolean;
  onRefresh: () => void;
  onOpenSettings: () => void;
};

export function Header({ busy, onRefresh, onOpenSettings }: HeaderProps) {
  return (
    <header className="flex flex-wrap items-center justify-between gap-md border-b border-dark-border bg-dark-surface px-lg py-md">
      <div className="flex items-center gap-md">
        <div
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-dark-border-strong bg-dark-surface-elevated"
          aria-hidden="true"
        >
          <svg className="h-6 w-6" viewBox="0 0 24 24" fill="none">
            <polygon points="12,2 21,7 21,17 12,22 3,17 3,7" stroke="#38BDF8" strokeWidth="2" />
            <polygon points="12,6 17,15 7,15" fill="#FBBF24" />
          </svg>
        </div>
        <div className="flex flex-col">
          <div className="flex items-center gap-sm">
            <h1 className="font-display text-title-lg uppercase tracking-wider text-dark-ink">
              AURIX
            </h1>
            <span className="rounded border border-dark-border-strong bg-dark-surface-elevated px-sm py-0.5 font-mono text-micro uppercase text-accent-cyan">
              OS 2040
            </span>
          </div>
          <p className="font-mono text-micro uppercase text-dark-ink-muted">
            PRECISION TELEMETRY // BANGKOK NODE
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-md">
        <button
          type="button"
          onClick={onOpenSettings}
          className="inline-flex cursor-pointer items-center justify-center gap-sm rounded-lg border border-dark-border-strong bg-dark-surface-elevated px-md py-sm font-mono text-micro uppercase text-dark-ink-secondary transition-colors hover:border-accent-cyan hover:text-dark-ink"
        >
          <svg
            className="h-4 w-4 shrink-0"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="square"
            aria-hidden="true"
          >
            <circle cx="12" cy="12" r="3" />
            <path d="M12 2V5M12 19V22M4.93 4.93L7.05 7.05M16.95 16.95L19.07 19.07M2 12H5M19 12H22M4.93 19.07L7.05 16.95M16.95 7.05L19.07 4.93" />
          </svg>
          SETTINGS
        </button>

        <button
          id="refresh-btn"
          type="button"
          onClick={onRefresh}
          disabled={busy}
          className="inline-flex cursor-pointer items-center justify-center gap-sm rounded-lg bg-dark-ink px-md py-sm font-mono text-micro uppercase text-dark-bg transition-all hover:bg-accent-cyan active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:bg-dark-ink"
        >
          <svg
            className={`h-4 w-4 shrink-0 ${busy ? 'animate-spin' : ''}`}
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.5"
            strokeLinecap="square"
            aria-hidden="true"
          >
            <path d="M21 12a9 9 0 1 1-2.64-6.36" />
            <polyline points="21 3 21 9 15 9" />
          </svg>
          <span>{busy ? 'SYNCING...' : 'REFRESH'}</span>
        </button>
      </div>
    </header>
  );
}
