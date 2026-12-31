import {
  DayType,
  Direction,
  FrequencyBand,
  LineId,
  STATION_MAP,
  STATIONS,
  TRAM_LINES,
  TramStation,
} from '../data/tramNetwork';
import type { CustomScheduleOverrides } from './transitFeatures';

export type SeasonMode = 'normal' | 'verano';

export interface UpcomingDeparture {
  id: string;
  lineId: LineId;
  direction: Direction;
  destination: string;
  departureTime: string;
  departureMinutes: number;
  secondsRemaining: number;
  minutesRemaining: number;
  isArrivingNow: boolean;
  isTomorrow: boolean;
  isTramnochador: boolean;
  dayType: DayType;
}

export interface FavoriteRoute {
  stopId: string;
  lineId: LineId | 'ALL';
  direction: Direction;
}

const FIXED_HOLIDAYS_MMDD = new Set([
  '01-01', // Año Nuevo
  '01-06', // Reyes
  '05-01', // Día del Trabajo
  '06-24', // Fogueres de Sant Joan (Alicante)
  '08-15', // Asunción
  '10-09', // Dia de la Comunitat Valenciana
  '10-12', // Fiesta Nacional
  '11-01', // Todos los Santos
  '12-06', // Constitución
  '12-08', // Inmaculada
  '12-25', // Navidad
]);

// Extra late-night service for Verano / Fogueres (Tramnochador)
const TRAMNOCHADOR_EXTRA: Partial<Record<LineId, FrequencyBand>> = {
  L1: { startMinutes: 1365, endMinutes: 1515, everyMinutes: 30 },
  L2: { startMinutes: 1405, endMinutes: 1555, everyMinutes: 30 },
  L3: { startMinutes: 1424, endMinutes: 1574, everyMinutes: 30 },
  L4: { startMinutes: 1406, endMinutes: 1556, everyMinutes: 30 },
};

export function getDayType(date: Date): DayType {
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const dd = String(date.getDate()).padStart(2, '0');
  if (FIXED_HOLIDAYS_MMDD.has(`${mm}-${dd}`)) {
    return 'festivo';
  }
  const day = date.getDay();
  if (day === 0) return 'festivo';
  if (day === 6) return 'sabado';
  return 'laborable';
}

export function getDayTypeLabel(dayType: DayType): string {
  if (dayType === 'laborable') return 'Laborable';
  if (dayType === 'sabado') return 'Sábado';
  return 'Domingo y festivo';
}

