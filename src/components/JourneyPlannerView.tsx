import { useMemo, useState } from 'react';
import {
  ArrowLeftRight,
  ArrowRight,
  Clock,
  LocateFixed,
  Repeat,
  Ticket,
} from 'lucide-react';
import {
  DayType,
  LineId,
  STATION_MAP,
  STATIONS,
} from '../data/tramNetwork';
import {
  CustomScheduleOverrides,
  calculateFares,
  findBestRoute,
  findNearestStations,
  formatEur,
} from '../utils/transitFeatures';
import {
  SeasonMode,
  formatShortEta,
  getUpcomingDepartures,
} from '../utils/schedule';
import { LineBadge } from './LineBadge';
import { SchematicMap } from './SchematicMap';

interface JourneyPlannerViewProps {
  initialFromId: string;
  now: Date;
  dayTypeOverride: DayType | null;
  season: SeasonMode;
  customOverrides?: CustomScheduleOverrides;
  onOpenStop: (stopId: string, lineId: LineId, direction?: 0 | 1) => void;
}

const QUICK_TRIPS: Array<{ from: string; to: string; label: string }> = [
  { from: 'costablanca', to: 'universitat', label: 'Costablanca → UA' },
  { from: 'costablanca', to: 'luceros', label: 'Costablanca → Luceros' },
  { from: 'luceros', to: 'benidorm', label: 'Luceros → Benidorm' },
  { from: 'el-campello', to: 'plaza-de-la-coruna', label: 'El Campello → Pl. Coruña' },
];

export function JourneyPlannerView({
  initialFromId,
  now,
  dayTypeOverride,
  season,
  customOverrides,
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

  const route = useMemo(() => findBestRoute(fromId, toId), [fromId, toId]);

  const fares = useMemo(
    () => calculateFares(route ? route.zoneCount : 1),
    [route]
  );

  const firstLegNext = useMemo(() => {
    if (!route || route.legs.length === 0) return null;
    const leg = route.legs[0];
    return getUpcomingDepartures(
      leg.lineId,
      leg.fromStopId,
      leg.direction,
      now,
      2,
      dayTypeOverride ?? undefined,
      season,
      customOverrides
    )[0] ?? null;
  }, [route, now, dayTypeOverride, season, customOverrides]);

  const highlightedStops = useMemo(() => {
    if (!route) return [];
    return route.legs.flatMap((l) => l.stopIds);
  }, [route]);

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
          Calcula la mejor ruta con transbordos, tiempo estimado y precio orientativo por zonas.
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
          ) : route ? (
            <section
              aria-label="Ruta recomendada"
              className="bg-white dark:bg-[#111827] rounded-2xl border border-slate-200/80 dark:border-slate-800 overflow-hidden"
            >
              <div className="p-5 border-b border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-4">
                <div>
                  <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                    Ruta recomendada · {route.transfers === 0 ? 'Directa' : `${route.transfers} ${route.transfers === 1 ? 'transbordo' : 'transbordos'}`}
                  </p>
                  <div className="flex items-baseline gap-2.5 mt-1">
                    <span className="font-mono text-3xl font-bold text-slate-950 dark:text-white tabular-nums">
                      ~{route.totalMinutes} min
                    </span>
                    <span className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
                      {route.totalStops} paradas · Zona {route.zonesCrossed.join(' + ')}
                    </span>
                  </div>
                </div>

                {firstLegNext && (
                  <button
                    type="button"
                    onClick={() =>
                      onOpenStop(
                        route.legs[0].fromStopId,
                        route.legs[0].lineId,
                        route.legs[0].direction
                      )
                    }
                    className="min-h-[44px] px-4 rounded-xl bg-slate-900 text-white hover:bg-slate-800 dark:bg-slate-100 dark:text-slate-900 dark:hover:bg-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                  >
                    <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                    Próximo {formatShortEta(firstLegNext.secondsRemaining)} ({firstLegNext.departureTime})
                  </button>
                )}
              </div>

              <div className="p-5 space-y-4">
                {route.legs.map((leg, idx) => (
                  <div key={`${leg.lineId}-${leg.fromStopId}-${idx}`} className="space-y-3">
                    {idx > 0 && (
                      <div className="flex items-center gap-2 text-xs font-semibold text-slate-500 dark:text-slate-400 py-1 px-3 rounded-lg bg-slate-50 dark:bg-slate-800/50 w-fit">
                        <Repeat className="h-3.5 w-3.5" aria-hidden="true" />
                        Transbordo en {STATION_MAP[leg.fromStopId]?.name} (~6 min espera orientativa)
                      </div>
                    )}

                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-start gap-3 min-w-0">
                        <LineBadge lineId={leg.lineId} size="md" className="mt-0.5" />
                        <div className="min-w-0">
                          <p className="text-sm font-bold text-slate-900 dark:text-white flex items-center flex-wrap gap-1.5">
                            <span>{STATION_MAP[leg.fromStopId]?.name}</span>
                            <ArrowRight className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                            <span>{STATION_MAP[leg.toStopId]?.name}</span>
                          </p>
                          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                            Sentido {leg.destination} · {leg.stopsCount}{' '}
                            {leg.stopsCount === 1 ? 'parada' : 'paradas'}
                          </p>
                        </div>
                      </div>
                      <span className="font-mono text-sm font-semibold text-slate-700 dark:text-slate-300 tabular-nums shrink-0">
                        {leg.durationMinutes} min
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          ) : null}
        </div>

        {/* Fare calculator column */}
        <aside className="lg:col-span-5">
          <section
            aria-label="Tarifas orientativas"
            className="bg-white dark:bg-[#111827] rounded-2xl border border-slate-200/80 dark:border-slate-800 overflow-hidden"
          >
            <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Ticket className="h-4.5 w-4.5 text-slate-700 dark:text-slate-300" aria-hidden="true" />
                <h2 className="text-base font-bold text-slate-900 dark:text-white">
                  Tarifas orientativas
                </h2>
              </div>
              <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                {route ? `${route.zoneCount} ${route.zoneCount === 1 ? 'zona' : 'zonas'}` : '1 zona'}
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
                      {formatEur(fare.priceEur)}
                    </p>
                    {fare.priceEur !== fare.pricePerTripEur && (
                      <p className="font-mono text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                        {formatEur(fare.pricePerTripEur)}/viaje
                      </p>
                    )}
                  </div>
                </li>
              ))}
            </ul>

            <p className="px-5 py-3 border-t border-slate-100 dark:border-slate-800 text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
              Precios aproximados sujetos a descuentos vigentes (Abono Jove, bonificaciones temporales y tarifas oficiales FGV).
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
