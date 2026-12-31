import {
  DayType,
  Direction,
  FrequencyBand,
  LINE_ORDER,
  LineId,
  STATION_MAP,
  STATIONS,
  TRAM_LINES,
  TramStation,
} from '../data/tramNetwork';
import { STATION_COORDS } from '../data/stationCoords';

export interface NearestStationResult {
  station: TramStation;
  distanceKm: number;
  walkMinutes: number;
}

export interface RouteLeg {
  lineId: LineId;
  direction: Direction;
  destination: string;
  fromStopId: string;
  toStopId: string;
  stopsCount: number;
  stopIds: string[];
  durationMinutes: number;
}

export interface PlannedRoute {
  legs: RouteLeg[];
  totalMinutes: number;
  transfers: number;
  zonesCrossed: string[];
  zoneCount: number;
  totalStops: number;
}

export interface FareOption {
  id: string;
  name: string;
  priceEur: number;
  pricePerTripEur: number;
  detail: string;
}

export type ReachabilityStatus = 'reachable' | 'hurry' | 'missed';

export type CustomScheduleOverrides = Partial<
  Record<
    LineId,
    Partial<
      Record<
        DayType,
        {
          outbound?: FrequencyBand[];
          inbound?: FrequencyBand[];
        }
      >
    >
  >
>;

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
    const coords = STATION_COORDS[station.id];
    if (!coords) return null;
    const distanceKm = haversineDistanceKm(lat, lng, coords.lat, coords.lng);
    return {
      station,
      distanceKm,
      walkMinutes: estimateWalkMinutes(distanceKm),
    };
  })
    .filter((item): item is NearestStationResult => item !== null)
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
        ? TRAM_LINES[lineSelection].stops[TRAM_LINES[lineSelection].stops.length - 1].stopId
        : TRAM_LINES[lineSelection].stops[0].stopId;
  return `#${stopId}/${lineSelection}/${dirSlug}`;
}

