import { useEffect } from 'react';
import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet';
import L from 'leaflet';

const DEFAULT_CENTER = [11.0778, 76.9936]; // Saravanampatti, Coimbatore

function getSosColor(score) {
  if (score >= 70) return '#ef4444'; // Red - Critical
  if (score >= 40) return '#f59e0b'; // Amber - Moderate
  return '#3b82f6'; // Blue - Standard
}

function createSosIcon(score, isClaimed) {
  const color = getSosColor(score);
  const pulse = score >= 70 && !isClaimed;
  return L.divIcon({
    className: 'beacon-pin',
    html: `
      <div style="position:relative;width:30px;height:30px;display:flex;align-items:center;justify-content:center;">
        ${pulse ? `<div class="pin-pulse-ring" style="background:${color};"></div>` : ''}
        <div style="position:relative;width:26px;height:26px;border-radius:9999px;background:${color};border:3px solid #ffffff;box-shadow:0 3px 10px rgba(0,0,0,0.45);display:flex;align-items:center;justify-content:center;color:#ffffff;font-size:10px;font-weight:800;">
          ${Math.round(score)}
        </div>
      </div>
    `,
    iconSize: [30, 30],
    iconAnchor: [15, 15],
    popupAnchor: [0, -14],
  });
}

function createShelterIcon(status) {
  const bg =
    status === 'OPEN' ? '#10b981' : status === 'FULL' ? '#f59e0b' : '#64748b';
  return L.divIcon({
    className: 'beacon-pin',
    html: `
      <div style="width:26px;height:26px;border-radius:8px;background:${bg};border:2.5px solid #ffffff;box-shadow:0 3px 10px rgba(0,0,0,0.4);display:flex;align-items:center;justify-content:center;color:#ffffff;font-size:12px;font-weight:900;">
        H
      </div>
    `,
    iconSize: [26, 26],
    iconAnchor: [13, 13],
    popupAnchor: [0, -13],
  });
}

function MapFlyController({ target }) {
  const map = useMap();
  useEffect(() => {
    if (target && Array.isArray(target) && target.length === 2) {
      map.flyTo(target, 15, { duration: 0.7 });
    }
  }, [map, target]);
  return null;
}

export default function RescueMap({ sosList, shelters, focusCoords }) {
  return (
    <div className="relative h-full w-full overflow-hidden rounded-2xl border border-slate-800 bg-slate-900">
      <MapContainer
        center={DEFAULT_CENTER}
        zoom={13}
        scrollWheelZoom
        className="h-full w-full"
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />

        <MapFlyController target={focusCoords} />

        {/* SOS markers */}
        {sosList.map((sos) => {
          const coords = sos.location?.coordinates;
          if (!Array.isArray(coords) || coords.length !== 2) return null;
          const [lng, lat] = coords;

          return (
            <Marker
              key={sos._id}
              position={[lat, lng]}
              icon={createSosIcon(sos.triageScore || 0, sos.status === 'CLAIMED')}
            >
              <Popup>
                <div className="min-w-[180px] text-slate-900">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-extrabold text-sm">{sos.category}</span>
                    <span className="rounded bg-slate-900 px-1.5 py-0.5 text-[11px] font-bold text-white">
                      Score {sos.triageScore}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-slate-600">
                    {sos.peopleCount} {sos.peopleCount === 1 ? 'person' : 'people'}
                    {sos.hasMedicalNeed ? ' · Medical Need' : ''}
                  </p>
                  {sos.notes && (
                    <p className="mt-1 text-xs text-slate-700 italic">"{sos.notes}"</p>
                  )}
                  <p className="mt-1.5 text-[11px] font-semibold text-slate-500">
                    Status: {sos.status}
                    {sos.claimedBy ? ` (${sos.claimedBy})` : ''}
                  </p>
                </div>
              </Popup>
            </Marker>
          );
        })}

        {/* Shelter markers */}
        {shelters.map((shelter) => {
          const coords = shelter.location?.coordinates;
          if (!Array.isArray(coords) || coords.length !== 2) return null;
          const [lng, lat] = coords;

          return (
            <Marker
              key={shelter._id}
              position={[lat, lng]}
              icon={createShelterIcon(shelter.status)}
            >
              <Popup>
                <div className="min-w-[190px] text-slate-900">
                  <p className="font-extrabold text-sm">{shelter.name}</p>
                  <p className="text-xs text-slate-600">{shelter.address}</p>
                  <p className="mt-1 text-xs font-semibold">
                    Status: {shelter.status} · {shelter.currentOccupancy}/
                    {shelter.totalCapacity}
                  </p>
                  <p className="mt-0.5 text-[11px] text-slate-600">
                    Supplies:{' '}
                    {[
                      shelter.supplies?.water && 'Water',
                      shelter.supplies?.food && 'Food',
                      shelter.supplies?.medical && 'Medical',
                    ]
                      .filter(Boolean)
                      .join(', ') || 'None'}
                  </p>
                </div>
              </Popup>
            </Marker>
          );
        })}
      </MapContainer>

      {/* Legend overlay */}
      <div className="pointer-events-none absolute bottom-3 left-3 z-[400] flex flex-wrap gap-2 rounded-xl border border-slate-700/80 bg-slate-950/90 px-3 py-1.5 text-[11px] font-semibold text-slate-200 shadow-lg backdrop-blur">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-red-500" /> Critical (≥70)
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-amber-500" /> Moderate (40–69)
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-blue-500" /> Standard (&lt;40)
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded bg-emerald-500" /> Shelter
        </span>
      </div>
    </div>
  );
}
