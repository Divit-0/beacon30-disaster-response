import { useState } from 'react';
import { X, Minus, Plus, Building2 } from 'lucide-react';
import api from '../services/api';

const STATUS_OPTIONS = ['OPEN', 'FULL', 'CLOSED'];

export default function ShelterManagerDrawer({ isOpen, onClose, shelters }) {
  const [updatingId, setUpdatingId] = useState(null);
  const [errorMsg, setErrorMsg] = useState('');

  if (!isOpen) return null;

  async function patchShelter(shelterId, payload) {
    setUpdatingId(shelterId);
    setErrorMsg('');
    try {
      await api.patch(`/api/shelters/${shelterId}`, payload);
    } catch (err) {
      setErrorMsg(err.response?.data?.error || 'Failed to update shelter.');
    } finally {
      setUpdatingId(null);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-slate-950/70 backdrop-blur-xs">
      <div
        className="flex h-full w-full max-w-md flex-col border-l border-slate-800 bg-slate-950 shadow-2xl"
        role="dialog"
        aria-label="Shelter Manager"
      >
        <div className="flex items-center justify-between border-b border-slate-800 px-5 py-4">
          <div className="flex items-center gap-2.5">
            <Building2 className="h-5 w-5 text-emerald-400" />
            <h2 className="text-base font-extrabold text-white">
              Shelter Manager
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close shelter manager"
            className="cursor-pointer rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-800 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {errorMsg && (
          <div className="mx-5 mt-3 rounded-xl border border-rose-500/40 bg-rose-500/15 px-3 py-2 text-xs font-medium text-rose-200">
            {errorMsg}
          </div>
        )}

        <div className="custom-scroll flex-1 space-y-3 overflow-y-auto p-5">
          {shelters.length === 0 ? (
            <p className="text-sm text-slate-400">No shelters available.</p>
          ) : (
            shelters.map((shelter) => {
              const isBusy = updatingId === shelter._id;
              const capacity = Number(shelter.totalCapacity) || 0;
              const occupancy = Number(shelter.currentOccupancy) || 0;

              return (
                <div
                  key={shelter._id}
                  className="rounded-2xl border border-slate-800 bg-slate-900 p-4"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="text-sm font-bold text-white">
                        {shelter.name}
                      </h3>
                      <p className="text-xs text-slate-400">
                        Capacity: {occupancy} / {capacity}
                      </p>
                    </div>
                  </div>

                  {/* Occupancy controls */}
                  <div className="mt-3 flex items-center gap-2">
                    <button
                      type="button"
                      disabled={isBusy || occupancy <= 0}
                      onClick={() =>
                        patchShelter(shelter._id, {
                          currentOccupancy: Math.max(0, occupancy - 10),
                        })
                      }
                      className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-slate-700 bg-slate-800 px-2.5 py-1.5 text-xs font-bold text-slate-200 hover:bg-slate-700 disabled:opacity-40"
                    >
                      <Minus className="h-3.5 w-3.5" /> 10
                    </button>

                    <input
                      type="number"
                      min={0}
                      max={Math.max(capacity, occupancy)}
                      defaultValue={occupancy}
                      key={`${shelter._id}-${occupancy}`}
                      onBlur={(e) => {
                        const val = Number(e.target.value);
                        if (Number.isFinite(val) && val >= 0 && val !== occupancy) {
                          patchShelter(shelter._id, { currentOccupancy: val });
                        }
                      }}
                      className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 text-center text-sm font-bold text-white focus:border-emerald-500 focus:outline-none"
                    />

                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() =>
                        patchShelter(shelter._id, {
                          currentOccupancy: occupancy + 10,
                        })
                      }
                      className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-slate-700 bg-slate-800 px-2.5 py-1.5 text-xs font-bold text-slate-200 hover:bg-slate-700 disabled:opacity-40"
                    >
                      <Plus className="h-3.5 w-3.5" /> 10
                    </button>
                  </div>

                  {/* Status toggle */}
                  <div className="mt-3 grid grid-cols-3 gap-1.5">
                    {STATUS_OPTIONS.map((status) => (
                      <button
                        key={status}
                        type="button"
                        disabled={isBusy || shelter.status === status}
                        onClick={() => patchShelter(shelter._id, { status })}
                        className={`cursor-pointer rounded-lg border py-1.5 text-[11px] font-bold transition disabled:cursor-default ${
                          shelter.status === status
                            ? status === 'OPEN'
                              ? 'border-emerald-500 bg-emerald-600 text-white'
                              : status === 'FULL'
                              ? 'border-amber-500 bg-amber-500 text-slate-950'
                              : 'border-rose-500 bg-rose-600 text-white'
                            : 'border-slate-700 bg-slate-950 text-slate-400 hover:border-slate-500 hover:text-white'
                        }`}
                      >
                        {status}
                      </button>
                    ))}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