export function decodeRouteHash(
  rawHash: string
): { stopId: string; lineSelection: LineId | 'ALL'; direction: Direction } | null {
  const cleaned = rawHash.replace(/^#/, '').trim();
  if (!cleaned) return null;
  const parts = cleaned.split('/').filter(Boolean);
  if (parts.length < 1) return null;

  const stopId = decodeURIComponent(parts[0]);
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
    const stops = TRAM_LINES[lineSelection].stops;
    if (rawDir === stops[0].stopId) direction = 1;
    else if (rawDir === stops[stops.length - 1].stopId) direction = 0;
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

// ---------------- Route Planner & Transfers ----------------

const TRANSFER_PENALTY_MINUTES = 6;

interface GraphState {
  stopId: string;
  lineId: LineId | null;
  cost: number;
  transfers: number;
  steps: Array<{
    from: string;
    to: string;
    lineId: LineId;
    direction: Direction;
    duration: number;
  }>;
}

function getZonesFromStopIds(stopIds: string[]): string[] {
  const set = new Set<string>();
  for (const id of stopIds) {
    const z = STATION_MAP[id]?.zone;
    if (z) set.add(z);
  }
  return Array.from(set).sort();
}

function buildRouteFromSteps(
  steps: GraphState['steps'],
  transfers: number
): PlannedRoute {
  const legs: RouteLeg[] = [];
  for (const step of steps) {
    const last = legs[legs.length - 1];
    if (last && last.lineId === step.lineId && last.direction === step.direction) {
      last.toStopId = step.to;
      last.stopIds.push(step.to);
      last.stopsCount += 1;
      last.durationMinutes += step.duration;
    } else {
      const line = TRAM_LINES[step.lineId];
      legs.push({
        lineId: step.lineId,
        direction: step.direction,
        destination: step.direction === 0 ? line.destinationName : line.originName,
        fromStopId: step.from,
        toStopId: step.to,
        stopsCount: 1,
        stopIds: [step.from, step.to],
        durationMinutes: step.duration,
      });
    }
  }

  const allStops = legs.flatMap((l) => l.stopIds);
  const zonesCrossed = getZonesFromStopIds(allStops);
  const rideMinutes = legs.reduce((acc, l) => acc + l.durationMinutes, 0);
  const totalMinutes = rideMinutes + transfers * TRANSFER_PENALTY_MINUTES;

  return {
    legs,
    totalMinutes,
    transfers,
    zonesCrossed,
    zoneCount: Math.max(1, zonesCrossed.length),
    totalStops: steps.length,
  };
}

/**
 * Computes optimal route (lowest travel time including transfer wait penalty)
 * between any two TRAM d'Alacant stations using Dijkstra over (stopId, lineId).
 */
export function findBestRoute(
  fromStopId: string,
  toStopId: string
): PlannedRoute | null {
  if (!STATION_MAP[fromStopId] || !STATION_MAP[toStopId]) return null;
  if (fromStopId === toStopId) return null;

  // Build adjacency list of edges
  type Edge = {
    to: string;
    lineId: LineId;
    direction: Direction;
    duration: number;
  };
  const adj = new Map<string, Edge[]>();

  for (const lineId of LINE_ORDER) {
    const stops = TRAM_LINES[lineId].stops;
    for (let i = 0; i < stops.length - 1; i++) {
      const a = stops[i];
      const b = stops[i + 1];
      const dur = Math.max(1, b.offsetMinutes - a.offsetMinutes);

      const listA = adj.get(a.stopId) ?? [];
      listA.push({ to: b.stopId, lineId, direction: 0, duration: dur });
      adj.set(a.stopId, listA);

      const listB = adj.get(b.stopId) ?? [];
      listB.push({ to: a.stopId, lineId, direction: 1, duration: dur });
      adj.set(b.stopId, listB);
    }
  }

  const queue: GraphState[] = [
    { stopId: fromStopId, lineId: null, cost: 0, transfers: 0, steps: [] },
  ];
  const bestCost = new Map<string, number>();

  while (queue.length > 0) {
    queue.sort((a, b) => a.cost - b.cost);
    const curr = queue.shift()!;

    if (curr.stopId === toStopId) {
      return buildRouteFromSteps(curr.steps, curr.transfers);
    }

    const stateKey = `${curr.stopId}::${curr.lineId ?? 'START'}`;
    const prevBest = bestCost.get(stateKey);
    if (prevBest !== undefined && prevBest <= curr.cost) {
      continue;
    }
    bestCost.set(stateKey, curr.cost);

    const edges = adj.get(curr.stopId) ?? [];
    for (const edge of edges) {
      const isTransfer = curr.lineId !== null && curr.lineId !== edge.lineId;
      const nextTransfers = curr.transfers + (isTransfer ? 1 : 0);
      if (nextTransfers > 2) continue;

      const penalty = isTransfer ? TRANSFER_PENALTY_MINUTES : 0;
      const nextCost = curr.cost + edge.duration + penalty;
      const nextKey = `${edge.to}::${edge.lineId}`;

      if ((bestCost.get(nextKey) ?? Infinity) <= nextCost) {
        continue;
      }

      queue.push({
        stopId: edge.to,
        lineId: edge.lineId,
        cost: nextCost,
        transfers: nextTransfers,
        steps: [
          ...curr.steps,
          {
            from: curr.stopId,
            to: edge.to,
            lineId: edge.lineId,
            direction: edge.direction,
            duration: edge.duration,
          },
        ],
      });
    }
  }

  return null;
}

// ---------------- Fare Calculator ----------------

/**
 * Approximate TRAM d'Alacant (FGV) reference fares by number of zones crossed (1, 2 or 3).
 * Always clearly marked as orientative in the UI.
 */
export function calculateFares(zoneCount: number): FareOption[] {
  const z = Math.min(3, Math.max(1, zoneCount));

  if (z === 1) {
    return [
      { id: 'sencillo', name: 'Billete sencillo', priceEur: 1.45, pricePerTripEur: 1.45, detail: '1 viaje en 1 zona' },
      { id: 'ida-vuelta', name: 'Ida y vuelta', priceEur: 2.5, pricePerTripEur: 1.25, detail: '2 viajes en el día' },
      { id: 'bono10', name: 'Bono 10 / Móbilis', priceEur: 8.7, pricePerTripEur: 0.87, detail: '10 viajes con transbordo' },
      { id: 'bono30', name: 'Bono 30', priceEur: 22.8, pricePerTripEur: 0.76, detail: '30 viajes en 30 días' },
    ];
  }
  if (z === 2) {
    return [
      { id: 'sencillo', name: 'Billete sencillo', priceEur: 2.8, pricePerTripEur: 2.8, detail: '1 viaje entre 2 zonas' },
      { id: 'ida-vuelta', name: 'Ida y vuelta', priceEur: 4.75, pricePerTripEur: 2.38, detail: '2 viajes en el día' },
      { id: 'bono10', name: 'Bono 10 / Móbilis', priceEur: 16.5, pricePerTripEur: 1.65, detail: '10 viajes en 2 zonas' },
      { id: 'bono30', name: 'Bono 30', priceEur: 41.2, pricePerTripEur: 1.37, detail: '30 viajes en 30 días' },
    ];
  }
  return [
    { id: 'sencillo', name: 'Billete sencillo', priceEur: 4.15, pricePerTripEur: 4.15, detail: '1 viaje entre 3 zonas' },
    { id: 'ida-vuelta', name: 'Ida y vuelta', priceEur: 7.05, pricePerTripEur: 3.53, detail: '2 viajes en el día' },
    { id: 'bono10', name: 'Bono 10 / Móbilis', priceEur: 24.4, pricePerTripEur: 2.44, detail: '10 viajes en 3 zonas' },
    { id: 'bono30', name: 'Bono 30', priceEur: 58.6, pricePerTripEur: 1.95, detail: '30 viajes en 30 días' },
  ];
}

export function formatEur(amount: number): string {
  return `${amount.toFixed(2).replace('.', ',')} €`;
}

// ---------------- JSON Schedule Import / Export ----------------

function isValidBand(item: unknown): item is FrequencyBand {
  if (!item || typeof item !== 'object') return false;
  const b = item as Record<string, unknown>;
  return (
    typeof b.startMinutes === 'number' &&
    typeof b.endMinutes === 'number' &&
    typeof b.everyMinutes === 'number' &&
    b.startMinutes >= 0 &&
    b.endMinutes >= b.startMinutes &&
    b.endMinutes <= 1800 &&
    b.everyMinutes >= 1 &&
    b.everyMinutes <= 240
  );
}

export function parseCustomScheduleOverrides(
  rawJson: string
): { ok: true; data: CustomScheduleOverrides; linesCount: number } | { ok: false; error: string } {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawJson);
  } catch {
    return { ok: false, error: 'El archivo no contiene un JSON válido.' };
  }
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return { ok: false, error: 'Se esperaba un objeto JSON con claves de línea (ej. "L3").' };
  }

  const out: CustomScheduleOverrides = {};
  let linesCount = 0;

  for (const [lineKey, lineVal] of Object.entries(parsed as Record<string, unknown>)) {
    if (!(lineKey in TRAM_LINES) || !lineVal || typeof lineVal !== 'object') continue;
    const validDayEntries: Partial<Record<DayType, { outbound?: FrequencyBand[]; inbound?: FrequencyBand[] }>> = {};

    for (const dayKey of ['laborable', 'sabado', 'festivo'] as DayType[]) {
      const dayVal = (lineVal as Record<string, unknown>)[dayKey];
      if (!dayVal || typeof dayVal !== 'object') continue;
      const dv = dayVal as Record<string, unknown>;
      const entry: { outbound?: FrequencyBand[]; inbound?: FrequencyBand[] } = {};

      if (Array.isArray(dv.outbound) && dv.outbound.every(isValidBand)) {
        entry.outbound = dv.outbound;
      }
      if (Array.isArray(dv.inbound) && dv.inbound.every(isValidBand)) {
        entry.inbound = dv.inbound;
      }
      if (entry.outbound || entry.inbound) {
        validDayEntries[dayKey] = entry;
      }
    }

    if (Object.keys(validDayEntries).length > 0) {
      out[lineKey as LineId] = validDayEntries;
      linesCount += 1;
    }
  }

  if (linesCount === 0) {
    return {
      ok: false,
      error: 'No se encontró ninguna línea válida (L1, L2, L3, L4, L5 o L9) con bandas de frecuencia.',
    };
  }

  return { ok: true, data: out, linesCount };
}

export function exportCurrentSchedulesTemplate(): string {
  const sample: CustomScheduleOverrides = {
    L3: TRAM_LINES.L3.schedules,
  };
  return JSON.stringify(sample, null, 2);
}
