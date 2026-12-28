import { useCallback, useEffect, useState } from 'react';
import { Building2, RefreshCw, Radio } from 'lucide-react';
import api from '../services/api';
import socket from '../services/socket';
import RescueMap from '../components/RescueMap';
import SosQueueCard from '../components/SosQueueCard';
import ShelterManagerDrawer from '../components/ShelterManagerDrawer';

function sortByTriage(list) {
  return [...list].sort((a, b) => {
    if ((b.triageScore || 0) !== (a.triageScore || 0)) {
      return (b.triageScore || 0) - (a.triageScore || 0);
    }
    return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
  });
}

export default function RescueDashboard() {
  const [sosList, setSosList] = useState([]);
  const [shelters, setShelters] = useState([]);
  const [responderName, setResponderName] = useState('Rescue Unit 1');
  const [focusCoords, setFocusCoords] = useState(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [busyId, setBusyId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const [nowMs, setNowMs] = useState(() => Date.now());

  const fetchDashboardData = useCallback(async () => {
    setLoading(true);
    setErrorMsg('');
    try {
      const [sosRes, shelterRes] = await Promise.all([
        api.get('/api/sos'),
        api.get('/api/shelters'),
      ]);
      setSosList(sortByTriage(sosRes.data));
      setShelters(shelterRes.data);
    } catch {
      setErrorMsg('Unable to reach Beacon30 backend. Retrying when online.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchDashboardData();
  }, [fetchDashboardData]);

  // Refresh relative wait times every 30s
  useEffect(() => {
    const timer = setInterval(() => setNowMs(Date.now()), 30000);
    return () => clearInterval(timer);
  }, []);

  // Live Socket.io subscriptions
  useEffect(() => {
    const handleNewSos = (created) => {
      setSosList((prev) => {
        if (prev.some((item) => item._id === created._id)) return prev;
        return sortByTriage([created, ...prev]);
      });
    };

    const handleSosUpdated = (updated) => {
      setSosList((prev) => {
        if (updated.status === 'RESOLVED') {
          return prev.filter((item) => item._id !== updated._id);
        }
        const exists = prev.some((item) => item._id === updated._id);
        const next = exists
          ? prev.map((item) => (item._id === updated._id ? updated : item))
          : [updated, ...prev];
        return sortByTriage(next);
      });
    };

    const handleShelterUpdated = (updated) => {
      setShelters((prev) =>
        prev.map((s) => (s._id === updated._id ? updated : s))
      );
    };

    socket.on('new-sos', handleNewSos);
    socket.on('sos-updated', handleSosUpdated);
    socket.on('shelter-updated', handleShelterUpdated);

    return () => {
      socket.off('new-sos', handleNewSos);
      socket.off('sos-updated', handleSosUpdated);
      socket.off('shelter-updated', handleShelterUpdated);
    };
  }, []);

  async function handleClaim(id) {
    setBusyId(id);
    setErrorMsg('');
    try {
      await api.patch(`/api/sos/${id}/claim`, {
        claimedBy: responderName.trim() || 'Rescue Unit 1',
      });
    } catch (err) {
      setErrorMsg(err.response?.data?.error || 'Failed to claim SOS request.');
    } finally {
      setBusyId(null);
    }
  }

  async function handleResolve(id) {
    setBusyId(id);
    setErrorMsg('');
    try {
      await api.patch(`/api/sos/${id}/resolve`);
    } catch (err) {
      setErrorMsg(err.response?.data?.error || 'Failed to resolve SOS request.');
    } finally {
      setBusyId(null);
    }
  }

  function handleFocus(sos) {
    const coords = sos.location?.coordinates;
    if (Array.isArray(coords) && coords.length === 2) {
      setFocusCoords([coords[1], coords[0]]);
    }
  }

  const criticalCount = sosList.filter((s) => (s.triageScore || 0) >= 70).length;

  return (
    <main className="mx-auto max-w-[1600px] px-4 py-4 sm:px-6">
      {/* Sub-header controls */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-800 bg-slate-900/80 px-4 py-3">
        <div className="flex flex-wrap items-center gap-3">
          <div className="inline-flex items-center gap-2 text-sm font-black text-white">
            <Radio className="h-4 w-4 text-sky-400" />
            <span>Live Command Feed</span>
          </div>
          <span className="rounded-full bg-slate-800 px-2.5 py-0.5 text-xs font-bold text-slate-200">
            {sosList.length} active
          </span>
          {criticalCount > 0 && (
            <span className="rounded-full bg-red-600/25 border border-red-500/40 px-2.5 py-0.5 text-xs font-bold text-red-300">
              {criticalCount} critical
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <label className="flex items-center gap-2 text-xs text-slate-400">
            <span className="hidden font-semibold sm:inline">Unit:</span>
            <input
              type="text"
              value={responderName}
              onChange={(e) => setResponderName(e.target.value)}
              placeholder="Rescue Unit 1"
              className="w-36 rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs font-semibold text-white focus:border-sky-500 focus:outline-none"
            />
          </label>

          <button
            type="button"
            onClick={fetchDashboardData}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-bold text-slate-200 hover:bg-slate-700"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>

          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white transition hover:bg-emerald-500"
          >
            <Building2 className="h-3.5 w-3.5" />
            Shelter Manager ({shelters.length})
          </button>
        </div>
      </div>

      {errorMsg && (
        <div className="mb-4 rounded-xl border border-rose-500/40 bg-rose-500/15 px-4 py-2.5 text-xs font-semibold text-rose-200">
          {errorMsg}
        </div>
      )}

      {/* Split-Screen Layout */}
      <div className="grid gap-4 lg:h-[calc(100vh-180px)] lg:min-h-[520px] lg:grid-cols-12">
        {/* Left: Leaflet Map */}
        <section className="h-[420px] lg:col-span-7 lg:h-full xl:col-span-8">
          <RescueMap
            sosList={sosList}
            shelters={shelters}
            focusCoords={focusCoords}
          />
        </section>

        {/* Right: Live Triage Queue */}
        <section className="flex flex-col rounded-2xl border border-slate-800 bg-slate-950/60 lg:col-span-5 lg:h-full lg:overflow-hidden xl:col-span-4">
          <div className="flex items-center justify-between border-b border-slate-800 px-4 py-3">
            <h2 className="text-sm font-black uppercase tracking-wider text-slate-200">
              Live Triage Queue
            </h2>
            <span className="text-[11px] font-medium text-slate-400">
              Sorted by score ↓
            </span>
          </div>

          <div className="custom-scroll flex-1 space-y-2.5 overflow-y-auto p-3">
            {sosList.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-700 p-6 text-center text-sm text-slate-400">
                {loading
                  ? 'Loading active SOS requests…'
                  : 'All clear — no active SOS requests in the queue.'}
              </div>
            ) : (
              sosList.map((sos) => (
                <SosQueueCard
                  key={sos._id}
                  sos={sos}
                  nowMs={nowMs}
                  onClaim={handleClaim}
                  onResolve={handleResolve}
                  onFocus={handleFocus}
                  isBusy={busyId === sos._id}
                />
              ))
            )}
          </div>
        </section>
      </div>

      <ShelterManagerDrawer
        isOpen={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        shelters={shelters}
      />
    </main>
  );
}
