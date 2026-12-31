import { useMemo, useState } from 'react';
import {
  ArrowLeftRight,
  Bell,
  BellRing,
  Check,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  Footprints,
  LocateFixed,
  Search,
  Share2,
  Star,
} from 'lucide-react';
import {
  Direction,
  LineId,
  STATION_MAP,
  TIMETABLE,
  TRAM_LINES,
} from '../data/tramNetwork';
import {
  addDays,
  computeProgress,
  formatCountdown,
  formatDateLong,
  formatDateShort,
  formatMinutesToHHMM,
  formatShortEta,
  getBoardingStatus,
  getDayDepartures,
  getDirectionLabel,
  getLocalNow,
  getRouteStops,
  getUpcomingDepartures,
  hasTimetable,
  isoToKey,
  keyToIso,
} from '../utils/schedule';
import { getLeaveInSeconds, getReachability } from '../utils/transitFeatures';
import { LineBadge } from './LineBadge';

export interface ActiveAlarm {
  departureId: string;
  lineId: LineId;
  stopName: string;
  destination: string;
  departureTime: string;
  triggerAtMs: number;
  walkMinutes: number;
}

interface DeparturesViewProps {
  stopId: string;
  lineSelection: LineId | 'ALL';
  direction: Direction;
  /** Fecha AAAAMMDD; null = hoy en vivo */
  selectedDate: string | null;
  walkMinutes: number;
  now: Date;
  isFavorite: boolean;
  activeAlarm: ActiveAlarm | null;
  gpsStatus: string | null;
  onLocateNearest: () => void;
  onOpenStationPicker: () => void;
  onSelectLine: (line: LineId | 'ALL') => void;
  onSelectStop: (stopId: string, lineId: LineId) => void;
  onSwapDirection: () => void;
  onChangeDate: (dateKey: string | null) => void;
  onToggleFavorite: () => void;
  onToggleAlarm: (alarm: ActiveAlarm | null) => void;
  onShareLink: () => Promise<boolean>;
  onOpenSettings: () => void;
}

