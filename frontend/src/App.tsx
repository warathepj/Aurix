import { useEffect, useState } from 'react';
import { EventsOn } from '../wailsjs/runtime/runtime';
import { BitcoinCard } from './components/BitcoinCard';
import { ClockCard } from './components/ClockCard';
import { GoldPriceCard } from './components/GoldPriceCard';
import { Header } from './components/Header';
import { SettingsModal } from './components/SettingsModal';
import { StatusBar } from './components/StatusBar';
import { WeatherCard } from './components/WeatherCard';
import { useDashboard } from './hooks/useDashboard';

function App() {
  const { settings, results, chart, loading, refreshing, busy, refreshAll, saveUserSettings } =
    useDashboard();
  const [settingsOpen, setSettingsOpen] = useState(false);

  useEffect(() => {
    const offRefresh = EventsOn('tray:refresh', () => {
      void refreshAll();
    });
    const offSettings = EventsOn('tray:settings', () => {
      setSettingsOpen(true);
    });
    return () => {
      offRefresh();
      offSettings();
    };
  }, [refreshAll]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'r') {
        event.preventDefault();
        void refreshAll();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [refreshAll]);

  return (
    <div className="flex h-screen w-full flex-col justify-between overflow-hidden bg-dark-bg">
      <div className="shrink-0">
        <Header
          busy={busy}
          onRefresh={() => void refreshAll()}
          onOpenSettings={() => setSettingsOpen(true)}
        />
      </div>

      <main className="flex min-h-0 flex-1 flex-col justify-center overflow-y-auto p-md">
        <div className="grid w-full grid-cols-1 items-stretch gap-md lg:grid-cols-2">
          <ClockCard clockFormat={settings.clockFormat} />
          <WeatherCard result={results.weather} loading={loading.weather} />
          <GoldPriceCard result={results.gold} loading={loading.gold} />
          <BitcoinCard
            result={results.bitcoin}
            chart={chart}
            loading={loading.bitcoin}
            currency={settings.bitcoinCurrency}
          />
        </div>
      </main>

      <div className="shrink-0">
        <StatusBar results={results} loading={loading} refreshing={refreshing} />
      </div>

      {settingsOpen ? (
        <SettingsModal
          settings={settings}
          onClose={() => setSettingsOpen(false)}
          onSave={saveUserSettings}
        />
      ) : null}
    </div>
  );
}

export default App;
