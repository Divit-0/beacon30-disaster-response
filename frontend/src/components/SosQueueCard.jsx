import {
  Users,
  Clock,
  HeartPulse,
  CheckCircle2,
  UserCheck,
  Flame,
  Droplets,
  Stethoscope,
  AlertTriangle,
  Package,
} from 'lucide-react';

const CATEGORY_META = {
  MEDICAL: { label: 'Medical', Icon: Stethoscope, color: 'text-rose-300' },
  TRAPPED: { label: 'Trapped', Icon: AlertTriangle, color: 'text-red-300' },
  FIRE: { label: 'Fire', Icon: Flame, color: 'text-orange-300' },
  FLOOD: { label: 'Flood', Icon: Droplets, color: 'text-sky-300' },
  SUPPLIES: { label: 'Supplies', Icon: Package, color: 'text-emerald-300' },
};

function getScoreStyle(score) {
  if (score >= 70) {
    return {
      badge: 'bg-red-600 text-white shadow-red-900/50',
      border: 'border-red-500/50',
      label: 'CRITICAL',
    };
  }
  if (score >= 40) {
    return {
      badge: 'bg-amber-500 text-slate-950 shadow-amber-900/40',
      border: 'border-amber-500/40',
      label: 'MODERATE',
    };
  }
  return {
    badge: 'bg-sky-500 text-slate-950 shadow-sky-900/40',
    border: 'border-slate-700',
    label: 'STANDARD',
  };
}

function formatWaitTime(createdAt, nowMs) {
  const createdMs = createdAt ? new Date(createdAt).getTime() : nowMs;
  const diffMin = Math.max(0, Math.floor((nowMs - createdMs) / 60000));
  if (diffMin < 1) return 'Just now';
  if (diffMin < 60) return `${diffMin}m ago`;
  const hrs = Math.floor(diffMin / 60);
  const mins = diffMin % 60;
  return mins > 0 ? `${hrs}h ${mins}m ago` : `${hrs}h ago`;
}

export default function SosQueueCard({
  sos,
  nowMs,
  onClaim,
  onResolve,
  onFocus,
  isBusy,
}) {
  const score = Number(sos.triageScore) || 0;
  const scoreStyle = getScoreStyle(score);
  const meta = CATEGORY_META[sos.category] || {
    label: sos.category,
    Icon: AlertTriangle,
    color: 'text-slate-200',
  };
  const CategoryIcon = meta.Icon;

  return (
    <article
      onClick={() => onFocus?.(sos)}
      className={`cursor-pointer rounded-2xl border bg-slate-900/95 p-3.5 shadow-sm transition hover:bg-slate-800/80 ${scoreStyle.border}`}
    >
      <div className="flex items-start gap-3">
        {/* Priority score badge */}
        <div
          className={`flex h-14 w-14 shrink-0 flex-col items-center justify-center rounded-xl shadow ${scoreStyle.badge}`}
        >
          <span className="text-xl font-black leading-none">{score}</span>
          <span className="mt-0.5 text-[9px] font-extrabold tracking-wider opacity-90">
            {scoreStyle.label}
          </span>
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className={`inline-flex items-center gap-1.5 text-sm font-extrabold ${meta.color}`}>
              <CategoryIcon className="h-4 w-4" />
              <span>{meta.label}</span>
            </div>
            <span
              className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide ${
                sos.status === 'CLAIMED'
                  ? 'bg-indigo-500/20 text-indigo-300 border border-indigo-500/40'
                  : 'bg-red-500/15 text-red-300 border border-red-500/30'
              }`}
            >
              {sos.status}
            </span>
          </div>

          <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-300">
            <span className="inline-flex items-center gap-1">
              <Users className="h-3.5 w-3.5 text-slate-400" />
              {sos.peopleCount} {sos.peopleCount === 1 ? 'person' : 'people'}
            </span>
            <span className="inline-flex items-center gap-1 text-slate-400">
              <Clock className="h-3.5 w-3.5" />
              {formatWaitTime(sos.createdAt, nowMs)}
            </span>
            {sos.hasMedicalNeed && (
              <span className="inline-flex items-center gap-1 rounded-md bg-rose-500/20 px-1.5 py-0.5 text-[10px] font-bold text-rose-300">
                <HeartPulse className="h-3 w-3" />
                Medical
              </span>
            )}
          </div>

          {sos.notes && (
            <p className="mt-2 rounded-lg bg-slate-950/70 px-2.5 py-1.5 text-xs text-slate-300">
              {sos.notes}
            </p>
          )}

          {sos.status === 'CLAIMED' && sos.claimedBy && (
            <p className="mt-2 inline-flex items-center gap-1 text-[11px] font-semibold text-indigo-300">
              <UserCheck className="h-3.5 w-3.5" />
              Assigned to {sos.claimedBy}
            </p>
          )}

          {/* Action buttons */}
          <div className="mt-3 flex flex-wrap gap-2">
            {sos.status === 'OPEN' && (
              <button
                type="button"
                disabled={isBusy}
                onClick={(e) => {
                  e.stopPropagation();
                  onClaim(sos._id);
                }}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-sky-600 px-3 py-1.5 text-xs font-bold text-white transition hover:bg-sky-500 disabled:opacity-50"
              >
                <UserCheck className="h-3.5 w-3.5" />
                Claim Rescue
              </button>
            )}
            <button
              type="button"
              disabled={isBusy}
              onClick={(e) => {
                e.stopPropagation();
                onResolve(sos._id);
              }}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white transition hover:bg-emerald-500 disabled:opacity-50"
            >
              <CheckCircle2 className="h-3.5 w-3.5" />
              Mark Resolved
            </button>
          </div>
        </div>
      </div>
    </article>
  );
}
