import test from 'node:test';
import assert from 'node:assert/strict';
import { TIMETABLE } from '../data/tramNetwork';
import { addDays } from './schedule';
import {
  decodeRouteHash,
  encodeRouteHash,
  findNearestStations,
  getFares,
  getJourneyZones,
  getReachability,
  planJourneys,
} from './transitFeatures';

const day = addDays(TIMETABLE.validFrom, 2);

test('la parada más cercana usa las coordenadas reales', () => {
  // Plaza de los Luceros y Universidad de Alicante
  assert.equal(findNearestStations(38.3459, -0.4906, 1)[0].station.id, 'luceros');
  assert.equal(findNearestStations(38.3868, -0.5112, 1)[0].station.id, 'universitat');
});

test('los enlaces compartidos se codifican y se leen', () => {
  assert.equal(encodeRouteHash('costablanca', 'L3', 1), '#costablanca/L3/luceros');
  assert.deepEqual(decodeRouteHash('#costablanca/L3/luceros'), {
    stopId: 'costablanca', lineSelection: 'L3', direction: 1,
  });
  assert.deepEqual(decodeRouteHash('#luceros/ALL/norte'), {
    stopId: 'luceros', lineSelection: 'ALL', direction: 0,
  });
  assert.equal(decodeRouteHash('#parada-inexistente/L3/0'), null);
  assert.equal(decodeRouteHash('#%E0%A4%A'), null);
});

test('un viaje directo no lleva transbordos y sale después de la hora pedida', () => {
  const journeys = planJourneys('costablanca', 'luceros', day, 600);
  assert.equal(journeys.length, 4);
  for (const j of journeys) {
    assert.equal(j.transfers, 0);
    assert.ok(j.departure >= 600 && j.arrival > j.departure);
  }
});

test('el transbordo a la Universitat se hace en MARQ-Castillo con margen real', () => {
  const [j] = planJourneys('costablanca', 'universitat', day, 600);
  assert.deepEqual(j.legs.map((l) => l.stopIds[0]), ['costablanca', 'marq-castillo']);
  assert.equal(j.legs[1].lineId, 'L2');
  assert.ok(j.legs[1].departure - j.legs[0].arrival >= 2);
});

test('desde el bucle de San Juan se vuelve a Alicante por Plaza La Coruña', () => {
  const [j] = planJourneys('londres', 'luceros', day, 600);
  assert.equal(j.legs[1].stopIds[0], 'plaza-de-la-coruna');
});

test('ningún viaje propuesto es peor que otro en todo', () => {
  const js = planJourneys('la-marina', 'denia', day, 480);
  assert.ok(js.length > 0);
  for (let i = 1; i < js.length; i++) assert.ok(js[i].arrival >= js[i - 1].arrival || js[i].transfers < js[i - 1].transfers);
});

test('zonas según el plano oficial, con las franjas T1 y T2', () => {
  assert.deepEqual(getJourneyZones('luceros', 'venta-lanuza'), { label: 'A', fare: 'A' });
  assert.deepEqual(getJourneyZones('el-campello', 'vila-joiosa'), { label: 'T1', fare: 1 });
  assert.deepEqual(getJourneyZones('luceros', 'benidorm'), { label: 'AB', fare: 2 });
  assert.deepEqual(getJourneyZones('altea', 'calp'), { label: 'T2', fare: 1 });
  assert.deepEqual(getJourneyZones('denia', 'luceros'), { label: 'ABC', fare: 3 });
});

test('la reducción de los bonos solo se aplica en sus fechas', () => {
  const price = (date: string) => getFares('A', date).find((f) => f.id === 'mobilis10');
  assert.equal(price('20261231')?.reducedEur, undefined);
  assert.equal(price('20270101')?.reducedEur, 5.4);
  assert.equal(price('20270630')?.reducedEur, 5.4);
  assert.equal(price('20270701')?.reducedEur, undefined);
});

test('la caminata decide si se llega', () => {
  assert.equal(getReachability(600, 5), 'reachable');
  assert.equal(getReachability(360, 5), 'hurry');
  assert.equal(getReachability(240, 5), 'missed');
});
