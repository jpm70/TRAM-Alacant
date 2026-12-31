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
  DayType,
  Direction,
  LineId,
  STATION_MAP,
  TRAM_LINES,
} from '../data/tramNetwork';
import {
  SeasonMode,
  computeFrequencyBetween,
  formatCountdown,
  formatShortEta,
  generateDeparturesForStop,
  getCombinedDeparturesForStop,
  getDayType,
  getDayTypeLabel,
  getDirectionLabel,
  getLineStopsWindow,
  getUpcomingDepartures,
  isTerminusForDirection,
} from '../utils/schedule';
import {
  CustomScheduleOverrides,
  getLeaveInSeconds,
  getReachability,
} from '../utils/transitFeatures';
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
  dayTypeOverride: DayType | null;
  season: SeasonMode;
  walkMinutes: number;
  customOverrides: CustomScheduleOverrides | null;
  now: Date;
  isFavorite: boolean;
  activeAlarm: ActiveAlarm | null;
  gpsStatus: string | null;
  onLocateNearest: () => void;
  onOpenStationPicker: () => void;
  onSelectLine: (line: LineId | 'ALL') => void;
  onSelectStop: (stopId: string, lineId: LineId) => void;
  onSwapDirection: () => void;
  onChangeDayType: (dayType: DayType | null) => void;
  onToggleFavorite: () => void;
  onToggleAlarm: (alarm: ActiveAlarm | null) => void;
  onShareLink: () => Promise<boolean>;
  onOpenSettings: () => void;
}

const DAY_OPTIONS: Array<{ value: DayType | null; label: string }> = [
  { value: null, label: 'Hoy' },
  { value: 'laborable', label: 'Laborable' },
  { value: 'sabado', label: 'Sábado' },
  { value: 'festivo', label: 'Festivo' },
];

