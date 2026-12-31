import test from 'node:test';
import assert from 'node:assert/strict';
import { STATIONS, TIMETABLE, TRAM_LINES } from '../data/tramNetwork';
import {
  addDays,
  filterStations,
  formatCountdown,
  formatMinutesToHHMM,
  formatShortEta,
  getBoardingStatus,
  getDayDepartures,
  getLocalNow,
  getRouteStops,
  getTripsForDate,
  getUpcomingDepartures,
  parseFavorites,
  toggleFavorite,
} from './schedule';

// Los tests usan fechas dentro del horario cargado para no caducar al renovarlo.
const day = addDays(TIMETABLE.validFrom, 2);
/** Instante real correspondiente a una hora de Alicante. */
function at(dateKey: string, minutes: number): Date {
  const iso = `${dateKey.slice(0, 4)}-${dateKey.slice(4, 6)}-${dateKey.slice(6, 8)}T00:00:00Z`;
  const guess = new Date(Date.parse(iso) + minutes * 60_000);
  const local = getLocalNow(guess);
  const offset = local.seconds / 60 - (minutes % 1440) + (local.dateKey > dateKey ? 1440 : 0);
  return new Date(guess.getTime() - offset * 60_000);
}

test('el horario cubre todos los días sin huecos y todas las líneas circulan', () => {
  for (let d = TIMETABLE.validFrom; d <= TIMETABLE.validTo; d = addDays(d, 1)) {
    const lines = new Set(getTripsForDate(d).map((t) => t.pattern.line));
    assert.equal(lines.size, 6, `Faltan líneas el ${d}`);
  }
});

test('cada parada tiene línea, coordenadas en la costa de Alicante y zona', () => {
  assert.equal(STATIONS.length, Object.keys(TIMETABLE.stops).length);
  for (const s of STATIONS) {
    const { lat, lng } = TIMETABLE.stops[s.id];
    assert.ok(s.lines.length > 0, s.id);
    assert.ok(lat > 38.3 && lat < 38.9 && lng > -0.6 && lng < 0.2, s.id);
    assert.match(s.zone, /^[ABC]/);
  }
});

test('la hora se calcula en Alicante aunque el dispositivo use otra zona', () => {
  assert.deepEqual(getLocalNow(new Date('2027-01-15T23:30:00Z')), { dateKey: '20270116', seconds: 1800 });
  assert.deepEqual(getLocalNow(new Date('2027-07-15T10:00:05Z')), { dateKey: '20270715', seconds: 43205 });
});

test('las próximas salidas van ordenadas y coinciden con el horario del día', () => {
  const upcoming = getUpcomingDepartures('ALL', 'costablanca', 1, at(day, 600), 8);
  const table = getDayDepartures('ALL', 'costablanca', 1, day).filter((d) => d.minutes >= 600);
  assert.equal(upcoming.length, 8);
  assert.deepEqual(
    upcoming.map((d) => d.departureTime),
    table.slice(0, 8).map((d) => formatMinutesToHHMM(d.minutes))
  );
});

test('pasada la medianoche siguen apareciendo los últimos trenes del día anterior', () => {
  const late = getDayDepartures('L3', 'costablanca', 0, day).filter((d) => d.minutes >= 1440);
  assert.ok(late.length > 0, 'El horario debería tener trenes de madrugada');
  const next = addDays(day, 1);
  const [first] = getUpcomingDepartures('L3', 'costablanca', 0, at(next, 0), 1);
  assert.equal(first.departureTime, formatMinutesToHHMM(late[0].minutes));
  assert.equal(first.isTomorrow, false);
});

test('acabado el servicio se ofrece el primer tren del día siguiente', () => {
  const last = getDayDepartures('L2', 'universitat', 1, day).at(-1)!;
  const [next] = getUpcomingDepartures('L2', 'universitat', 1, at(day, last.minutes + 5), 1);
  const [tomorrow] = getDayDepartures('L2', 'universitat', 1, addDays(day, 1));
  assert.equal(next.isTomorrow, true);
  assert.equal(next.departureTime, formatMinutesToHHMM(tomorrow.minutes));
});

test('distingue final de línea y bucle de sentido único', () => {
  assert.equal(getBoardingStatus('L3', 'el-campello', 0), 'terminus');
  assert.equal(getBoardingStatus('L4', 'londres', 0), 'ok');
  assert.equal(getBoardingStatus('L4', 'londres', 1), 'one-way');
  assert.equal(getBoardingStatus('L4', 'instituto', 0), 'one-way');
  assert.equal(getDayDepartures('L4', 'londres', 1, day).length, 0);
});

test('el recorrido muestra las horas del tren elegido', () => {
  const [dep] = getUpcomingDepartures('L3', 'costablanca', 1, at(day, 720), 1);
  const stops = getRouteStops('L3', 'costablanca', 1, dep.trip);
  assert.equal(stops.find((s) => s.status === 'current')?.time, dep.departureTime);
  assert.equal(stops.at(-1)?.stopId, 'luceros');
});

test('los recorridos principales van de cabecera a cabecera', () => {
  for (const line of Object.values(TRAM_LINES)) {
    assert.equal(line.patterns[0].stops[0], line.originId);
    assert.equal(line.patterns[1].stops.at(-1), line.originId);
  }
});

test('los tiempos restantes nunca se redondean al alza', () => {
  assert.equal(formatCountdown(10), 'Ahora');
  assert.equal(formatCountdown(45), '< 1 min');
  assert.equal(formatCountdown(125), '2 min 05 s');
  assert.equal(formatCountdown(3720), '1 h 02 min');
  assert.equal(formatShortEta(179), '2 min');
  assert.equal(formatMinutesToHHMM(1450), '00:10');
});

test('la búsqueda ignora acentos y admite alias', () => {
  assert.equal(filterStations('denia')[0].id, 'denia');
  assert.equal(filterStations('costablanca')[0].id, 'costablanca');
  assert.equal(filterStations('UA')[0].id, 'universitat');
  assert.ok(filterStations('', 'L9').every((s) => s.lines.includes('L9')));
});

test('los favoritos guardados se validan', () => {
  assert.deepEqual(parseFavorites('no-json'), []);
  assert.deepEqual(parseFavorites('[null,{"stopId":"luceros","lineId":"L9","direction":0}]'), []);
  const fav = { stopId: 'costablanca', lineId: 'L3' as const, direction: 0 as const };
  assert.deepEqual(parseFavorites(JSON.stringify([fav])), [fav]);
  assert.deepEqual(toggleFavorite([fav], fav), []);
  assert.deepEqual(toggleFavorite([], fav), [fav]);
});