export function DeparturesView({
  stopId,
  lineSelection,
  direction,
  selectedDate,
  walkMinutes,
  now,
  isFavorite,
  activeAlarm,
  gpsStatus,
  onLocateNearest,
  onOpenStationPicker,
  onSelectLine,
  onSelectStop,
  onSwapDirection,
  onChangeDate,
  onToggleFavorite,
  onToggleAlarm,
  onShareLink,
  onOpenSettings,
}: DeparturesViewProps) {
  const [showFullDay, setShowFullDay] = useState(false);
  const [copied, setCopied] = useState(false);

  const station = STATION_MAP[stopId];
  const effectiveLineId: LineId | null =
    lineSelection === 'ALL'
      ? null
      : station.lines.includes(lineSelection)
        ? lineSelection
        : station.lines[0];

  const today = getLocalNow(now).dateKey;
  const tomorrow = addDays(today, 1);
  const isLive = selectedDate === null || selectedDate === today;
  const viewDate = isLive ? today : selectedDate;
  const currentLine = effectiveLineId ? TRAM_LINES[effectiveLineId] : null;
  const lineColor = currentLine?.color ?? '#0F172A';

  const lineChoice = effectiveLineId ?? 'ALL';
  const upcoming = useMemo(
    () => (isLive ? getUpcomingDepartures(lineChoice, stopId, direction, now, 10) : []),
    [isLive, lineChoice, stopId, direction, now]
  );
  const dayDepartures = useMemo(
    () => getDayDepartures(lineChoice, stopId, direction, viewDate),
    [lineChoice, stopId, direction, viewDate]
  );

  const nextTram = upcoming[0] ?? null;
  const followingTrams = upcoming.slice(1, 8);
  const boarding = getBoardingStatus(lineChoice, stopId, direction);
  const cannotBoard = boarding !== 'ok';

  const firstReachable = useMemo(() => {
    if (walkMinutes <= 0) return nextTram;
    return (
      upcoming.find(
        (d) => getReachability(d.secondsRemaining, walkMinutes) !== 'missed'
      ) ?? nextTram
    );
  }, [upcoming, walkMinutes, nextTram]);

  const alarmForTarget =
    firstReachable && activeAlarm?.departureId === firstReachable.id;

  const leaveInSec =
    firstReachable && walkMinutes > 0
      ? getLeaveInSeconds(firstReachable.secondsRemaining, walkMinutes)
      : null;

  const directionTitle = useMemo(() => {
    if (effectiveLineId !== null) {
      return getDirectionLabel(effectiveLineId, direction);
    }
    return direction === 0 ? 'Norte / Playa' : 'Alicante centro';
  }, [effectiveLineId, direction]);

  const oppositeTitle = useMemo(() => {
    const opp: Direction = direction === 0 ? 1 : 0;
    if (effectiveLineId !== null) {
      return getDirectionLabel(effectiveLineId, opp);
    }
    return opp === 0 ? 'Norte / Playa' : 'Alicante centro';
  }, [effectiveLineId, direction]);

  const routeLineId = effectiveLineId ?? nextTram?.lineId ?? station.lines[0];
  const routeStops = getRouteStops(routeLineId, stopId, direction, nextTram?.trip);

  const fullDayByHour = useMemo(() => {
    const groups = new Map<number, typeof dayDepartures>();
    for (const dep of dayDepartures) {
      const hour = Math.floor(dep.minutes / 60);
      groups.set(hour, [...(groups.get(hour) ?? []), dep]);
    }
    return Array.from(groups.entries());
  }, [dayDepartures]);

  // Trenes que no llegan al final habitual de su línea.
  const isShortTrip = (dep: (typeof dayDepartures)[number]) => {
    const { stops } = TRAM_LINES[dep.lineId].patterns[direction];
    const end = stops.indexOf(dep.destinationId);
    return dep.destinationId !== 'benidorm-intermodal' && end !== stops.length - 1;
  };
  const shortDestinations = [
    ...new Set(
      dayDepartures
        .filter(isShortTrip)
        .map((d) => `${d.lineId} hasta ${STATION_MAP[d.destinationId].name}`)
    ),
  ];
  const showTable = showFullDay || !isLive;

  const progressRatio = nextTram && !nextTram.isTomorrow ? computeProgress(nextTram.secondsRemaining) : 0;

  const handleShareClick = async () => {
    const ok = await onShareLink();
    if (ok) {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    }
  };

  const handleAlarmClick = () => {
    if (!firstReachable) return;
    if (alarmForTarget) {
      onToggleAlarm(null);
      return;
    }
    const leadSec = Math.max(10, walkMinutes * 60 + 60);
    const waitMs = Math.max(3000, (firstReachable.secondsRemaining - leadSec) * 1000);
    onToggleAlarm({
      departureId: firstReachable.id,
      lineId: firstReachable.lineId,
      stopName: station.name,
      destination: firstReachable.destination,
      departureTime: firstReachable.departureTime,
      triggerAtMs: Date.now() + waitMs,
      walkMinutes,
    });
  };

  return (
    <div className="space-y-5 md:space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 md:gap-6 items-start">
        {/* Left primary column */}
        <div className="lg:col-span-7 space-y-5">
          {/* Station & Line Selector Card */}
          <section
            aria-label="Selector de estación y línea"
            className="bg-white dark:bg-[#111827] rounded-2xl border border-slate-200/80 dark:border-slate-800 p-4 md:p-5 space-y-4"
          >
            <div className="flex items-start justify-between gap-2">
              <button
                type="button"
                onClick={onOpenStationPicker}
                className="flex-1 min-w-0 text-left group cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-900 dark:focus-visible:ring-slate-300 rounded-xl -m-1.5 p-1.5 transition-colors hover:bg-slate-50 dark:hover:bg-slate-800/50"
                aria-label={`Cambiar estación. Estación actual: ${station.name}`}
              >
                <span className="flex items-center gap-1.5 text-xs font-medium text-slate-500 dark:text-slate-400">
                  <Search className="h-3.5 w-3.5" aria-hidden="true" />
                  Cambiar parada
                </span>
                <h1 className="mt-1 text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white truncate">
                  {station.name}
                </h1>
                <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
                  {station.municipality} · Zona {station.zone} · {formatDateLong(viewDate)}
                </p>
              </button>

              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={onLocateNearest}
                  aria-label="Detectar estación más cercana por GPS"
                  className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl border border-slate-200/80 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 text-slate-600 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white transition-colors cursor-pointer"
                >
                  <LocateFixed className="h-4.5 w-4.5" />
                </button>
                <button
                  type="button"
                  onClick={handleShareClick}
                  aria-label="Compartir enlace de esta parada"
                  className={`min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl border transition-colors cursor-pointer ${
                    copied
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-700 dark:bg-emerald-500/15 dark:border-emerald-500/30 dark:text-emerald-300'
                      : 'border-slate-200/80 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 text-slate-600 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white'
                  }`}
                >
                  {copied ? <Check className="h-4.5 w-4.5" /> : <Share2 className="h-4.5 w-4.5" />}
                </button>
                <button
                  type="button"
                  onClick={onToggleFavorite}
                  aria-pressed={isFavorite}
                  aria-label={isFavorite ? 'Quitar de favoritos' : 'Guardar en favoritos'}
                  className={`min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl border transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-900 dark:focus-visible:ring-slate-300 ${
                    isFavorite
                      ? 'bg-amber-50 border-amber-200 text-amber-600 dark:bg-amber-500/15 dark:border-amber-500/30 dark:text-amber-400'
                      : 'bg-slate-50 border-slate-200/80 text-slate-500 hover:text-slate-900 dark:bg-slate-800/60 dark:border-slate-700 dark:text-slate-400 dark:hover:text-slate-100'
                  }`}
                >
                  <Star className="h-5 w-5" fill={isFavorite ? 'currentColor' : 'none'} />
                </button>
              </div>
            </div>

            {gpsStatus && (
              <p className="text-xs text-slate-600 dark:text-slate-300" role="status">
                {gpsStatus}
              </p>
            )}

            {/* Interactive line buttons */}
            <div className="flex items-center gap-2 overflow-x-auto p-1 -m-1">
              {station.lines.map((lid) => {
                const isSelected = effectiveLineId === lid;
                const l = TRAM_LINES[lid];
                return (
                  <button
                    key={lid}
                    type="button"
                    onClick={() => onSelectLine(lid)}
                    aria-pressed={isSelected}
                    className={`min-h-[44px] px-3.5 rounded-xl text-sm font-bold flex items-center gap-2 whitespace-nowrap shrink-0 transition-all cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-900 dark:focus-visible:ring-slate-300 ${
                      isSelected
                        ? 'shadow-sm ring-2 ring-inset ring-black/15 dark:ring-white/25'
                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
                    }`}
                    style={
                      isSelected
                        ? { backgroundColor: l.color, color: l.textColor }
                        : undefined
                    }
                  >
                    <span>{lid}</span>
                    {station.lines.length === 1 && (
                      <span className="font-medium text-xs opacity-90">
                        {l.originName} — {l.destinationName}
                      </span>
                    )}
                  </button>
                );
              })}

              {station.lines.length > 1 && (
                <button
                  type="button"
                  onClick={() => onSelectLine('ALL')}
                  aria-pressed={effectiveLineId === null}
                  className={`min-h-[44px] px-3.5 rounded-xl text-sm font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-900 dark:focus-visible:ring-slate-300 ${
                    effectiveLineId === null
                      ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
                  }`}
                >
                  Todas ({station.lines.length})
                </button>
              )}
            </div>
          </section>

          {/* Hero Next Tram Countdown Card */}
          <section
            aria-label="Próximo tram"
            data-testid="next-tram-card"
            className="bg-white dark:bg-[#111827] rounded-2xl border border-slate-200/80 dark:border-slate-800 overflow-hidden"
          >
            <div
              className="h-1.5 w-full"
              style={{ backgroundColor: nextTram ? TRAM_LINES[nextTram.lineId].color : lineColor }}
              aria-hidden="true"
            />

            <div className="p-4 sm:p-6 space-y-4 sm:space-y-5">
              {/* Direction row */}
              <div className="flex items-start justify-between gap-2.5">
                <div className="min-w-0">
                  <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                    {isLive ? 'Próximo tram · sentido' : `Salidas del ${formatDateLong(viewDate)}`}
                  </p>
                  <h2 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white mt-0.5 leading-snug">
                    Hacia {directionTitle}
                  </h2>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  {firstReachable && (
                    <button
                      type="button"
                      onClick={handleAlarmClick}
                      aria-pressed={Boolean(alarmForTarget)}
                      aria-label={
                        alarmForTarget
                          ? 'Desactivar aviso de salida'
                          : 'Activar alarma para este tram'
                      }
                      className={`min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl transition-colors cursor-pointer ${
                        alarmForTarget
                          ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900'
                          : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700'
                      }`}
                    >
                      {alarmForTarget ? (
                        <BellRing className="h-4.5 w-4.5" />
                      ) : (
                        <Bell className="h-4.5 w-4.5" />
                      )}
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={onSwapDirection}
                    aria-label={`Invertir sentido hacia ${oppositeTitle}`}
                    className="min-h-[44px] px-3 sm:px-3.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-900 dark:focus-visible:ring-slate-300"
                  >
                    <ArrowLeftRight className="h-4 w-4" aria-hidden="true" />
                    <span className="sm:hidden">Invertir</span>
                    <span className="hidden sm:inline">Cambiar sentido</span>
                  </button>
                </div>
              </div>

              {/* Big countdown display */}
              {cannotBoard ? (
                <div className="py-6 text-center space-y-3 bg-slate-50 dark:bg-slate-800/40 rounded-xl px-4">
                  <p className="text-base font-bold text-slate-900 dark:text-slate-100">
                    {boarding === 'terminus'
                      ? 'Fin de trayecto en este sentido'
                      : 'El tram no para aquí en este sentido'}
                  </p>
                  <p className="text-sm text-slate-600 dark:text-slate-400">
                    {boarding === 'terminus'
                      ? `${station.name} es la última parada hacia ${directionTitle}. Invierte el sentido para ver las salidas.`
                      : direction === 1
                        ? 'La Playa de San Juan se recorre en bucle de sentido único. Sube hacia Plaza La Coruña: el tram continúa desde allí hacia Alicante.'
                        : 'La Playa de San Juan se recorre en bucle de sentido único: aquí solo paran los trenes hacia Alicante.'}
                  </p>
                  <button
                    type="button"
                    onClick={onSwapDirection}
                    className="min-h-[44px] px-4 rounded-xl bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900 text-sm font-semibold cursor-pointer"
                  >
                    Ver salidas hacia {oppositeTitle}
                  </button>
                </div>
              ) : nextTram ? (
                <div className="space-y-3.5">
                  <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <LineBadge lineId={nextTram.lineId} size="lg" />
                      <p
                        data-testid="next-tram-countdown"
                        className="font-mono text-[2.15rem] sm:text-5xl font-semibold tracking-tight leading-none tabular-nums text-slate-950 dark:text-white"
                      >
                        {formatCountdown(nextTram.secondsRemaining)}
                      </p>
                    </div>

                    <div className="hidden sm:block text-right shrink-0">
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {nextTram.isTomorrow ? 'Primera salida mañana' : 'Hora prevista'}
                      </p>
                      <p
                        data-testid="next-tram-time"
                        className="font-mono text-3xl font-semibold tabular-nums text-slate-900 dark:text-slate-100 mt-0.5 leading-none"
                      >
                        {nextTram.departureTime}
                      </p>
                    </div>
                  </div>

                  {/* Clean horizontal metadata + mobile time row */}
                  <div className="flex items-center justify-between gap-3 text-xs sm:text-sm">
                    <p className="text-slate-500 dark:text-slate-400 truncate">
                      Destino {nextTram.destination}
                    </p>
                    <p className="sm:hidden font-mono text-base font-semibold tabular-nums text-slate-900 dark:text-slate-100 whitespace-nowrap shrink-0">
                      {nextTram.isTomorrow ? 'Mañana ' : ''}
                      {nextTram.departureTime}
                    </p>
                  </div>

                  {/* Subtle progress bar toward departure */}
                  {!nextTram.isTomorrow && (
                    <div className="h-1.5 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden" aria-hidden="true">
                      <div
                        className="h-full rounded-full transition-[width] duration-700 ease-out"
                        style={{
                          width: `${Math.round(progressRatio * 100)}%`,
                          backgroundColor: TRAM_LINES[nextTram.lineId].color,
                        }}
                      />
                    </div>
                  )}

                  {/* Walk-time "Sal ya" helper strip */}
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs">
                    {walkMinutes > 0 && firstReachable ? (
                      <span className="inline-flex items-center gap-1.5 text-slate-700 dark:text-slate-200 font-medium">
                        <Footprints className="h-3.5 w-3.5 text-slate-500 shrink-0" aria-hidden="true" />
                        {leaveInSec !== null && leaveInSec <= 120 ? (
                          <strong className="text-amber-700 dark:text-amber-400">
                            Sal ya para el de las {firstReachable.departureTime} ({walkMinutes} min andando)
                          </strong>
                        ) : (
                          <span>
                            Sal en{' '}
                            <strong className="font-mono tabular-nums">
                              {leaveInSec !== null ? formatShortEta(leaveInSec) : '—'}
                            </strong>{' '}
                            para llegar al de las {firstReachable.departureTime} ({walkMinutes} min andando)
                          </span>
                        )}
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={onOpenSettings}
                        className="inline-flex items-center gap-1.5 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 cursor-pointer"
                      >
                        <Footprints className="h-3.5 w-3.5" aria-hidden="true" />
                        Indicar minutos andando para el aviso &ldquo;Sal ya&rdquo;
                      </button>
                    )}

                    {alarmForTarget && (
                      <span className="font-semibold text-emerald-700 dark:text-emerald-400">
                        Alarma activa ({firstReachable?.departureTime})
                      </span>
                    )}
                  </div>
                </div>
              ) : dayDepartures.length > 0 ? (
                <div className="grid grid-cols-3 gap-3">
                  {[
                    ['Primero', formatMinutesToHHMM(dayDepartures[0].minutes)],
                    ['Último', formatMinutesToHHMM(dayDepartures[dayDepartures.length - 1].minutes)],
                    ['Trenes', String(dayDepartures.length)],
                  ].map(([label, value]) => (
                    <div key={label}>
                      <p className="text-xs text-slate-500 dark:text-slate-400">{label}</p>
                      <p className="font-mono text-2xl sm:text-3xl font-semibold tabular-nums text-slate-900 dark:text-white mt-0.5">
                        {value}
                      </p>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="py-6 text-center text-sm text-slate-500 dark:text-slate-400">
                  {hasTimetable(viewDate)
                    ? 'No hay salidas en este sentido en esta fecha.'
                    : 'FGV todavía no ha publicado el horario de esta fecha.'}
                </div>
              )}

              {/* Fecha del horario */}
              <div className="pt-3.5 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  Día del horario
                </span>
                <div role="group" aria-label="Elegir día" className="flex items-center gap-1.5">
                  {[
                    { key: null, label: 'Hoy', active: isLive },
                    { key: tomorrow, label: 'Mañana', active: selectedDate === tomorrow },
                  ].map((opt) => (
                    <button
                      key={opt.label}
                      type="button"
                      onClick={() => onChangeDate(opt.key)}
                      aria-pressed={opt.active}
                      className={`min-h-[44px] px-3 rounded-xl text-xs font-semibold cursor-pointer transition-colors ${
                        opt.active
                          ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900'
                          : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                  <input
                    type="date"
                    aria-label="Elegir otra fecha"
                    value={keyToIso(viewDate)}
                    min={keyToIso(today)}
                    max={keyToIso(TIMETABLE.validTo)}
                    onChange={(e) => {
                      const key = isoToKey(e.target.value);
                      onChangeDate(!key || key === today ? null : key);
                    }}
                    className="h-11 px-2 rounded-xl bg-slate-100 dark:bg-slate-800 dark:[color-scheme:dark] text-xs font-semibold text-slate-800 dark:text-slate-100"
                  />
                </div>
              </div>
            </div>
          </section>

          {/* Upcoming Departures Board */}
          {!cannotBoard && dayDepartures.length > 0 && (
            <section
              aria-label="Siguientes horarios"
              className="bg-white dark:bg-[#111827] rounded-2xl border border-slate-200/80 dark:border-slate-800 overflow-hidden"
            >
              <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3">
                <h2 className="text-base font-bold text-slate-900 dark:text-white">
                  {isLive ? 'Siguientes salidas' : 'Horario completo'}
                </h2>
                <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                  {dayDepartures.length} trenes en el día
                </span>
              </div>

              <ul
                data-testid="upcoming-list"
                className="divide-y divide-slate-100 dark:divide-slate-800/80"
              >
                {followingTrams.map((dep) => {
                  const reach =
                    walkMinutes > 0
                      ? getReachability(dep.secondsRemaining, walkMinutes)
                      : 'reachable';
                  return (
                    <li
                      key={dep.id}
                      className={`px-5 min-h-[58px] py-3 flex items-center justify-between gap-3 transition-colors ${
                        reach === 'missed'
                          ? 'opacity-50'
                          : 'hover:bg-slate-50/70 dark:hover:bg-slate-800/30'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <LineBadge lineId={dep.lineId} size="sm" />
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                            {dep.destination}
                          </p>
                          <p className="text-xs text-slate-500 dark:text-slate-400">
                            {dep.isTomorrow ? 'Mañana' : 'Hoy'}
                            {walkMinutes > 0 && (
                              <>
                                {' · '}
                                <span
                                  className={
                                    reach === 'missed'
                                      ? 'text-slate-500'
                                      : reach === 'hurry'
                                        ? 'text-amber-700 dark:text-amber-400 font-semibold'
                                        : 'text-emerald-700 dark:text-emerald-400 font-medium'
                                  }
                                >
                                  {reach === 'missed'
                                    ? 'No llegas'
                                    : reach === 'hurry'
                                      ? 'Llegas justo'
                                      : 'Alcanzas'}
                                </span>
                              </>
                            )}
                          </p>
                        </div>
                      </div>

                      <div className="text-right shrink-0">
                        <p className="font-mono text-base font-semibold text-slate-900 dark:text-white tabular-nums">
                          {formatShortEta(dep.secondsRemaining)}
                        </p>
                        <p className="font-mono text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                          {dep.departureTime}
                        </p>
                      </div>
                    </li>
                  );
                })}
              </ul>

              <div className="border-t border-slate-100 dark:border-slate-800">
                  {isLive && <button
                    type="button"
                    onClick={() => setShowFullDay((prev) => !prev)}
                    aria-expanded={showFullDay}
                    className="w-full min-h-[48px] px-5 py-3 flex items-center justify-between gap-2 text-sm font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors cursor-pointer"
                  >
                    <span>
                      {showFullDay
                        ? 'Ocultar horario completo del día'
                        : 'Ver todas las salidas de hoy'}
                    </span>
                    {showFullDay ? (
                      <ChevronUp className="h-4.5 w-4.5" />
                    ) : (
                      <ChevronDown className="h-4.5 w-4.5" />
                    )}
                  </button>}

                  {showTable && (
                    <div className="px-5 pb-5 pt-2 border-t border-slate-100 dark:border-slate-800">
                      <div className="divide-y divide-slate-100 dark:divide-slate-800/70">
                        {fullDayByHour.map(([hour, deps]) => (
                          <div key={hour} className="py-2 flex items-baseline gap-4">
                            <span className="font-mono text-sm font-bold text-slate-900 dark:text-slate-100 tabular-nums w-8 shrink-0">
                              {String(hour % 24).padStart(2, '0')}h
                            </span>
                            <div className="flex flex-wrap gap-x-3 gap-y-1.5">
                              {deps.map((dep) => (
                                <span
                                  key={`${dep.lineId}-${dep.minutes}-${dep.destinationId}`}
                                  title={`${dep.lineId} hacia ${STATION_MAP[dep.destinationId].name}`}
                                  className="font-mono text-sm text-slate-700 dark:text-slate-200 tabular-nums border-b-2"
                                  style={{ borderColor: TRAM_LINES[dep.lineId].color }}
                                >
                                  {String(dep.minutes % 60).padStart(2, '0')}
                                  {isShortTrip(dep) ? '*' : ''}
                                </span>
                              ))}
                            </div>
                          </div>
                        ))}
                      </div>
                      <p className="pt-3 text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
                        {effectiveLineId === null && 'El color del subrayado indica la línea. '}
                        {shortDestinations.length > 0 &&
                          `* Recorrido parcial: ${shortDestinations.join(', ')}. `}
                        {fullDayByHour.some(([hour]) => hour >= 24) &&
                          'Las últimas filas son de la madrugada siguiente.'}
                      </p>
                    </div>
                  )}
                </div>
            </section>
          )}
        </div>

        {/* Right secondary column */}
        <aside className="lg:col-span-5 space-y-5">
          <section
            aria-label="Recorrido de la línea"
            className="bg-white dark:bg-[#111827] rounded-2xl border border-slate-200/80 dark:border-slate-800 p-5"
          >
            <div className="flex items-center justify-between gap-3 mb-4">
              <div className="flex items-center gap-2.5 min-w-0">
                <LineBadge lineId={routeLineId} size="sm" />
                <h2 className="text-base font-bold text-slate-900 dark:text-white leading-snug">
                  {nextTram
                    ? `Tren de las ${nextTram.departureTime} a ${nextTram.destination}`
                    : `Recorrido hacia ${getDirectionLabel(routeLineId, direction)}`}
                </h2>
              </div>
              <span className="text-xs text-slate-500 dark:text-slate-400 whitespace-nowrap shrink-0 tabular-nums">
                {routeStops.length} paradas
              </span>
            </div>

            <ol className="space-y-0">
              {routeStops.map((stop, idx) => {
                const isFirst = idx === 0;
                const isLast = idx === routeStops.length - 1;
                const color = TRAM_LINES[routeLineId].color;
                const isPast = stop.status === 'past';
                const isCurrent = stop.status === 'current';

                return (
                  <li key={stop.stopId} className="relative flex items-stretch">
                    <div className="w-6 flex flex-col items-center shrink-0">
                      <span
                        className="w-0.5 flex-1"
                        style={{
                          backgroundColor: isFirst
                            ? 'transparent'
                            : isPast || isCurrent
                              ? '#CBD5E1'
                              : color,
                        }}
                        aria-hidden="true"
                      />
                      <span
                        className={`rounded-full shrink-0 transition-transform ${
                          isCurrent
                            ? 'h-4 w-4 border-[3px] bg-white dark:bg-[#111827]'
                            : 'h-2.5 w-2.5'
                        }`}
                        style={{
                          borderColor: isCurrent ? color : undefined,
                          backgroundColor: isCurrent
                            ? undefined
                            : isPast
                              ? '#CBD5E1'
                              : color,
                        }}
                        aria-hidden="true"
                      />
                      <span
                        className="w-0.5 flex-1"
                        style={{
                          backgroundColor: isLast
                            ? 'transparent'
                            : isPast
                              ? '#CBD5E1'
                              : color,
                        }}
                        aria-hidden="true"
                      />
                    </div>

                    <button
                      type="button"
                      onClick={() => onSelectStop(stop.stopId, routeLineId)}
                      className={`flex-1 min-h-[40px] pl-3 pr-2 py-1.5 flex items-center justify-between gap-2 rounded-lg text-left transition-colors cursor-pointer ${
                        isCurrent
                          ? 'bg-slate-100/90 dark:bg-slate-800/80'
                          : 'hover:bg-slate-50 dark:hover:bg-slate-800/40'
                      }`}
                    >
                      <span
                        className={`text-sm truncate ${
                          isCurrent
                            ? 'font-extrabold text-slate-950 dark:text-white'
                            : isPast
                              ? 'font-normal text-slate-400 dark:text-slate-500'
                              : 'font-medium text-slate-800 dark:text-slate-200'
                        }`}
                      >
                        {stop.name}
                      </span>
                      <span
                        className={`font-mono text-xs tabular-nums shrink-0 ${
                          isCurrent
                            ? 'font-bold text-slate-900 dark:text-slate-100'
                            : isPast
                              ? 'text-slate-400 dark:text-slate-600'
                              : 'text-slate-500 dark:text-slate-400'
                        }`}
                      >
                        {stop.time ??
                          (isCurrent
                            ? 'Estás aquí'
                            : `${stop.offsetFromCurrent > 0 ? '+' : ''}${stop.offsetFromCurrent} min`)}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ol>
          </section>

          <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white/70 dark:bg-[#111827]/70 p-4 text-xs text-slate-600 dark:text-slate-400 space-y-2 leading-relaxed">
            <p className="font-semibold text-slate-800 dark:text-slate-200">
              Horario oficial de FGV del {formatDateShort(TIMETABLE.checkedAt)}
            </p>
            <p>
              Son las horas previstas de cada tren, no su posición en tiempo real: no incluyen retrasos ni
              incidencias. App no oficial, sin relación con FGV.
            </p>
            <a
              href="https://www.tramalacant.es/es/consulta-de-horarios-y-planificador/"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 font-semibold text-slate-900 dark:text-slate-100 hover:underline pt-0.5"
            >
              Consultar avisos y horarios en la web de FGV
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            </a>
          </div>
        </aside>
      </div>
    </div>
  );
}
