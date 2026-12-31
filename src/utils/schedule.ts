import {
  Direction,
  LineId,
  STATION_MAP,
  STATIONS,
  TIMETABLE,
  TRAM_LINES,
  TramStation,
  TripPattern,
} from '../data/tramNetwork';

export type LineSelection = LineId | 'ALL';

/** Un tren concreto: su recorrido y el minuto de salida desde medianoche. */
export interface Trip {
  pattern: TripPattern;
  start: number;
}

export interface UpcomingDeparture {
  id: string;
  lineId: LineId;
  direction: Direction;
  destination: string;
  departureTime: string;
  secondsRemaining: number;
  isArrivingNow: boolean;
  /** Pertenece al servicio del día siguiente (ya no quedan más trenes hoy). */
  isTomorrow: boolean;
  trip: Trip;
  stopIndex: number;
}

export interface DayDeparture {
  lineId: LineId;
  minutes: number;
  destinationId: string;
}

export interface FavoriteRoute {
  stopId: string;
  lineId: LineSelection;
  direction: Direction;
}

// ---------------- Fechas (siempre hora de Alicante) ----------------

const madridParts = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Europe/Madrid',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
  hourCycle: 'h23',
});

/** Fecha AAAAMMDD y segundos desde medianoche en Alicante, sea cual sea la zona del móvil. */
export function getLocalNow(date: Date): { dateKey: string; seconds: number } {
  const p: Record<string, string> = {};
  for (const part of madridParts.formatToParts(date)) p[part.type] = part.value;
  return {
    dateKey: `${p.year}${p.month}${p.day}`,
    seconds: Number(p.hour) * 3600 + Number(p.minute) * 60 + Number(p.second),
  };
}

function keyToUtc(dateKey: string): Date {
  return new Date(
    Date.UTC(+dateKey.slice(0, 4), +dateKey.slice(4, 6) - 1, +dateKey.slice(6, 8))
  );
}

export function addDays(dateKey: string, days: number): string {
  const d = keyToUtc(dateKey);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10).replaceAll('-', '');
}

export const keyToIso = (dateKey: string) =>
  `${dateKey.slice(0, 4)}-${dateKey.slice(4, 6)}-${dateKey.slice(6, 8)}`;
export const isoToKey = (iso: string) => iso.replaceAll('-', '');

export function formatDateLong(dateKey: string): string {
  return new Intl.DateTimeFormat('es-ES', {
    timeZone: 'UTC',
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  }).format(keyToUtc(dateKey));
}

export function formatDateShort(dateKey: string): string {
  return `${dateKey.slice(6, 8)}/${dateKey.slice(4, 6)}/${dateKey.slice(0, 4)}`;
}

export function hasTimetable(dateKey: string): boolean {
  return dateKey in TIMETABLE.calendar;
}

// ---------------- Formato ----------------

