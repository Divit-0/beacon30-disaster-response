import {
  MapPin,
  Droplets,
  Utensils,
  Cross,
  Accessibility,
} from 'lucide-react';

const STATUS_STYLES = {
  OPEN: 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300',
  FULL: 'border-amber-500/40 bg-amber-500/15 text-amber-300',
  CLOSED: 'border-rose-500/40 bg-rose-500/15 text-rose-300',
};

export default function ShelterCard({ shelter, distanceKm }) {
  const capacity = Math.max(0, Number(shelter.totalCapacity) || 0);
  const occupancy = Math.max(0, Number(shelter.currentOccupancy) || 0);
  const pct = capacity > 0 ? Math.min(100, Math.round((occupancy / capacity) * 100)) : 0;

  const barColor =
    shelter.status === 'CLOSED'
      ? 'bg-slate-500'
      : pct >= 90
      ? 'bg-rose-500'
      : pct >= 70
      ? 'bg-amber-500'
      : 'bg-emerald-500';

  const supplies = shelter.supplies || {};

  return (
    <article className="rounded-2xl border border-slate-800 bg-slate-900/90 p-4 shadow-sm transition hover:border-slate-700">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="text-base font-bold text-white leading-snug">
            {shelter.name}
          </h3>
          <p className="mt-1 flex items-start gap-1.5 text-xs text-slate-400">
            <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-500" />
            <span>{shelter.address}</span>
          </p>
        </div>

        <div className="flex flex-col items-end gap-1.5 shrink-0">
          <span
            className={`rounded-full border px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wide ${
              STATUS_STYLES[shelter.status] || STATUS_STYLES.CLOSED
            }`}
          >
            {shelter.status}
          </span>
          {typeof distanceKm === 'number' && Number.isFinite(distanceKm) && (
            <span className="text-xs font-semibold text-sky-400">
              {distanceKm < 1
                ? `${Math.round(distanceKm * 1000)} m`
                : `${distanceKm.toFixed(1)} km`}
            </span>
          )}
        </div>
      </div>

      {/* Capacity progress bar */}
      <div className="mt-3">
        <div className="mb-1 flex items-center justify-between text-xs">
          <span className="font-medium text-slate-400">Occupancy</span>
          <span className="font-bold text-slate-200">
            {occupancy} / {capacity} ({pct}%)
          </span>
        </div>
        <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-800">
          <div
            className={`h-full rounded-full transition-all duration-300 ${barColor}`}
            style={{ width: `${pct}%` }}
          />
        </div>
      </div>

      {/* Supply & accessibility badges */}
      <div className="mt-3 flex flex-wrap gap-1.5">
        <SupplyBadge label="Water" available={Boolean(supplies.water)} Icon={Droplets} />
        <SupplyBadge label="Food" available={Boolean(supplies.food)} Icon={Utensils} />
        <SupplyBadge label="Medical" available={Boolean(supplies.medical)} Icon={Cross} />
        {shelter.isAccessible && (
          <span className="inline-flex items-center gap-1 rounded-lg border border-sky-500/30 bg-sky-500/10 px-2 py-0.5 text-[11px] font-semibold text-sky-300">
            <Accessibility className="h-3 w-3" />
            Accessible
          </span>
        )}
      </div>
    </article>
  );
}

function SupplyBadge({ label, available, Icon }) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-lg border px-2 py-0.5 text-[11px] font-semibold ${
        available
          ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
          : 'border-slate-700 bg-slate-800/70 text-slate-500 line-through'
      }`}
    >
      <Icon className="h-3 w-3" />
      {label}
    </span>
  );
}
