import {
  Direction,
  LineId,
  STATION_MAP,
  STATIONS,
  TIMETABLE,
  TRAM_LINES,
  TramStation,
} from '../data/tramNetwork';
import { Trip, addDays, getTripsForDate, tripDestinationId } from './schedule';

export interface NearestStationResult {
  station: TramStation;
  distanceKm: number;
  walkMinutes: number;
}

export interface JourneyLeg {
  lineId: LineId;
  direction: Direction;
  destination: string;
  /** Minutos desde la medianoche del día consultado */
  departure: number;
  arrival: number;
  stopIds: string[];
}

export interface Journey {
  legs: JourneyLeg[];
  departure: number;
  arrival: number;
  transfers: number;
}

export interface FareOption {
  id: string;
  name: string;
  detail: string;
  priceEur: number;
  /** Precio con la reducción temporal vigente en la fecha del viaje */
  reducedEur?: number;
}

export type ReachabilityStatus = 'reachable' | 'hurry' | 'missed';

// ---------------- GPS & Distance ----------------

export function haversineDistanceKm(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number {
  const R = 6371;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

export function estimateWalkMinutes(distanceKm: number): number {
  // Average urban walking pace ~4.8 km/h (~12.5 min/km)
  return Math.max(1, Math.round(distanceKm * 12.5));
}

export function formatDistance(distanceKm: number): string {
  if (distanceKm < 1) {
    return `${Math.round(distanceKm * 1000)} m`;
  }
  return `${distanceKm.toFixed(1).replace('.', ',')} km`;
}

export function findNearestStations(
  lat: number,
  lng: number,
  limit = 4
): NearestStationResult[] {
  return STATIONS.map((station) => {
    const coords = TIMETABLE.stops[station.id];
    const distanceKm = haversineDistanceKm(lat, lng, coords.lat, coords.lng);
    return {
      station,
      distanceKm,
      walkMinutes: estimateWalkMinutes(distanceKm),
    };
  })
    .sort((a, b) => a.distanceKm - b.distanceKm)
    .slice(0, limit);
}

// ---------------- URL Hash Sharing ----------------

export function encodeRouteHash(
  stopId: string,
  lineSelection: LineId | 'ALL',
  direction: Direction
): string {
  const dirSlug =
    lineSelection === 'ALL'
      ? direction === 0
        ? 'norte'
        : 'centro'
      : direction === 0
        ? TRAM_LINES[lineSelection].destinationId
        : TRAM_LINES[lineSelection].originId;
  return `#${stopId}/${lineSelection}/${dirSlug}`;
}

export function decodeRouteHash(
  rawHash: string
): { stopId: string; lineSelection: LineId | 'ALL'; direction: Direction } | null {
  const cleaned = rawHash.replace(/^#/, '').trim();
  if (!cleaned) return null;
  const parts = cleaned.split('/').filter(Boolean);
  if (parts.length < 1) return null;

  const stopId = parts[0].toLowerCase();
  const station = STATION_MAP[stopId];
  if (!station) return null;

  const rawLine = parts[1]?.toUpperCase();
  let lineSelection: LineId | 'ALL' = station.lines[0];
  if (rawLine === 'ALL' && station.lines.length > 1) {
    lineSelection = 'ALL';
  } else if (rawLine && station.lines.includes(rawLine as LineId)) {
    lineSelection = rawLine as LineId;
  }

  let direction: Direction = 0;
  const rawDir = parts[2]?.toLowerCase();
  if (rawDir === '1' || rawDir === 'centro') {
    direction = 1;
  } else if (rawDir === '0' || rawDir === 'norte') {
    direction = 0;
  } else if (rawDir && lineSelection !== 'ALL') {
    if (rawDir === TRAM_LINES[lineSelection].originId) direction = 1;
  }

  return { stopId, lineSelection, direction };
}

// ---------------- Walk Time & Reachability ----------------

export function getLeaveInSeconds(
  secondsRemaining: number,
  walkMinutes: number
): number {
  return secondsRemaining - walkMinutes * 60;
}

export function getReachability(
  secondsRemaining: number,
  walkMinutes: number
): ReachabilityStatus {
  if (walkMinutes <= 0) return 'reachable';
  const margin = getLeaveInSeconds(secondsRemaining, walkMinutes);
  if (margin < 0) return 'missed';
  if (margin <= 120) return 'hurry';
  return 'reachable';
}

// ---------------- Planificador con trenes reales ----------------

const MAX_RIDES = 3;
const SEARCH_WINDOW_MINUTES = 240;
const MAX_DEPARTURES_TRIED = 40;

/** En Plaza La Coruña el tren sigue por el bucle, así que no hace falta margen. */
const transferMinutes = (stopId: string) => (stopId === 'plaza-de-la-coruna' ? 0 : 2);

interface Label {
  arrival: number;
  trip: Trip;
  board: number;
  alight: number;
  previous: Label | null;
}

function toJourney(label: Label): Journey {
  const legs: JourneyLeg[] = [];
  for (let l: Label | null = label; l; l = l.previous) {
    const { pattern, start } = l.trip;
    legs.unshift({
      lineId: pattern.line,
      direction: pattern.direction,
      destination: STATION_MAP[tripDestinationId(l.trip)].name,
      departure: start + pattern.offsets[l.board],
      arrival: start + pattern.offsets[l.alight],
      stopIds: pattern.stops.slice(l.board, l.alight + 1),
    });
  }
  return {
    legs,
    departure: legs[0].departure,
    arrival: legs[legs.length - 1].arrival,
    transfers: legs.length - 1,
  };
}

/** Mejor llegada con 1, 2 y 3 trenes subiendo al primero exactamente en el minuto indicado. */
function searchFrom(trips: Trip[], fromId: string, toId: string, departAt: number): Journey[] {
  const best = new Map<string, number>([[fromId, departAt]]);
  let previousRound = new Map<string, Label | null>([[fromId, null]]);
  const found: Journey[] = [];

  for (let ride = 1; ride <= MAX_RIDES; ride++) {
    const round = new Map<string, Label | null>();
    for (const trip of trips) {
      const { stops, offsets } = trip.pattern;
      if (trip.start + offsets[offsets.length - 1] < departAt) continue;
      let board = -1;
      let boardLabel: Label | null = null;
      for (let i = 0; i < stops.length; i++) {
        const time = trip.start + offsets[i];
        const stop = stops[i];
        if (board >= 0 && time < (best.get(stop) ?? Infinity)) {
          best.set(stop, time);
          round.set(stop, { arrival: time, trip, board, alight: i, previous: boardLabel });
        }
        // Si se puede subir en varias paradas, mejor en la última: evita pasarse y volver.
        if (previousRound.has(stop)) {
          const label = previousRound.get(stop) ?? null;
          const canBoard = label
            ? time >= label.arrival + transferMinutes(stop)
            : time === departAt;
          if (canBoard) {
            board = i;
            boardLabel = label;
          }
        }
      }
    }
    const goal = round.get(toId);
    if (goal) found.push(toJourney(goal));
    previousRound = round;
  }
  return found;
}

/**
 * Próximos viajes entre dos paradas a partir de una hora, con los trenes reales de esa fecha.
 * Descarta los que salen antes y llegan después (o con más transbordos) que otro.
 */
export function planJourneys(
  fromId: string,
  toId: string,
  dateKey: string,
  fromMinutes: number,
  limit = 4
): Journey[] {
  if (!STATION_MAP[fromId] || !STATION_MAP[toId] || fromId === toId) return [];

  const horizon = fromMinutes + 24 * 60;
  const trips = [-1, 0, 1]
    .flatMap((day) =>
      getTripsForDate(addDays(dateKey, day)).map((t) => ({
        pattern: t.pattern,
        start: t.start + day * 1440,
      }))
    )
    .filter(
      (t) =>
        t.start + t.pattern.offsets[t.pattern.offsets.length - 1] >= fromMinutes &&
        t.start <= horizon
    );

  const departures = new Set<number>();
  for (const t of trips) {
    const i = t.pattern.stops.indexOf(fromId);
    if (i < 0 || i === t.pattern.stops.length - 1) continue;
    const time = t.start + t.pattern.offsets[i];
    if (time >= fromMinutes) departures.add(time);
  }

  const journeys: Journey[] = [];
  let firstFound: number | null = null;
  let tried = 0;
  for (const time of [...departures].sort((a, b) => a - b)) {
    if (firstFound !== null && (time > firstFound + SEARCH_WINDOW_MINUTES || ++tried > MAX_DEPARTURES_TRIED)) {
      break;
    }
    const found = searchFrom(trips, fromId, toId, time);
    if (found.length > 0) firstFound ??= time;
    journeys.push(...found);
  }

  return journeys
    .filter(
      (j) =>
        !journeys.some(
          (o) =>
            o !== j &&
            o.departure >= j.departure &&
            o.arrival <= j.arrival &&
            o.transfers <= j.transfers &&
            (o.departure > j.departure || o.arrival < j.arrival || o.transfers < j.transfers)
        )
    )
    .sort((a, b) => a.departure - b.departure || a.arrival - b.arrival)
    .slice(0, limit);
}

// ---------------- Zonas y tarifas ----------------

export interface JourneyZones {
  label: string;
  /** «A» usa los títulos TAM; el resto, los propios de FGV por número de zonas */
  fare: 'A' | 1 | 2 | 3;
}

/** Zonas de un viaje. T1 y T2 son franjas de solape que cuentan como una sola zona. */
export function getJourneyZones(fromId: string, toId: string): JourneyZones {
  const from = TIMETABLE.stops[fromId].zones;
  const to = TIMETABLE.stops[toId].zones;
  const shared = from.filter((z) => to.includes(z));
  if (shared.includes('A')) return { label: 'A', fare: 'A' };
  if (shared.length > 0) return { label: shared[0], fare: 1 };
  const order = 'ABC';
  const [a, b] = [order.indexOf(from[0]), order.indexOf(to[0])].sort((x, y) => x - y);
  return { label: order.slice(a, b + 1), fare: (b - a + 1) as 2 | 3 };
}

export const FARES_SOURCE = 'https://www.tramalacant.es/ca/tarifes/';
/** Reducción temporal publicada por FGV: del 1 de enero al 30 de junio de 2027. */
const REDUCED_FROM = '20270101';
const REDUCED_TO = '20270630';

type FareRow = [id: string, name: string, detail: string, price: number, reduced?: number];

// Tarifas oficiales en vigor desde el 1 de octubre de 2026.
const FARES: Record<JourneyZones['fare'], FareRow[]> = {
  A: [
    ['sencillo', 'Sencillo', '1 viaje', 1.5],
    ['mobilis10', 'Bono Móbilis Multiviaje', '10 viajes', 9, 5.4],
    ['mobilis30', 'Abono Móbilis Mensual', 'Viajes ilimitados 30 días', 35, 21],
    ['mobilis30j', 'Abono Móbilis Mensual Jove', 'Viajes ilimitados 30 días', 29.75, 14.9],
  ],
  1: [
    ['sencillo', 'Sencillo', '1 viaje', 2],
    ['ida-vuelta', 'Ida y vuelta', '2 viajes', 3],
    ['bono10', 'Bono 10', '10 viajes', 9, 5.4],
    ['bono30', 'Bono 30', '30 viajes', 25.7, 15.4],
  ],
  2: [
    ['sencillo', 'Sencillo', '1 viaje', 2.9],
    ['ida-vuelta', 'Ida y vuelta', '2 viajes', 5],
    ['bono10', 'Bono 10', '10 viajes', 12.5, 7.5],
    ['bono30', 'Bono 30', '30 viajes', 35.7, 21.4],
  ],
  3: [
    ['sencillo', 'Sencillo', '1 viaje', 4],
    ['ida-vuelta', 'Ida y vuelta', '2 viajes', 6.8],
    ['bono10', 'Bono 10', '10 viajes', 21, 12.6],
    ['bono30', 'Bono 30', '30 viajes', 59.9, 35.9],
  ],
};

export function getFares(fare: JourneyZones['fare'], dateKey: string): FareOption[] {
  const reducedActive = dateKey >= REDUCED_FROM && dateKey <= REDUCED_TO;
  return FARES[fare].map(([id, name, detail, priceEur, reduced]) => ({
    id,
    name,
    detail,
    priceEur,
    reducedEur: reducedActive ? reduced : undefined,
  }));
}

export function formatEur(amount: number): string {
  return `${amount.toFixed(2).replace('.', ',')} €`;
}
