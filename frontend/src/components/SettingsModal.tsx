import { useEffect, useState } from 'react';
import type { BitcoinCurrency, ClockFormat, Settings } from '../types';

type SettingsModalProps = {
  settings: Settings;
  onClose: () => void;
  onSave: (settings: Settings) => Promise<void>;
};

type Option<T extends string | number> = {
  value: T;
  label: string;
};

function OptionGroup<T extends string | number>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: Array<Option<T>>;
  onChange: (value: T) => void;
}) {
  return (
    <div className="flex flex-col gap-sm">
      <span className="font-mono text-micro uppercase text-dark-ink-muted">{label}</span>
      <div
        className="flex flex-wrap gap-xs self-start rounded-lg border border-dark-border bg-dark-bg p-xs"
        role="group"
        aria-label={label}
      >
        {options.map((option) => {
          const active = option.value === value;
          return (
            <button
              key={String(option.value)}
              type="button"
              aria-pressed={active}
              onClick={() => onChange(option.value)}
              className={`cursor-pointer rounded px-sm py-xs font-mono text-micro uppercase transition-colors ${
                active
                  ? 'bg-accent-cyan text-dark-bg'
                  : 'text-dark-ink-secondary hover:text-dark-ink'
              }`}
            >
              {option.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}

function ToggleRow({
  label,
  description,
  checked,
  onChange,
}: {
  label: string;
  description: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <div className="flex items-center justify-between gap-md rounded-lg border border-dark-border bg-dark-surface-elevated px-md py-sm">
      <div className="flex flex-col gap-xs">
        <span className="font-mono text-micro uppercase text-dark-ink">{label}</span>
        <span className="font-body text-[12px] leading-4 text-dark-ink-muted">{description}</span>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        onClick={() => onChange(!checked)}
        className={`relative h-6 w-12 shrink-0 cursor-pointer rounded border transition-colors ${
          checked ? 'border-accent-cyan bg-accent-cyan/20' : 'border-dark-border-strong bg-dark-bg'
        }`}
      >
        <span
          className={`absolute top-0.5 h-4 w-4 rounded transition-transform ${
            checked ? 'translate-x-6 bg-accent-cyan' : 'translate-x-0.5 bg-dark-ink-muted'
          }`}
        />
      </button>
    </div>
  );
}

export function SettingsModal({ settings, onClose, onSave }: SettingsModalProps) {
  const [draft, setDraft] = useState<Settings>(settings);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !saving) {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose, saving]);

  const update = <K extends keyof Settings>(key: K, value: Settings[K]) => {
    setDraft((previous) => ({ ...previous, [key]: value }));
  };

  const submit = async () => {
    if (saving) {
      return;
    }
    setSaving(true);
    setError(null);
    try {
      await onSave(draft);
      onClose();
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : 'ไม่สามารถบันทึกการตั้งค่าได้');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-lg"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !saving) {
          onClose();
        }
      }}
    >
      <div
        className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-xl border border-dark-border-strong bg-dark-surface"
        role="dialog"
        aria-modal="true"
        aria-labelledby="settings-title"
      >
        <header className="flex items-center justify-between border-b border-dark-border px-lg py-md">
          <div className="flex items-center gap-sm">
            <span className="h-2 w-2 rounded-full bg-accent-cyan" aria-hidden="true" />
            <h2 id="settings-title" className="font-mono text-title-sm uppercase text-dark-ink">
              SYSTEM SETTINGS
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            aria-label="Close settings"
            className="cursor-pointer rounded border border-dark-border bg-dark-surface-elevated px-sm py-xs font-mono text-micro uppercase text-dark-ink-secondary transition-colors hover:border-dark-border-strong hover:text-dark-ink disabled:opacity-50"
          >
            ESC
          </button>
        </header>

        <div className="flex flex-1 flex-col gap-md overflow-y-auto p-lg">
          <div className="grid grid-cols-1 gap-md sm:grid-cols-2">
            <OptionGroup<BitcoinCurrency>
              label="BITCOIN DISPLAY CURRENCY"
              value={draft.bitcoinCurrency}
              onChange={(value) => update('bitcoinCurrency', value)}
              options={[
                { value: 'both', label: 'THB + USD' },
                { value: 'thb', label: 'THB' },
                { value: 'usd', label: 'USD' },
              ]}
            />
            <OptionGroup<ClockFormat>
              label="CLOCK FORMAT"
              value={draft.clockFormat}
              onChange={(value) => update('clockFormat', value)}
              options={[
                { value: '24h', label: '24H' },
                { value: '12h', label: '12H' },
              ]}
            />
            <OptionGroup<30 | 60>
              label="MARKET REFRESH"
              value={draft.marketRefreshSeconds}
              onChange={(value) => update('marketRefreshSeconds', value)}
              options={[
                { value: 30, label: '30 SEC' },
                { value: 60, label: '60 SEC' },
              ]}
            />
            <OptionGroup<10 | 15>
              label="WEATHER REFRESH"
              value={draft.weatherRefreshMinutes}
              onChange={(value) => update('weatherRefreshMinutes', value)}
              options={[
                { value: 10, label: '10 MIN' },
                { value: 15, label: '15 MIN' },
              ]}
            />
          </div>

          <div className="grid grid-cols-1 gap-md sm:grid-cols-2">
            <ToggleRow
              label="START WITH SYSTEM"
              description="เปิด Aurix อัตโนมัติเมื่อเข้าสู่ระบบ"
              checked={draft.startOnLogin}
              onChange={(value) => update('startOnLogin', value)}
            />
            <ToggleRow
              label="MINIMIZE TO TRAY"
              description="เมื่อกดปิดหน้าต่าง ให้ซ่อนไปที่ system tray"
              checked={draft.minimizeToTray}
              onChange={(value) => update('minimizeToTray', value)}
            />
          </div>

          {error ? (
            <p className="rounded border border-status-negative-border bg-status-negative-bg px-md py-sm font-body text-[12px] text-status-negative">
              {error}
            </p>
          ) : null}
        </div>

        <footer className="flex items-center justify-end gap-md border-t border-dark-border px-lg py-md">
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            className="cursor-pointer rounded-lg border border-dark-border-strong bg-dark-surface-elevated px-md py-sm font-mono text-micro uppercase text-dark-ink-secondary transition-colors hover:text-dark-ink disabled:opacity-50"
          >
            CANCEL
          </button>
          <button
            type="button"
            onClick={submit}
            disabled={saving}
            className="cursor-pointer rounded-lg bg-dark-ink px-md py-sm font-mono text-micro uppercase text-dark-bg transition-colors hover:bg-accent-cyan disabled:cursor-not-allowed disabled:opacity-50"
          >
            {saving ? 'SAVING...' : 'SAVE SETTINGS'}
          </button>
        </footer>
      </div>
    </div>
  );
}
