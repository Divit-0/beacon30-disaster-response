import { useCallback, useEffect, useState } from 'react';
import { CheckCircle2 } from 'lucide-react';
import TopBar from './components/TopBar';
import VictimHome from './pages/VictimHome';
import RescueDashboard from './pages/RescueDashboard';
import { getQueuedSosCount, syncQueuedSos } from './services/offlineQueue';

export default function App() {
  const [activeView, setActiveView] = useState('victim');
  const [isOnline, setIsOnline] = useState(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const [queuedCount, setQueuedCount] = useState(0);
  const [isSyncing, setIsSyncing] = useState(false);
  const [syncNotice, setSyncNotice] = useState('');

  const refreshQueueCount = useCallback(async () => {
    try {
      const count = await getQueuedSosCount();
      setQueuedCount(count);
    } catch {
      // Ignore IndexedDB unavailability errors
    }
  }, []);

  const attemptSync = useCallback(async () => {
    setIsSyncing(true);
    try {
      const { synced, remaining } = await syncQueuedSos();
      setQueuedCount(remaining);
      if (synced > 0) {
        setSyncNotice(
          `Synced ${synced} queued SOS ${synced === 1 ? 'request' : 'requests'} back to Beacon30.`
        );
        setTimeout(() => setSyncNotice(''), 5000);
      }
    } finally {
      setIsSyncing(false);
    }
  }, []);

  useEffect(() => {
    refreshQueueCount().then(() => {
      if (navigator.onLine) {
        attemptSync();
      }
    });

    const handleOnline = () => {
      setIsOnline(true);
      attemptSync();
    };
    const handleOffline = () => {
      setIsOnline(false);
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, [attemptSync, refreshQueueCount]);

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <TopBar
        activeView={activeView}
        onChangeView={setActiveView}
        isOnline={isOnline}
        queuedCount={queuedCount}
        isSyncing={isSyncing}
      />

      {syncNotice && (
        <div className="mx-auto mt-3 max-w-5xl px-4 sm:px-6">
          <div className="flex items-center gap-2 rounded-xl border border-emerald-500/40 bg-emerald-500/15 px-4 py-2.5 text-sm font-semibold text-emerald-200">
            <CheckCircle2 className="h-4 w-4 text-emerald-400" />
            <span>{syncNotice}</span>
          </div>
        </div>
      )}

      {activeView === 'victim' ? (
        <VictimHome isOnline={isOnline} onQueueChanged={refreshQueueCount} />
      ) : (
        <RescueDashboard />
      )}
    </div>
  );
}
