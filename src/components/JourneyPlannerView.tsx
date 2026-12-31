import { useMemo, useState } from 'react';
import {
  ArrowLeftRight,
  LocateFixed,
  Repeat,
  Ticket,
} from 'lucide-react';
import {
  LineId,
  Direction,
  TIMETABLE,
  STATION_MAP,
  STATIONS,
} from '../data/tramNetwork';
import {
  FARES_SOURCE,
  findNearestStations,
  formatEur,
  getFares,
  getJourneyZones,
  planJourneys,
} from '../utils/transitFeatures';
import {
  formatDateLong,
  formatDuration,
  formatMinutesToHHMM,
  getLocalNow,
  hasTimetable,
  isoToKey,
  keyToIso,
} from '../utils/schedule';
import { LineBadge } from './LineBadge';
import { SchematicMap } from './SchematicMap';

interface JourneyPlannerViewProps {
  initialFromId: string;
  now: Date;
  onOpenStop: (stopId: string, lineId: LineId | 'ALL', direction?: Direction) => void;
}

const QUICK_TRIPS: Array<{ from: string; to: string; label: string }> = [
  { from: 'costablanca', to: 'universitat', label: 'Costa Blanca → UA' },
  { from: 'costablanca', to: 'luceros', label: 'Costa Blanca → Luceros' },
  { from: 'luceros', to: 'benidorm', label: 'Luceros → Benidorm' },
  { from: 'el-campello', to: 'plaza-de-la-coruna', label: 'El Campello → Pl. Coruña' },
];

