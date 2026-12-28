import { Radio, ShieldAlert, Wifi, WifiOff, CloudUpload } from 'lucide-react';

export default function TopBar({
  activeView,
  onChangeView,
  isOnline,
  queuedCount,
  isSyncing,
}) {
  return (
    <header className="sticky top-0 z-40 border-b border-slate-800 bg-slate-950/95 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-red-600 text-white shadow-lg shadow-red-900/40">
            <Radio className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-lg font-extrabold tracking-tight text-white leading-none">
              Beacon<span className="text-red-500">30</span>
            </h1>
            <p className="text-[11px] font-medium uppercase tracking-wider text-slate-400">
              Disaster Response &amp; SOS
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 sm:gap-3">
          {/* Online / Offline status pill + queue badge */}
          <div
            className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold ${
              isOnline
                ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
                : 'border-amber-500/40 bg-amber-500/15 text-amber-300'
            }`}
          >
            {isOnline ? (
              <Wifi className="h-3.5 w-3.5" />
            ) : (
              <WifiOff className="h-3.5 w-3.5" />
            )}
            <span>{isOnline ? 'Online' : 'Offline Mode'}</span>
            {queuedCount > 0 && (
              <span className="ml-1 inline-flex items-center gap-1 rounded-full bg-amber-500 px-1.5 py-0.5 text-[10px] font-bold text-slate-950">
                <CloudUpload className="h-2.5 w-2.5" />
                {isSyncing ? 'Syncing…' : `${queuedCount} queued`}
              </span>
            )}
          </div>

          {/* View switcher */}
          <nav
            aria-label="Primary view"
            className="inline-flex rounded-xl border border-slate-700 bg-slate-900 p-1"
          >
            <button
              type="button"
              onClick={() => onChangeView('victim')}
              className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition sm:text-sm ${
                activeView === 'victim'
                  ? 'bg-red-600 text-white shadow'
                  : 'text-slate-300 hover:bg-slate-800 hover:text-white'
              }`}
            >
              <ShieldAlert className="h-4 w-4" />
              <span>Citizen SOS</span>
            </button>
            <button
              type="button"
              onClick={() => onChangeView('rescue')}
              className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition sm:text-sm ${
                activeView === 'rescue'
                  ? 'bg-sky-600 text-white shadow'
                  : 'text-slate-300 hover:bg-slate-800 hover:text-white'
              }`}
            >
              <Radio className="h-4 w-4" />
              <span>Rescue Command</span>
            </button>
          </nav>
        </div>
      </div>
    </header>
  );
}