export function formatMinutesToHHMM(totalMinutes: number): string {
  const normalized = ((totalMinutes % 1440) + 1440) % 1440;
  const h = Math.floor(normalized / 60);
  const m = normalized % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export function formatClockTime(date: Date): string {
  const h = String(date.getHours()).padStart(2, '0');
  const m = String(date.getMinutes()).padStart(2, '0');
  const s = String(date.getSeconds()).padStart(2, '0');
  return `${h}:${m}:${s}`;
}

export function formatCountdown(secondsRemaining: number): string {
  if (secondsRemaining <= 20) {
    return 'Ahora';
  }
  if (secondsRemaining < 60) {
    return '< 1 min';
  }
  const totalMinutes = Math.floor(secondsRemaining / 60);
  const seconds = Math.floor(secondsRemaining % 60);
  if (totalMinutes < 60) {
    return `${totalMinutes} min ${String(seconds).padStart(2, '0')} s`;
  }
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  return `${hours} h ${String(minutes).padStart(2, '0')} min`;
}

export function formatShortEta(secondsRemaining: number): string {
  if (secondsRemaining <= 20) return 'Ahora';
  if (secondsRemaining < 60) return '< 1 min';
  const totalMinutes = Math.ceil(secondsRemaining / 60);
  if (totalMinutes < 60) return `${totalMinutes} min`;
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  if (minutes === 0) return `${hours} h`;
  return `${hours} h ${minutes} min`;
}

export function getDirectionLabel(lineId: LineId, direction: Direction): string {
  const line = TRAM_LINES[lineId];
  return direction === 0 ? line.destinationName : line.originName;
}

export function getStopOffsetMinutes(
  lineId: LineId,
  stopId: string,
  direction: Direction
): number | null {
  const line = TRAM_LINES[lineId];
  const entry = line.stops.find((s) => s.stopId === stopId);
  if (!entry) return null;
  if (direction === 0) {
    return entry.offsetMinutes;
  }
  const totalDuration = line.stops[line.stops.length - 1].offsetMinutes;
  return totalDuration - entry.offsetMinutes;
}

/**
 * Generates sorted departure minutes from midnight for a specific stop, line,
 * direction, day type, optional season mode (Tramnochador), and custom JSON overrides.
 */
export function generateDeparturesForStop(
  lineId: LineId,
  stopId: string,
  direction: Direction,
  dayType: DayType,
  season: SeasonMode = 'normal',
  customOverrides?: CustomScheduleOverrides
): number[] {
  const line = TRAM_LINES[lineId];
  const offset = getStopOffsetMinutes(lineId, stopId, direction);
  if (offset === null) return [];

  const overrideBands =
    direction === 0
      ? customOverrides?.[lineId]?.[dayType]?.outbound
      : customOverrides?.[lineId]?.[dayType]?.inbound;

  const baseBands =
    overrideBands ??
    (direction === 0
      ? line.schedules[dayType].outbound
      : line.schedules[dayType].inbound);

  const bands: FrequencyBand[] = [...baseBands];

  if (season === 'verano' && TRAMNOCHADOR_EXTRA[lineId]) {
    bands.push(TRAMNOCHADOR_EXTRA[lineId]!);
  }

  const departures: number[] = [];
  for (const band of bands) {
    for (let t = band.startMinutes; t <= band.endMinutes; t += band.everyMinutes) {
      departures.push(t + offset);
    }
  }

  return Array.from(new Set(departures)).sort((a, b) => a - b);
}

/**
 * Checks whether a stop is the final terminus for a given direction (no boarding onward).
 */
export function isTerminusForDirection(
  lineId: LineId,
  stopId: string,
  direction: Direction
): boolean {
  const stops = TRAM_LINES[lineId].stops;
  if (stops.length === 0) return false;
  return direction === 0
    ? stops[stops.length - 1].stopId === stopId
    : stops[0].stopId === stopId;
}

export function getUpcomingDepartures(
  lineId: LineId,
  stopId: string,
  direction: Direction,
  nowDate: Date,
  count = 8,
  dayTypeOverride?: DayType,
  season: SeasonMode = 'normal',
  customOverrides?: CustomScheduleOverrides
): UpcomingDeparture[] {
  if (isTerminusForDirection(lineId, stopId, direction)) {
    return [];
  }

  const dayType = dayTypeOverride ?? getDayType(nowDate);
  const nowSecondsOfDay =
    nowDate.getHours() * 3600 + nowDate.getMinutes() * 60 + nowDate.getSeconds();

  const todayDepartures = generateDeparturesForStop(
    lineId,
    stopId,
    direction,
    dayType,
    season,
    customOverrides
  );
  const destination = getDirectionLabel(lineId, direction);
  const results: UpcomingDeparture[] = [];

  for (const depMinutes of todayDepartures) {
    const depSeconds = depMinutes * 60;
    const diff = depSeconds - nowSecondsOfDay;
    if (diff >= -15) {
      const clampedDiff = Math.max(0, diff);
      results.push({
        id: `${lineId}-${stopId}-${direction}-today-${depMinutes}`,
        lineId,
        direction,
        destination,
        departureTime: formatMinutesToHHMM(depMinutes),
        departureMinutes: depMinutes,
        secondsRemaining: clampedDiff,
        minutesRemaining: Math.floor(clampedDiff / 60),
        isArrivingNow: clampedDiff <= 20,
        isTomorrow: depMinutes >= 1440,
        isTramnochador: season === 'verano' && depMinutes >= 1400,
        dayType,
      });
      if (results.length >= count) {
        return results;
      }
    }
  }

  const tomorrowDate = new Date(nowDate);
  tomorrowDate.setDate(tomorrowDate.getDate() + 1);
  const tomorrowDayType = dayTypeOverride ?? getDayType(tomorrowDate);
  const tomorrowDepartures = generateDeparturesForStop(
    lineId,
    stopId,
    direction,
    tomorrowDayType,
    season,
    customOverrides
  );

  for (const depMinutes of tomorrowDepartures) {
    const diff = 86400 - nowSecondsOfDay + depMinutes * 60;
    results.push({
      id: `${lineId}-${stopId}-${direction}-next-${depMinutes}`,
      lineId,
      direction,
      destination,
      departureTime: formatMinutesToHHMM(depMinutes),
      departureMinutes: depMinutes,
      secondsRemaining: diff,
      minutesRemaining: Math.floor(diff / 60),
      isArrivingNow: false,
      isTomorrow: true,
      isTramnochador: season === 'verano' && depMinutes >= 1400,
      dayType: tomorrowDayType,
    });
    if (results.length >= count) {
      break;
    }
  }

  return results;
}

export function getCombinedDeparturesForStop(
  stopId: string,
  direction: Direction,
  nowDate: Date,
  count = 10,
  dayTypeOverride?: DayType,
  season: SeasonMode = 'normal',
  customOverrides?: CustomScheduleOverrides
): UpcomingDeparture[] {
  const station = STATION_MAP[stopId];
  if (!station) return [];

  const merged: UpcomingDeparture[] = [];
  for (const lineId of station.lines) {
    const items = getUpcomingDepartures(
      lineId,
      stopId,
      direction,
      nowDate,
      count,
      dayTypeOverride,
      season,
      customOverrides
    );
    merged.push(...items);
  }

  merged.sort((a, b) => a.secondsRemaining - b.secondsRemaining);
  return merged.slice(0, count);
}

export function normalizeText(input: string): string {
  return input
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();
}

export function filterStations(
  query: string,
  lineFilter: LineId | 'ALL' = 'ALL'
): TramStation[] {
  const norm = normalizeText(query);
  const matched = STATIONS.filter((station) => {
    if (lineFilter !== 'ALL' && !station.lines.includes(lineFilter)) {
      return false;
    }
    if (!norm) return true;
    const haystack = [
      station.name,
      station.municipality,
      ...(station.aliases ?? []),
    ]
      .map(normalizeText)
      .join(' ');
    return haystack.includes(norm);
  });

  if (!norm) return matched;

  return matched.sort((a, b) => {
    const aName = normalizeText(a.name);
    const bName = normalizeText(b.name);
    const score = (n: string) => (n === norm ? 0 : n.startsWith(norm) ? 1 : n.includes(norm) ? 2 : 3);
    return score(aName) - score(bName);
  });
}

export function getLineStopsWindow(
  lineId: LineId,
  stopId: string,
  direction: Direction
): {
  index: number;
  orderedStops: Array<{
    stopId: string;
    name: string;
    offsetFromCurrent: number;
    status: 'past' | 'current' | 'upcoming';
  }>;
} {
  const line = TRAM_LINES[lineId];
  const baseStops =
    direction === 0 ? line.stops : [...line.stops].reverse();
  const totalDuration = line.stops[line.stops.length - 1].offsetMinutes;

  const normalized = baseStops.map((s) => ({
    stopId: s.stopId,
    cumulativeMinutes:
      direction === 0 ? s.offsetMinutes : totalDuration - s.offsetMinutes,
  }));

  const currentIdx = normalized.findIndex((s) => s.stopId === stopId);
  const currentMinutes = currentIdx >= 0 ? normalized[currentIdx].cumulativeMinutes : 0;

  return {
    index: currentIdx,
    orderedStops: normalized.map((s, idx) => ({
      stopId: s.stopId,
      name: STATION_MAP[s.stopId]?.name ?? s.stopId,
      offsetFromCurrent: s.cumulativeMinutes - currentMinutes,
      status:
        idx < currentIdx ? 'past' : idx === currentIdx ? 'current' : 'upcoming',
    })),
  };
}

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
        (item.lineId === 'ALL' || item.lineId in TRAM_LINES) &&
        (item.direction === 0 || item.direction === 1)
    );
  } catch {
    return [];
  }
}

export function toggleFavorite(
  list: FavoriteRoute[],
  target: FavoriteRoute
): FavoriteRoute[] {
  const key = getFavoriteKey(target);
  const exists = list.some((item) => getFavoriteKey(item) === key);
  if (exists) {
    return list.filter((item) => getFavoriteKey(item) !== key);
  }
  return [target, ...list];
}

export function computeFrequencyBetween(departures: UpcomingDeparture[]): number | null {
  if (departures.length < 2) return null;
  const diffSec = departures[1].secondsRemaining - departures[0].secondsRemaining;
  if (diffSec <= 0 || diffSec > 7200) return null;
  return Math.round(diffSec / 60);
}