export function JourneyPlannerView({
  initialFromId,
  now,
  onOpenStop,
}: JourneyPlannerViewProps) {
  const [fromId, setFromId] = useState(initialFromId);
  const [toId, setToId] = useState(
    initialFromId === 'universitat' ? 'costablanca' : 'universitat'
  );
  const [gpsLoading, setGpsLoading] = useState(false);
  const [gpsError, setGpsError] = useState<string | null>(null);

  const sortedStations = useMemo(
    () => [...STATIONS].sort((a, b) => a.name.localeCompare(b.name, 'es')),
    []
  );

  const local = getLocalNow(now);
  const nowMinutes = Math.floor(local.seconds / 60);
  /** null = salir ahora */
  const [when, setWhen] = useState<{ dateKey: string; minutes: number } | null>(null);
  const dateKey = when?.dateKey ?? local.dateKey;
  const fromMinutes = when?.minutes ?? nowMinutes;

  const journeys = useMemo(
    () => planJourneys(fromId, toId, dateKey, fromMinutes),
    [fromId, toId, dateKey, fromMinutes]
  );
  const zones = useMemo(() => getJourneyZones(fromId, toId), [fromId, toId]);
  const fares = useMemo(() => getFares(zones.fare, dateKey), [zones, dateKey]);
  const highlightedStops = useMemo(
    () => journeys[0]?.legs.flatMap((l) => l.stopIds) ?? [],
    [journeys]
  );

  const handleUseGPS = () => {
    if (!navigator.geolocation) {
      setGpsError('Tu navegador no admite geolocalización.');
      return;
    }
    setGpsLoading(true);
    setGpsError(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const nearest = findNearestStations(pos.coords.latitude, pos.coords.longitude, 1);
        if (nearest[0]) {
          setFromId(nearest[0].station.id);
        }
        setGpsLoading(false);
      },
      () => {
        setGpsError('No pudimos acceder a tu ubicación. Elige la parada manualmente.');
        setGpsLoading(false);
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
          Planificar viaje y tarifas
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
          Próximos trenes entre dos paradas, con transbordos, hora de llegada y precio según zonas.
        </p>
      </div>

      {/* Quick trip buttons */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {QUICK_TRIPS.map((trip) => {
          const active = fromId === trip.from && toId === trip.to;
          return (
            <button
              key={trip.label}
              type="button"
              onClick={() => {
                setFromId(trip.from);
                setToId(trip.to);
              }}
              className={`min-h-[38px] px-3 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                active
                  ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900'
                  : 'bg-white dark:bg-[#111827] border border-slate-200/80 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:border-slate-300 dark:hover:border-slate-700'
              }`}
            >
              {trip.label}
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Route selector & result */}
        <div className="lg:col-span-7 space-y-5">
          <section className="bg-white dark:bg-[#111827] rounded-2xl border border-slate-200/80 dark:border-slate-800 p-4 md:p-5 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-[1fr_auto_1fr] gap-3 items-end">
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <label
                    htmlFor="planner-from"
                    className="text-xs font-semibold text-slate-600 dark:text-slate-400"
                  >
                    Origen
                  </label>
                  <button
                    type="button"
                    onClick={handleUseGPS}
                    disabled={gpsLoading}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white cursor-pointer disabled:opacity-50"
                  >
                    <LocateFixed className="h-3.5 w-3.5" aria-hidden="true" />
                    {gpsLoading ? 'Localizando...' : 'Usar GPS'}
                  </button>
                </div>
                <select
                  id="planner-from"
                  value={fromId}
                  onChange={(e) => setFromId(e.target.value)}
                  className="w-full h-12 px-3 rounded-xl bg-slate-100 dark:bg-slate-800 text-sm font-medium text-slate-900 dark:text-slate-100 border border-transparent focus:border-slate-900 dark:focus:border-slate-400 focus:bg-white dark:focus:bg-slate-900 focus:outline-none"
                >
                  {sortedStations.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name} ({s.lines.join('/')})
                    </option>
                  ))}
                </select>
              </div>

              <button
                type="button"
                onClick={() => {
                  setFromId(toId);
                  setToId(fromId);
                }}
                aria-label="Intercambiar origen y destino"
                className="min-h-[48px] min-w-[48px] mx-auto flex items-center justify-center rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 transition-colors cursor-pointer"
              >
                <ArrowLeftRight className="h-4.5 w-4.5" />
              </button>

              <div className="space-y-1.5">
                <label
                  htmlFor="planner-to"
                  className="block text-xs font-semibold text-slate-600 dark:text-slate-400"
                >
                  Destino
                </label>
                <select
                  id="planner-to"
                  value={toId}
                  onChange={(e) => setToId(e.target.value)}
                  className="w-full h-12 px-3 rounded-xl bg-slate-100 dark:bg-slate-800 text-sm font-medium text-slate-900 dark:text-slate-100 border border-transparent focus:border-slate-900 dark:focus:border-slate-400 focus:bg-white dark:focus:bg-slate-900 focus:outline-none"
                >
                  {sortedStations.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name} ({s.lines.join('/')})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setWhen(null)}
                aria-pressed={when === null}
                className={`min-h-[44px] px-3.5 rounded-xl text-xs font-semibold cursor-pointer transition-colors ${
                  when === null
                    ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300'
                }`}
              >
                Salir ahora
              </button>
              <input
                type="date"
                aria-label="Día del viaje"
                value={keyToIso(dateKey)}
                min={keyToIso(local.dateKey)}
                max={keyToIso(TIMETABLE.validTo)}
                onChange={(e) =>
                  e.target.value && setWhen({ dateKey: isoToKey(e.target.value), minutes: fromMinutes })
                }
                className="h-11 px-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 dark:[color-scheme:dark] text-xs font-semibold text-slate-800 dark:text-slate-100"
              />
              <input
                type="time"
                aria-label="Salir a partir de las"
                value={formatMinutesToHHMM(fromMinutes)}
                onChange={(e) => {
                  const [h, m] = e.target.value.split(':').map(Number);
                  if (Number.isFinite(h) && Number.isFinite(m)) setWhen({ dateKey, minutes: h * 60 + m });
                }}
                className="h-11 px-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 dark:[color-scheme:dark] text-xs font-semibold text-slate-800 dark:text-slate-100"
              />
            </div>

            {gpsError && (
              <p className="text-xs text-amber-700 dark:text-amber-300" role="alert">
                {gpsError}
              </p>
            )}
          </section>

          {/* Route result */}
          {fromId === toId ? (
            <div className="bg-white dark:bg-[#111827] rounded-2xl border border-slate-200/80 dark:border-slate-800 p-8 text-center">
              <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                Elige un origen y un destino distintos
              </p>
            </div>
          ) : journeys.length > 0 ? (
            <section aria-label="Próximos viajes" className="space-y-3">
              <h2 className="text-sm font-bold text-slate-700 dark:text-slate-300">
                Próximos viajes · {formatDateLong(dateKey)}
              </h2>
              {journeys.map((journey) => (
                <article
                  key={`${journey.departure}-${journey.arrival}-${journey.transfers}`}
                  className="bg-white dark:bg-[#111827] rounded-2xl border border-slate-200/80 dark:border-slate-800 overflow-hidden"
                >
                  <div className="p-4 md:p-5 border-b border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
                    <p className="font-mono text-2xl font-bold text-slate-950 dark:text-white tabular-nums">
                      {formatMinutesToHHMM(journey.departure)} – {formatMinutesToHHMM(journey.arrival)}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {journey.departure >= 1440 ? 'Mañana · ' : ''}
                      {formatDuration(journey.arrival - journey.departure)} ·{' '}
                      {journey.transfers === 0
                        ? 'Directo'
                        : `${journey.transfers} ${journey.transfers === 1 ? 'transbordo' : 'transbordos'}`}
                    </p>
                  </div>
                  <div className="p-4 md:p-5 space-y-3">
                    {journey.legs.map((leg, idx) => {
                      const from = leg.stopIds[0];
                      const to = leg.stopIds[leg.stopIds.length - 1];
                      return (
                        <div key={`${leg.lineId}-${leg.departure}`} className="space-y-3">
                          {idx > 0 && (
                            <p className="flex items-center gap-2 text-xs font-semibold text-slate-500 dark:text-slate-400 py-1 px-3 rounded-lg bg-slate-50 dark:bg-slate-800/50 w-fit">
                              <Repeat className="h-3.5 w-3.5" aria-hidden="true" />
                              Transbordo en {STATION_MAP[from].name} ·{' '}
                              {leg.departure - journey.legs[idx - 1].arrival} min
                            </p>
                          )}
                          <button
                            type="button"
                            onClick={() => onOpenStop(from, leg.lineId, leg.direction)}
                            className="w-full min-h-[44px] flex items-start gap-3 text-left cursor-pointer rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800/40"
                          >
                            <LineBadge lineId={leg.lineId} size="md" className="mt-0.5" />
                            <span className="min-w-0">
                              {[
                                [leg.departure, from],
                                [leg.arrival, to],
                              ].map(([time, stop]) => (
                                <span
                                  key={stop}
                                  className="block text-sm font-bold text-slate-900 dark:text-white"
                                >
                                  <span className="font-mono tabular-nums mr-2">
                                    {formatMinutesToHHMM(time as number)}
                                  </span>
                                  {STATION_MAP[stop].name}
                                </span>
                              ))}
                              <span className="block text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                                Dirección {leg.destination} · {leg.stopIds.length - 1}{' '}
                                {leg.stopIds.length === 2 ? 'parada' : 'paradas'}
                              </span>
                            </span>
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </article>
              ))}
            </section>
          ) : (
            <div className="bg-white dark:bg-[#111827] rounded-2xl border border-slate-200/80 dark:border-slate-800 p-8 text-center text-sm text-slate-600 dark:text-slate-400">
              {hasTimetable(dateKey)
                ? 'No hay viajes a partir de esa hora.'
                : 'No hay horario publicado para esta fecha.'}
            </div>
          )}
        </div>

        {/* Fare calculator column */}
        <aside className="lg:col-span-5">
          <section
            aria-label="Tarifas"
            className="bg-white dark:bg-[#111827] rounded-2xl border border-slate-200/80 dark:border-slate-800 overflow-hidden"
          >
            <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Ticket className="h-4.5 w-4.5 text-slate-700 dark:text-slate-300" aria-hidden="true" />
                <h2 className="text-base font-bold text-slate-900 dark:text-white">
                  Tarifas
                </h2>
              </div>
              <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                Zona {zones.label}
              </span>
            </div>

            <ul className="divide-y divide-slate-100 dark:divide-slate-800/80">
              {fares.map((fare) => (
                <li
                  key={fare.id}
                  className="px-5 py-3.5 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                      {fare.name}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      {fare.detail}
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="font-mono text-base font-bold text-slate-900 dark:text-white tabular-nums">
                      {formatEur(fare.reducedEur ?? fare.priceEur)}
                    </p>
                    {fare.reducedEur !== undefined && (
                      <p className="font-mono text-[11px] text-slate-500 dark:text-slate-400 tabular-nums line-through">
                        {formatEur(fare.priceEur)}
                      </p>
                    )}
                  </div>
                </li>
              ))}
            </ul>

            <p className="px-5 py-3 border-t border-slate-100 dark:border-slate-800 text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
              Tarifas oficiales desde el 1 de octubre de 2026, sin el coste de la tarjeta. Los bonos llevan una
              reducción temporal del 1 de enero al 30 de junio de 2027.{' '}
              <a href={FARES_SOURCE} target="_blank" rel="noopener noreferrer" className="font-semibold underline">
                Ver todas en la web de FGV
              </a>
            </p>
          </section>
        </aside>
      </div>

      {/* Interactive schematic map below */}
      <SchematicMap
        selectedStopId={fromId}
        highlightedStopIds={highlightedStops}
        onSelectStop={(stopId, lineId) => onOpenStop(stopId, lineId)}
      />
    </div>
  );
}
