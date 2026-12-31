import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateFares,
  decodeRouteHash,
  encodeRouteHash,
  findBestRoute,
  findNearestStations,
  formatDistance,
  getReachability,
  haversineDistanceKm,
  parseCustomScheduleOverrides,
} from './transitFeatures';
import { getUpcomingDepartures } from './schedule';

test('GPS nearest station returns Costablanca when near Playa Muchavista / Costablanca', () => {
  const nearest = findNearestStations(38.3815, -0.4178, 3);
  assert.equal(nearest[0].station.id, 'costablanca');
  assert.ok(nearest[0].distanceKm < 0.1);
  assert.equal(nearest[0].walkMinutes, 1);
  assert.ok(formatDistance(0.35).includes('m'));
  assert.ok(formatDistance(2.4).includes('km'));
});

test('Haversine distance between Luceros and Costablanca is ~7.5 km', () => {
  const km = haversineDistanceKm(38.3461, -0.4908, 38.3812, -0.4176);
  assert.ok(km > 6.5 && km < 8.5, `Expected ~7.5km, got ${km}`);
});

test('URL hash encode and decode round-trip correctly', () => {
  const h1 = encodeRouteHash('costablanca', 'L3', 1);
  assert.equal(h1, '#costablanca/L3/luceros');
  assert.deepEqual(decodeRouteHash(h1), {
    stopId: 'costablanca',
    lineSelection: 'L3',
    direction: 1,
  });

  const h2 = encodeRouteHash('luceros', 'ALL', 0);
  assert.deepEqual(decodeRouteHash(h2), {
    stopId: 'luceros',
    lineSelection: 'ALL',
    direction: 0,
  });

  assert.equal(decodeRouteHash('#parada-inexistente/L3/0'), null);
});

test('Route planner finds direct L3 route and multi-line transfer Costablanca -> Universitat', () => {
  const direct = findBestRoute('costablanca', 'el-campello');
  assert.ok(direct);
  assert.equal(direct.transfers, 0);
  assert.equal(direct.legs[0].lineId, 'L3');
  assert.equal(direct.totalMinutes, 14);
  assert.deepEqual(direct.zonesCrossed, ['A']);

  const withTransfer = findBestRoute('costablanca', 'universitat');
  assert.ok(withTransfer);
  assert.equal(withTransfer.transfers, 1);
  assert.equal(withTransfer.legs.length, 2);
  assert.equal(withTransfer.legs[0].lineId, 'L3');
  assert.equal(withTransfer.legs[1].lineId, 'L2');
  assert.ok(withTransfer.totalMinutes > 35);

  const interZone = findBestRoute('luceros', 'calp');
  assert.ok(interZone);
  assert.equal(interZone.zoneCount, 3);
  assert.ok(interZone.transfers >= 1);
});

test('Fare calculator returns increasing prices across 1, 2, and 3 zones', () => {
  const z1 = calculateFares(1);
  const z2 = calculateFares(2);
  const z3 = calculateFares(3);
  assert.ok(z1[0].priceEur < z2[0].priceEur);
  assert.ok(z2[0].priceEur < z3[0].priceEur);
});

test('Walk-time reachability classifies reachable, hurry, and missed accurately', () => {
  assert.equal(getReachability(600, 5), 'reachable'); // 5 min spare
  assert.equal(getReachability(360, 5), 'hurry');     // 1 min spare
  assert.equal(getReachability(240, 5), 'missed');    // -1 min
});

test('Verano Tramnochador extends L3 departures past midnight', () => {
  const late = new Date(2026, 6, 17, 23, 50, 0);
  const normal = getUpcomingDepartures('L3', 'costablanca', 0, late, 2, 'laborable', 'normal');
  const verano = getUpcomingDepartures('L3', 'costablanca', 0, late, 2, 'laborable', 'verano');
  assert.equal(normal[0].departureTime, '06:22');
  assert.equal(verano[0].isTramnochador, true);
});

test('Custom JSON schedule import validates and overrides departure times', () => {
  const bad = parseCustomScheduleOverrides('not-json');
  assert.equal(bad.ok, false);

  const empty = parseCustomScheduleOverrides('{"L99": {}}');
  assert.equal(empty.ok, false);

  const good = parseCustomScheduleOverrides(
    JSON.stringify({
      L3: {
        laborable: {
          outbound: [{ startMinutes: 600, endMinutes: 660, everyMinutes: 15 }],
        },
      },
    })
  );
  assert.equal(good.ok, true);
  if (good.ok) {
    const now = new Date(2026, 3, 15, 10, 0, 0);
    const deps = getUpcomingDepartures('L3', 'costablanca', 0, now, 2, 'laborable', 'normal', good.data);
    assert.equal(deps[0].departureTime, '10:18'); // 600 + 18 min offset
  }
});