export function DeparturesView({
  stopId,
  lineSelection,
  direction,
  dayTypeOverride,
  season,
  walkMinutes,
  customOverrides,
  now,
  isFavorite,
  activeAlarm,
  gpsStatus,
  onLocateNearest,
  onOpenStationPicker,
  onSelectLine,
  onSelectStop,
  onSwapDirection,
  onChangeDayType,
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

  const activeDayType = dayTypeOverride ?? getDayType(now);
  const currentLine = effectiveLineId ? TRAM_LINES[effectiveLineId] : null;
  const lineColor = currentLine?.color ?? '#0F172A';

  const upcoming = useMemo(() => {
    const overrides = customOverrides ?? undefined;
    if (effectiveLineId === null) {
      return getCombinedDeparturesForStop(
        stopId,
        direction,
        now,
        10,
        dayTypeOverride ?? undefined,
        season,
        overrides
      );
    }
    return getUpcomingDepartures(
      effectiveLineId,
      stopId,
      direction,
      now,
      10,
      dayTypeOverride ?? undefined,
      season,
      overrides
    );
  }, [effectiveLineId, stopId, direction, now, dayTypeOverride, season, customOverrides]);

  const nextTram = upcoming[0] ?? null;
  const followingTrams = upcoming.slice(1, 8);
  const headwayMin = computeFrequencyBetween(upcoming);
  const isTerminus =
    effectiveLineId !== null &&
    isTerminusForDirection(effectiveLineId, stopId, direction);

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
    firstReachable && walkMinutes > 0 && !firstReachable.isTomorrow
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

  const routeWindow = useMemo(() => {
    const targetLine = effectiveLineId ?? nextTram?.lineId ?? station.lines[0];
    return {
      lineId: targetLine,
      ...getLineStopsWindow(targetLine, stopId, direction),
    };
  }, [effectiveLineId, nextTram?.lineId, station.lines, stopId, direction]);

  const fullDayByHour = useMemo(() => {
    if (!showFullDay || !effectiveLineId || isTerminus) return [];
    const mins = generateDeparturesForStop(
      effectiveLineId,
      stopId,
      direction,
      activeDayType,
      season,
      customOverrides ?? undefined
    );
    const groups = new Map<number, string[]>();
    for (const m of mins) {
      const hour = Math.floor(m / 60) % 24;
      const list = groups.get(hour) ?? [];
      list.push(String(m % 60).padStart(2, '0'));
      groups.set(hour, list);
    }
    return Array.from(groups.entries()).map(([hour, minutesList]) => ({
      hour: String(hour).padStart(2, '0'),
      minutesList,
    }));
  }, [
    showFullDay,
    effectiveLineId,
    isTerminus,
    stopId,
    direction,
    activeDayType,
    season,
    customOverrides,
  ]);

  const progressRatio = useMemo(() => {
    if (!nextTram || nextTram.isTomorrow) return 0;
    const capSeconds = (headwayMin ? Math.max(headwayMin, 10) : 20) * 60;
    const elapsed = capSeconds - Math.min(nextTram.secondsRemaining, capSeconds);
    return Math.max(0.06, Math.min(1, elapsed / capSeconds));
  }, [nextTram, headwayMin]);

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
                <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5 truncate">
                  {station.municipality} · Zona {station.zone} · {getDayTypeLabel(activeDayType)}
                  {season === 'verano' ? ' · Tramnochador' : ''}
                  {customOverrides ? ' · JSON propio' : ''}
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
                    Próximo tram · sentido
                  </p>
                  <h2 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white mt-0.5 leading-snug">
                    Hacia {directionTitle}
                  </h2>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  {!isTerminus && firstReachable && (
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
              {isTerminus ? (
                <div className="py-6 text-center space-y-3 bg-slate-50 dark:bg-slate-800/40 rounded-xl px-4">
                  <p className="text-base font-bold text-slate-900 dark:text-slate-100">
                    Fin de trayecto en este sentido
                  </p>
                  <p className="text-sm text-slate-600 dark:text-slate-400">
                    {station.name} es la estación terminal hacia {directionTitle}. Invierte el sentido para ver las salidas.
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
                      {headwayMin
                        ? effectiveLineId
                          ? ` · cada ~${headwayMin} min`
                          : ` · siguiente en ${headwayMin} min`
                        : ''}
                      {nextTram.isTramnochador ? ' · Nocturno' : ''}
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
                        Configurar minutos andando para aviso &ldquo;Sal ya&rdquo;
                      </button>
                    )}

                    {alarmForTarget && (
                      <span className="font-semibold text-emerald-700 dark:text-emerald-400">
                        Alarma activa ({firstReachable?.departureTime})
                      </span>
                    )}
                  </div>
                </div>
              ) : (
                <div className="py-6 text-center text-sm text-slate-500 dark:text-slate-400">
                  No hay salidas próximas disponibles para este sentido.
                </div>
              )}

              {/* Day type segmented control */}
              <div className="pt-3.5 border-t border-slate-100 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  Tipo de horario
                </span>
                <div
                  role="group"
                  aria-label="Seleccionar tipo de día"
                  className="grid grid-cols-4 sm:inline-flex items-center p-1 rounded-xl bg-slate-100 dark:bg-slate-800/90 gap-0.5 w-full sm:w-auto"
                >
                  {DAY_OPTIONS.map((opt) => {
                    const active = dayTypeOverride === opt.value;
                    return (
                      <button
                        key={opt.label}
                        type="button"
                        onClick={() => onChangeDayType(opt.value)}
                        aria-pressed={active}
                        className={`min-h-[36px] px-2 sm:px-3 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                          active
                            ? 'bg-white dark:bg-[#111827] text-slate-950 dark:text-white shadow-sm'
                            : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </section>

          {/* Upcoming Departures Board */}
          {!isTerminus && followingTrams.length > 0 && (
            <section
              aria-label="Siguientes horarios"
              className="bg-white dark:bg-[#111827] rounded-2xl border border-slate-200/80 dark:border-slate-800 overflow-hidden"
            >
              <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3">
                <h2 className="text-base font-bold text-slate-900 dark:text-white">
                  Siguientes salidas
                </h2>
                <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                  {followingTrams.length} próximos pasos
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
                            {dep.isTomorrow ? 'Mañana · ' : ''}
                            {dep.isTramnochador ? 'Tramnochador' : getDayTypeLabel(dep.dayType)}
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

              {effectiveLineId && (
                <div className="border-t border-slate-100 dark:border-slate-800">
                  <button
                    type="button"
                    onClick={() => setShowFullDay((prev) => !prev)}
                    aria-expanded={showFullDay}
                    className="w-full min-h-[48px] px-5 py-3 flex items-center justify-between gap-2 text-sm font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors cursor-pointer"
                  >
                    <span>
                      {showFullDay
                        ? 'Ocultar horario completo del día'
                        : `Ver todas las salidas (${getDayTypeLabel(activeDayType)})`}
                    </span>
                    {showFullDay ? (
                      <ChevronUp className="h-4.5 w-4.5" />
                    ) : (
                      <ChevronDown className="h-4.5 w-4.5" />
                    )}
                  </button>

                  {showFullDay && (
                    <div className="px-5 pb-5 pt-2 border-t border-slate-100 dark:border-slate-800">
                      <div className="divide-y divide-slate-100 dark:divide-slate-800/70">
                        {fullDayByHour.map(({ hour, minutesList }) => (
                          <div key={hour} className="py-2 flex items-baseline gap-4">
                            <span className="font-mono text-sm font-bold text-slate-900 dark:text-slate-100 tabular-nums w-8 shrink-0">
                              {hour}h
                            </span>
                            <div className="flex flex-wrap gap-x-3 gap-y-1">
                              {minutesList.map((mm) => (
                                <span
                                  key={`${hour}-${mm}`}
                                  className="font-mono text-sm text-slate-600 dark:text-slate-300 tabular-nums"
                                >
                                  {mm}
                                </span>
                              ))}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}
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
                <LineBadge lineId={routeWindow.lineId} size="sm" />
                <h2 className="text-base font-bold text-slate-900 dark:text-white truncate">
                  Recorrido hacia {getDirectionLabel(routeWindow.lineId, direction)}
                </h2>
              </div>
              <span className="text-xs text-slate-500 dark:text-slate-400 whitespace-nowrap shrink-0 tabular-nums">
                {routeWindow.orderedStops.length} paradas
              </span>
            </div>

            <ol className="space-y-0">
              {routeWindow.orderedStops.map((stop, idx) => {
                const isFirst = idx === 0;
                const isLast = idx === routeWindow.orderedStops.length - 1;
                const color = TRAM_LINES[routeWindow.lineId].color;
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
                      onClick={() => onSelectStop(stop.stopId, routeWindow.lineId)}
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
                        {isCurrent
                          ? 'Estás aquí'
                          : stop.offsetFromCurrent > 0
                            ? `+${stop.offsetFromCurrent} min`
                            : `${stop.offsetFromCurrent} min`}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ol>
          </section>

          <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white/70 dark:bg-[#111827]/70 p-4 text-xs text-slate-600 dark:text-slate-400 space-y-2 leading-relaxed">
            <p className="font-semibold text-slate-800 dark:text-slate-200">
              Horarios calculados en tu navegador
            </p>
            <p>
              Funciona sin servidor y sin conexión (PWA lista para GitHub Pages) usando frecuencias base o el JSON que importes en Ajustes.
            </p>
            <a
              href="https://www.tramalacant.es/horarios/"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 font-semibold text-slate-900 dark:text-slate-100 hover:underline pt-0.5"
            >
              Consultar avisos y horarios oficiales FGV
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            </a>
          </div>
        </aside>
      </div>
    </div>
  );
}