export function formatMinutesToHHMM(totalMinutes: number): string {
  const normalized = ((totalMinutes % 1440) + 1440) % 1440;
  const h = Math.floor(normalized / 60);
  const m = normalized % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export function formatClockTime(date: Date): string {
  const { seconds } = getLocalNow(date);
  return `${formatMinutesToHHMM(Math.floor(seconds / 60))}:${String(seconds % 60).padStart(2, '0')}`;
}

export function formatCountdown(secondsRemaining: number): string {
  if (secondsRemaining <= 20) return 'Ahora';
  if (secondsRemaining < 60) return '< 1 min';
  const totalMinutes = Math.floor(secondsRemaining / 60);
  if (totalMinutes < 60) {
    return `${totalMinutes} min ${String(Math.floor(secondsRemaining % 60)).padStart(2, '0')} s`;
  }
  return `${Math.floor(totalMinutes / 60)} h ${String(totalMinutes % 60).padStart(2, '0')} min`;
}

export function formatDuration(totalMinutes: number): string {
  if (totalMinutes < 60) return `${totalMinutes} min`;
  const minutes = totalMinutes % 60;
  const hours = Math.floor(totalMinutes / 60);
  return minutes === 0 ? `${hours} h` : `${hours} h ${minutes} min`;
}

export function formatShortEta(secondsRemaining: number): string {
  if (secondsRemaining <= 20) return 'Ahora';
  if (secondsRemaining < 60) return '< 1 min';
  // Se redondea hacia abajo: nunca prometer más tiempo del que queda.
  return formatDuration(Math.floor(secondsRemaining / 60));
}

/** Avance de la barra: se llena durante los últimos 20 minutos. */
export function computeProgress(secondsRemaining: number): number {
  const cap = 20 * 60;
  return Math.max(0.06, (cap - Math.min(secondsRemaining, cap)) / cap);
}

// ---------------- Horario ----------------

const tripsCache = new Map<string, Trip[]>();

/** Todos los trenes del día de servicio (los de madrugada llevan minutos ≥ 1440). */
export function getTripsForDate(dateKey: string): Trip[] {
  const cached = tripsCache.get(dateKey);
  if (cached) return cached;
  const trips: Trip[] = [];
  for (const service of TIMETABLE.calendar[dateKey] ?? []) {
    for (const [index, starts] of Object.entries(TIMETABLE.services[service] ?? {})) {
      const pattern = TIMETABLE.patterns[Number(index)];
      for (const start of starts) trips.push({ pattern, start });
    }
  }
  trips.sort((a, b) => a.start - b.start);
  tripsCache.set(dateKey, trips);
  return trips;
}

export function tripDestinationId(trip: Trip): string {
  return trip.pattern.stops[trip.pattern.stops.length - 1];
}

interface StopDeparture {
  trip: Trip;
  stopIndex: number;
  minutes: number;
}

const stopCache = new Map<string, StopDeparture[]>();

function getStopDepartures(
  dateKey: string,
  stopId: string,
  line: LineSelection,
  direction: Direction
): StopDeparture[] {
  const key = `${dateKey}|${stopId}|${line}|${direction}`;
  const cached = stopCache.get(key);
  if (cached) return cached;
  const result: StopDeparture[] = [];
  for (const trip of getTripsForDate(dateKey)) {
    const { pattern, start } = trip;
    if (pattern.direction !== direction || (line !== 'ALL' && pattern.line !== line)) continue;
    const stopIndex = pattern.stops.indexOf(stopId);
    // En la última parada no se puede subir.
    if (stopIndex < 0 || stopIndex === pattern.stops.length - 1) continue;
    result.push({ trip, stopIndex, minutes: start + pattern.offsets[stopIndex] });
  }
  result.sort((a, b) => a.minutes - b.minutes);
  if (stopCache.size > 200) stopCache.clear();
  stopCache.set(key, result);
  return result;
}

/** Horario completo de una parada en una fecha. */
export function getDayDepartures(
  line: LineSelection,
  stopId: string,
  direction: Direction,
  dateKey: string
): DayDeparture[] {
  return getStopDepartures(dateKey, stopId, line, direction).map((d) => ({
    lineId: d.trip.pattern.line,
    minutes: d.minutes,
    destinationId: tripDestinationId(d.trip),
  }));
}

export function getUpcomingDepartures(
  line: LineSelection,
  stopId: string,
  direction: Direction,
  now: Date,
  count = 8
): UpcomingDeparture[] {
  const { dateKey, seconds } = getLocalNow(now);
  const results: UpcomingDeparture[] = [];
  // Ayer (trenes de madrugada), hoy y mañana.
  for (const dayOffset of [-1, 0, 1]) {
    const serviceDate = addDays(dateKey, dayOffset);
    for (const dep of getStopDepartures(serviceDate, stopId, line, direction)) {
      const diff = (dep.minutes + dayOffset * 1440) * 60 - seconds;
      if (diff < -15) continue;
      const secondsRemaining = Math.max(0, diff);
      const lineId = dep.trip.pattern.line;
      results.push({
        id: `${serviceDate}-${lineId}-${stopId}-${direction}-${dep.minutes}`,
        lineId,
        direction,
        destination: STATION_MAP[tripDestinationId(dep.trip)].name,
        departureTime: formatMinutesToHHMM(dep.minutes),
        secondsRemaining,
        isArrivingNow: secondsRemaining <= 20,
        isTomorrow: dayOffset === 1,
        trip: dep.trip,
        stopIndex: dep.stopIndex,
      });
    }
  }
  results.sort((a, b) => a.secondsRemaining - b.secondsRemaining);
  return results.slice(0, count);
}

/**
 * Por qué una parada puede no tener salidas en un sentido:
 * es final de línea, o está en el tramo de sentido único de la Playa de San Juan.
 */
export function getBoardingStatus(
  line: LineSelection,
  stopId: string,
  direction: Direction
): 'ok' | 'terminus' | 'one-way' {
  const patterns = TIMETABLE.patterns.filter(
    (p) => p.direction === direction && (line === 'ALL' || p.line === line)
  );
  const at = patterns.map((p) => [p.stops.indexOf(stopId), p.stops.length - 1]);
  if (at.some(([i, last]) => i >= 0 && i < last)) return 'ok';
  return at.some(([i]) => i >= 0) ? 'terminus' : 'one-way';
}

export function getDirectionLabel(lineId: LineId, direction: Direction): string {
  const line = TRAM_LINES[lineId];
  return direction === 0 ? line.destinationName : line.originName;
}

export interface RouteStop {
  stopId: string;
  name: string;
  /** Hora de paso del tren mostrado, si hay uno. */
  time: string | null;
  offsetFromCurrent: number;
  status: 'past' | 'current' | 'upcoming';
}

/** Paradas del próximo tren con sus horas de paso; sin tren, el recorrido habitual. */
export function getRouteStops(
  lineId: LineId,
  stopId: string,
  direction: Direction,
  trip?: Trip
): RouteStop[] {
  const pattern = trip?.pattern ?? TRAM_LINES[lineId].patterns[direction];
  const currentIndex = pattern.stops.indexOf(stopId);
  const base = currentIndex >= 0 ? pattern.offsets[currentIndex] : 0;
  return pattern.stops.map((id, i) => ({
    stopId: id,
    name: STATION_MAP[id].name,
    time: trip ? formatMinutesToHHMM(trip.start + pattern.offsets[i]) : null,
    offsetFromCurrent: pattern.offsets[i] - base,
    status: i < currentIndex ? 'past' : i === currentIndex ? 'current' : 'upcoming',
  }));
}

/** Primera y última salida de cabecera de una línea en una fecha. */
export function getLineSummary(lineId: LineId, dateKey: string): string {
  const line = TRAM_LINES[lineId];
  const deps = getStopDepartures(dateKey, line.originId, lineId, 0);
  if (deps.length === 0) return 'Sin servicio hoy';
  const first = formatMinutesToHHMM(deps[0].minutes);
  const last = formatMinutesToHHMM(deps[deps.length - 1].minutes);
  return `Hoy desde ${line.originName}: ${first}–${last}`;
}

// ---------------- Búsqueda ----------------

export function normalizeText(input: string): string {
  return input
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();
}

export function filterStations(query: string, lineFilter: LineSelection = 'ALL'): TramStation[] {
  const norm = normalizeText(query);
  const matched = STATIONS.filter((station) => {
    if (lineFilter !== 'ALL' && !station.lines.includes(lineFilter)) return false;
    if (!norm) return true;
    return [station.name, station.municipality, ...(station.aliases ?? [])]
      .map(normalizeText)
      .join(' ')
      .includes(norm);
  });
  if (!norm) return matched;

  const score = (s: TramStation) => {
    const n = normalizeText(s.name);
    if (n === norm || s.aliases?.includes(norm)) return 0;
    return n.startsWith(norm) ? 1 : n.includes(norm) ? 2 : 3;
  };
  return matched.sort((a, b) => score(a) - score(b));
}

// ---------------- Favoritos ----------------

export function getFavoriteKey(fav: FavoriteRoute): string {
  return `${fav.stopId}::${fav.lineId}::${fav.direction}`;
}

export function parseFavorites(raw: string | null): FavoriteRoute[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is FavoriteRoute =>
        item &&
        typeof item.stopId === 'string' &&
        Boolean(STATION_MAP[item.stopId]) &&
        (item.lineId === 'ALL' || STATION_MAP[item.stopId].lines.includes(item.lineId)) &&
        (item.direction === 0 || item.direction === 1)
    );
  } catch {
    return [];
  }
}

export function toggleFavorite(list: FavoriteRoute[], target: FavoriteRoute): FavoriteRoute[] {
  const key = getFavoriteKey(target);
  const without = list.filter((item) => getFavoriteKey(item) !== key);
  return without.length === list.length ? [target, ...list] : without;
}
