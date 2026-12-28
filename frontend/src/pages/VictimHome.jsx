import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Stethoscope,
  AlertTriangle,
  Flame,
  Droplets,
  Package,
  MapPin,
  Navigation,
  Minus,
  Plus,
  HeartPulse,
  CheckCircle2,
  CloudOff,
  RefreshCw,
  MessageCircle,
  BellRing,
} from 'lucide-react';
import api from '../services/api';
import socket from '../services/socket';
import {
  queueSos,
  cacheShelters,
  getCachedShelters,
} from '../services/offlineQueue';
import ShelterCard from '../components/ShelterCard';
import TrustedContactsCard from '../components/TrustedContactsCard';

const TRUSTED_CONTACTS_KEY = 'beacon30_trusted_contacts';

function loadSavedTrustedContacts() {
  try {
    const raw = localStorage.getItem(TRUSTED_CONTACTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.slice(0, 2) : [];
  } catch {
    return [];
  }
}

function buildWhatsAppUrl({ category, peopleCount, hasMedicalNeed, lat, lng }) {
  const mapsUrl = `https://www.google.com/maps?q=${lat},${lng}`;
  const medicalLine = hasMedicalNeed ? ' (Medical need: YES)' : '';
  const text = `URGENT SOS via Beacon30: ${category} emergency for ${peopleCount} ${
    peopleCount === 1 ? 'person' : 'people'
  }${medicalLine}. My location: ${mapsUrl}`;
  return `https://wa.me/?text=${encodeURIComponent(text)}`;
}

const DEMO_LOCATION = {
  lat: 11.0778,
  lng: 76.9936,
  label: 'Demo: Saravanampatti, Coimbatore',
};

const CATEGORIES = [
  {
    id: 'MEDICAL',
    label: 'Medical',
    sub: 'Injury / Illness',
    Icon: Stethoscope,
    activeClass: 'border-rose-500 bg-rose-600 text-white shadow-lg shadow-rose-900/40',
  },
  {
    id: 'TRAPPED',
    label: 'Trapped',
    sub: 'Debris / Rescue',
    Icon: AlertTriangle,
    activeClass: 'border-red-500 bg-red-600 text-white shadow-lg shadow-red-900/40',
  },
  {
    id: 'FIRE',
    label: 'Fire',
    sub: 'Smoke / Flames',
    Icon: Flame,
    activeClass: 'border-orange-500 bg-orange-600 text-white shadow-lg shadow-orange-900/40',
  },
  {
    id: 'FLOOD',
    label: 'Flood',
    sub: 'Rising Water',
    Icon: Droplets,
    activeClass: 'border-sky-500 bg-sky-600 text-white shadow-lg shadow-sky-900/40',
  },
  {
    id: 'SUPPLIES',
    label: 'Supplies',
    sub: 'Food / Water',
    Icon: Package,
    activeClass: 'border-emerald-500 bg-emerald-600 text-white shadow-lg shadow-emerald-900/40',
  },
];

function haversineKm(lat1, lng1, lat2, lng2) {
  const toRad = (deg) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export default function VictimHome({ isOnline, onQueueChanged }) {
  const [category, setCategory] = useState('MEDICAL');
  const [peopleCount, setPeopleCount] = useState(1);
  const [hasMedicalNeed, setHasMedicalNeed] = useState(false);
  const [notes, setNotes] = useState('');

  const [location, setLocation] = useState(null);
  const [gpsStatus, setGpsStatus] = useState('idle'); // idle | locating | ready | error
  const [gpsMessage, setGpsMessage] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState(null); // { type: 'sent' | 'queued' | 'error', text, notifiedCount, whatsappUrl }
  const [trustedContacts, setTrustedContacts] = useState(() =>
    loadSavedTrustedContacts()
  );

  const handleTrustedContactsChange = useCallback((nextContacts) => {
    const capped = nextContacts.slice(0, 2);
    setTrustedContacts(capped);
    try {
      localStorage.setItem(TRUSTED_CONTACTS_KEY, JSON.stringify(capped));
    } catch {
      // Ignore storage quota errors
    }
  }, []);

  const [shelters, setShelters] = useState([]);
  const [usingCache, setUsingCache] = useState(false);
  const [loadingShelters, setLoadingShelters] = useState(false);

  const requestGps = useCallback(() => {
    if (!('geolocation' in navigator)) {
      setGpsStatus('error');
      setGpsMessage('Geolocation is not supported on this device. Use the demo location below.');
      return;
    }

    setGpsStatus('locating');
    setGpsMessage('Acquiring GPS signal…');

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocation({
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
          label: 'Live GPS',
        });
        setGpsStatus('ready');
        setGpsMessage('');
      },
      () => {
        setGpsStatus('error');
        setGpsMessage('Location unavailable. Tap "Use Demo Location" to continue.');
      },
      { enableHighAccuracy: true, timeout: 8000, maximumAge: 30000 }
    );
  }, []);

  useEffect(() => {
    requestGps();
  }, [requestGps]);

  const loadShelters = useCallback(async () => {
    setLoadingShelters(true);
    try {
      const params =
        location && Number.isFinite(location.lat) && Number.isFinite(location.lng)
          ? { lat: location.lat, lng: location.lng }
          : undefined;

      const { data } = await api.get('/api/shelters', { params });
      setShelters(data);
      setUsingCache(false);
      await cacheShelters(data);
    } catch {
      const cached = await getCachedShelters();
      setShelters(cached);
      setUsingCache(true);
    } finally {
      setLoadingShelters(false);
    }
  }, [location]);

  useEffect(() => {
    loadShelters();
  }, [loadShelters, isOnline]);

  useEffect(() => {
    const handleShelterUpdated = (updated) => {
      setShelters((prev) => {
        const next = prev.map((s) => (s._id === updated._id ? updated : s));
        cacheShelters(next).catch(() => {});
        return next;
      });
    };

    socket.on('shelter-updated', handleShelterUpdated);
    return () => {
      socket.off('shelter-updated', handleShelterUpdated);
    };
  }, []);

  const sortedShelters = useMemo(() => {
    return shelters
      .map((shelter) => {
        const coords = shelter.location?.coordinates;
        let distanceKm;
        if (location && Array.isArray(coords) && coords.length === 2) {
          distanceKm = haversineKm(location.lat, location.lng, coords[1], coords[0]);
        }
        return { shelter, distanceKm };
      })
      .sort((a, b) => {
        // Open shelters first when distances are both unavailable or keep nearest order
        if (typeof a.distanceKm === 'number' && typeof b.distanceKm === 'number') {
          return a.distanceKm - b.distanceKm;
        }
        return 0;
      });
  }, [shelters, location]);

  async function handleSendSos() {
    setFeedback(null);

    if (!location) {
      setFeedback({
        type: 'error',
        text: 'Please enable GPS or tap "Use Demo Location (Saravanampatti)" before sending SOS.',
      });
      return;
    }

    const payload = {
      location: {
        type: 'Point',
        coordinates: [location.lng, location.lat],
      },
      category,
      peopleCount,
      hasMedicalNeed,
      notes: notes.trim(),
      trustedContacts,
    };

    const whatsappUrl = buildWhatsAppUrl({
      category,
      peopleCount,
      hasMedicalNeed,
      lat: location.lat,
      lng: location.lng,
    });
    const contactCount = trustedContacts.length;

    setSubmitting(true);

    try {
      if (!navigator.onLine) {
        await queueSos(payload);
        await onQueueChanged?.();
        setFeedback({
          type: 'queued',
          text: 'Queued Offline — Will Auto-Sync as soon as your connection returns.',
          notifiedCount: contactCount,
          whatsappUrl,
        });
        setNotes('');
        return;
      }

      const { data } = await api.post('/api/sos', payload);
      setFeedback({
        type: 'sent',
        text: `SOS sent! Assigned live triage priority score: ${data.triageScore}/100.`,
        notifiedCount: contactCount,
        whatsappUrl,
      });
      setNotes('');
    } catch (err) {
      if (!err.response) {
        await queueSos(payload);
        await onQueueChanged?.();
        setFeedback({
          type: 'queued',
          text: 'Queued Offline — Will Auto-Sync once the Beacon30 server is reachable.',
          notifiedCount: contactCount,
          whatsappUrl,
        });
        setNotes('');
      } else {
        setFeedback({
          type: 'error',
          text: err.response?.data?.error || 'Could not send SOS request. Please try again.',
        });
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="mx-auto max-w-5xl px-4 py-6 sm:px-6 lg:py-8">
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left: 5-Second Panic Mode */}
        <section className="space-y-5 lg:col-span-7">
          <div className="rounded-3xl border border-slate-800 bg-slate-900/90 p-5 shadow-xl sm:p-6">
            <div className="mb-4 flex items-center justify-between gap-2">
              <div>
                <h2 className="text-xl font-black tracking-tight text-white">
                  5-Second Panic Mode
                </h2>
                <p className="text-xs text-slate-400 sm:text-sm">
                  Tap emergency type, confirm people count, and press SOS.
                </p>
              </div>
              <span className="rounded-full bg-red-500/15 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-red-400">
                Urgent
              </span>
            </div>

            {/* Category Cards */}
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
              {CATEGORIES.map(({ id, label, sub, Icon, activeClass }) => {
                const selected = category === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setCategory(id)}
                    className={`flex cursor-pointer flex-col items-start rounded-2xl border p-3.5 text-left transition active:scale-[0.98] ${
                      selected
                        ? activeClass
                        : 'border-slate-700/80 bg-slate-950/70 text-slate-200 hover:border-slate-500 hover:bg-slate-800/80'
                    }`}
                  >
                    <Icon className="h-6 w-6" />
                    <span className="mt-2 text-sm font-extrabold">{label}</span>
                    <span
                      className={`text-[11px] ${
                        selected ? 'text-white/85' : 'text-slate-400'
                      }`}
                    >
                      {sub}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* People count stepper & medical toggle */}
            <div className="mt-5 grid gap-3 sm:grid-cols-2">
              <div className="rounded-2xl border border-slate-800 bg-slate-950/70 p-3.5">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
                  People Needing Help
                </span>
                <div className="mt-2 flex items-center justify-between gap-3">
                  <button
                    type="button"
                    aria-label="Decrease people count"
                    onClick={() => setPeopleCount((c) => Math.max(1, c - 1))}
                    className="flex h-11 w-11 cursor-pointer items-center justify-center rounded-xl border border-slate-700 bg-slate-900 text-white transition hover:bg-slate-800"
                  >
                    <Minus className="h-5 w-5" />
                  </button>
                  <span className="text-2xl font-black text-white">
                    {peopleCount}
                  </span>
                  <button
                    type="button"
                    aria-label="Increase people count"
                    onClick={() => setPeopleCount((c) => Math.min(50, c + 1))}
                    className="flex h-11 w-11 cursor-pointer items-center justify-center rounded-xl border border-slate-700 bg-slate-900 text-white transition hover:bg-slate-800"
                  >
                    <Plus className="h-5 w-5" />
                  </button>
                </div>
              </div>

              <button
                type="button"
                aria-pressed={hasMedicalNeed}
                onClick={() => setHasMedicalNeed((v) => !v)}
                className={`flex cursor-pointer flex-col justify-between rounded-2xl border p-3.5 text-left transition ${
                  hasMedicalNeed
                    ? 'border-rose-500 bg-rose-500/20 text-rose-100'
                    : 'border-slate-800 bg-slate-950/70 text-slate-300 hover:border-slate-600'
                }`}
              >
                <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
                  Medical Need
                </span>
                <div className="mt-2 flex items-center justify-between">
                  <span className="inline-flex items-center gap-2 text-sm font-extrabold">
                    <HeartPulse
                      className={`h-5 w-5 ${
                        hasMedicalNeed ? 'text-rose-400' : 'text-slate-500'
                      }`}
                    />
                    {hasMedicalNeed ? 'Yes — Urgent' : 'No'}
                  </span>
                  <span
                    className={`h-6 w-11 rounded-full p-0.5 transition ${
                      hasMedicalNeed ? 'bg-rose-500' : 'bg-slate-700'
                    }`}
                  >
                    <span
                      className={`block h-5 w-5 rounded-full bg-white transition-transform ${
                        hasMedicalNeed ? 'translate-x-5' : 'translate-x-0'
                      }`}
                    />
                  </span>
                </div>
              </button>
            </div>

            {/* Optional Notes */}
            <div className="mt-4">
              <label
                htmlFor="sos-notes"
                className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-400"
              >
                Short Notes (optional)
              </label>
              <input
                id="sos-notes"
                type="text"
                maxLength={180}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="e.g., 2nd floor, elderly person needs insulin, road blocked"
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:border-red-500 focus:outline-none"
              />
            </div>

            {/* Auto-GPS bar */}
            <div className="mt-4 rounded-2xl border border-slate-800 bg-slate-950/80 p-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs">
                  <MapPin
                    className={`h-4 w-4 shrink-0 ${
                      location ? 'text-emerald-400' : 'text-amber-400'
                    }`}
                  />
                  {location ? (
                    <span className="font-semibold text-slate-200">
                      {location.label}{' '}
                      <span className="font-normal text-slate-400">
                        ({location.lat.toFixed(4)}, {location.lng.toFixed(4)})
                      </span>
                    </span>
                  ) : (
                    <span className="font-medium text-amber-300">
                      {gpsStatus === 'locating'
                        ? 'Acquiring GPS location…'
                        : gpsMessage || 'Waiting for location'}
                    </span>
                  )}
                </div>

                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={requestGps}
                    className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1 text-[11px] font-bold text-slate-200 hover:bg-slate-800"
                  >
                    <Navigation className="h-3 w-3" />
                    Retry GPS
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setLocation(DEMO_LOCATION);
                      setGpsStatus('ready');
                      setGpsMessage('');
                    }}
                    className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-sky-500/40 bg-sky-500/15 px-2.5 py-1 text-[11px] font-bold text-sky-300 hover:bg-sky-500/25"
                  >
                    Use Demo Location (Saravanampatti)
                  </button>
                </div>
              </div>
            </div>

            {/* Giant SOS Button */}
            <button
              type="button"
              disabled={submitting}
              onClick={handleSendSos}
              className="sos-pulse mt-6 flex w-full cursor-pointer items-center justify-center gap-3 rounded-2xl bg-red-600 px-6 py-5 text-xl font-black tracking-wide text-white shadow-xl shadow-red-900/50 transition hover:bg-red-500 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60"
            >
              <AlertTriangle className="h-7 w-7" />
              <span>
                {submitting
                  ? 'TRANSMITTING SOS…'
                  : isOnline
                  ? 'SEND SOS NOW'
                  : 'QUEUE SOS OFFLINE'}
              </span>
            </button>

            {/* Feedback Banner */}
            {feedback && (
              <div
                role="status"
                className={`mt-4 rounded-2xl border p-3.5 text-sm font-semibold ${
                  feedback.type === 'sent'
                    ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-200'
                    : feedback.type === 'queued'
                    ? 'border-amber-500/40 bg-amber-500/15 text-amber-200'
                    : 'border-rose-500/40 bg-rose-500/15 text-rose-200'
                }`}
              >
                <div className="flex items-start gap-2.5">
                  {feedback.type === 'sent' ? (
                    <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-400" />
                  ) : feedback.type === 'queued' ? (
                    <CloudOff className="mt-0.5 h-5 w-5 shrink-0 text-amber-400" />
                  ) : (
                    <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-rose-400" />
                  )}
                  <span>{feedback.text}</span>
                </div>

                {(feedback.type === 'sent' || feedback.type === 'queued') && (
                  <div className="mt-3 flex flex-wrap items-center gap-2 pl-7">
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-sky-500/40 bg-sky-500/15 px-2.5 py-1 text-xs font-bold text-sky-200">
                      <BellRing className="h-3.5 w-3.5 text-sky-300" />
                      {feedback.notifiedCount > 0
                        ? feedback.type === 'sent'
                          ? `${feedback.notifiedCount} trusted ${
                              feedback.notifiedCount === 1 ? 'contact' : 'contacts'
                            } notified`
                          : `${feedback.notifiedCount} trusted ${
                              feedback.notifiedCount === 1 ? 'contact' : 'contacts'
                            } queued to notify`
                        : '0 trusted contacts saved'}
                    </span>

                    {feedback.whatsappUrl && (
                      <a
                        href={feedback.whatsappUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 rounded-full bg-emerald-600 px-3 py-1 text-xs font-bold text-white transition hover:bg-emerald-500"
                      >
                        <MessageCircle className="h-3.5 w-3.5" />
                        Share via WhatsApp
                      </a>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>

          <TrustedContactsCard
            contacts={trustedContacts}
            onChange={handleTrustedContactsChange}
          />
        </section>

        {/* Right: Nearest Open Shelters */}
        <section className="lg:col-span-5">
          <div className="mb-3 flex items-center justify-between gap-2">
            <div>
              <h2 className="text-lg font-black text-white">
                Nearest Shelters
              </h2>
              <p className="text-xs text-slate-400">
                {usingCache
                  ? 'Showing cached shelters (offline copy)'
                  : 'Sorted by distance from your location'}
              </p>
            </div>
            <button
              type="button"
              onClick={loadShelters}
              disabled={loadingShelters}
              className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-xs font-bold text-slate-200 hover:bg-slate-800 disabled:opacity-50"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${loadingShelters ? 'animate-spin' : ''}`}
              />
              Refresh
            </button>
          </div>

          <div className="space-y-3">
            {sortedShelters.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-700 bg-slate-900/50 p-6 text-center text-sm text-slate-400">
                {loadingShelters
                  ? 'Loading shelters…'
                  : 'No shelters loaded yet. Check backend connection or refresh.'}
              </div>
            ) : (
              sortedShelters.map(({ shelter, distanceKm }) => (
                <ShelterCard
                  key={shelter._id}
                  shelter={shelter}
                  distanceKm={distanceKm}
                />
              ))
            )}
          </div>
        </section>
      </div>
    </main>
  );
}
