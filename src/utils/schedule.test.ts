import test from 'node:test';
import assert from 'node:assert/strict';
import {
  filterStations,
  formatCountdown,
  formatMinutesToHHMM,
  generateDeparturesForStop,
  getCombinedDeparturesForStop,
  getDayType,
  getLineStopsWindow,
  getStopOffsetMinutes,
  getUpcomingDepartures,
  isTerminusForDirection,
  parseFavorites,
  toggleFavorite,
} from './schedule';

test('getDayType identifies laborable, sabado, and festivo correctly', () => {
  assert.equal(getDayType(new Date(2026, 3, 15, 10, 0)), 'laborable'); // Wednesday
  assert.equal(getDayType(new Date(2026, 3, 18, 10, 0)), 'sabado'); // Saturday
  assert.equal(getDayType(new Date(2026, 3, 19, 10, 0)), 'festivo'); // Sunday
  assert.equal(getDayType(new Date(2026, 5, 24, 10, 0)), 'festivo'); // San Juan
});

test('Costablanca L3 stop offset matches both directions accurately', () => {
  assert.equal(getStopOffsetMinutes('L3', 'costablanca', 0), 18); // from Luceros
  assert.equal(getStopOffsetMinutes('L3', 'costablanca', 1), 14); // from El Campello (32 - 18)
  assert.equal(getStopOffsetMinutes('L1', 'costablanca', 0), null); // L1 does not stop there
});

test('formatMinutesToHHMM handles wrap-around past midnight', () => {
  assert.equal(formatMinutesToHHMM(360), '06:00');
  assert.equal(formatMinutesToHHMM(1439), '23:59');
  assert.equal(formatMinutesToHHMM(1445), '00:05');
});

test('formatCountdown returns crisp Spanish labels', () => {
  assert.equal(formatCountdown(0), 'Ahora');
  assert.equal(formatCountdown(18), 'Ahora');
  assert.equal(formatCountdown(45), '< 1 min');
  assert.equal(formatCountdown(252), '4 min 12 s');
  assert.equal(formatCountdown(4080), '1 h 08 min');
});

test('generateDeparturesForStop emits strictly ascending times for Costablanca L3', () => {
  const deps = generateDeparturesForStop('L3', 'costablanca', 0, 'laborable');
  assert.ok(deps.length > 30);
  for (let i = 1; i < deps.length; i++) {
    assert.ok(deps[i] > deps[i - 1], `Expected ${deps[i]} > ${deps[i - 1]}`);
  }
  // First departure from Luceros is 06:04 (364) + 18 min = 06:22 (382)
  assert.equal(deps[0], 382);
});

test('getUpcomingDepartures returns next trams sorted by arrival time', () => {
  const now = new Date(2026, 3, 15, 10, 0, 0); // Wednesday 10:00
  const next = getUpcomingDepartures('L3', 'costablanca', 0, now, 5, 'laborable');
  assert.equal(next.length, 5);
  assert.equal(next[0].destination, 'El Campello');
  for (let i = 1; i < next.length; i++) {
    assert.ok(next[i].secondsRemaining >= next[i - 1].secondsRemaining);
  }
  assert.ok(next[0].secondsRemaining >= 0 && next[0].secondsRemaining <= 1200);
  assert.equal(next[0].isArrivingNow, true);
});

test('getUpcomingDepartures wraps to next morning late at night', () => {
  const lateNight = new Date(2026, 3, 15, 23, 55, 0);
  const next = getUpcomingDepartures('L3', 'costablanca', 0, lateNight, 3, 'laborable');
  assert.equal(next.length, 3);
  assert.equal(next[0].isTomorrow, true);
  assert.equal(next[0].departureTime, '06:22');
});

test('getUpcomingDepartures returns empty list at final terminus for that direction', () => {
  assert.equal(isTerminusForDirection('L3', 'el-campello', 0), true);
  assert.equal(isTerminusForDirection('L3', 'luceros', 1), true);
  const now = new Date(2026, 3, 15, 10, 0, 0);
  assert.equal(getUpcomingDepartures('L3', 'el-campello', 0, now, 3).length, 0);
});

test('getCombinedDeparturesForStop merges multi-line hub Lucentum in chronological order', () => {
  const now = new Date(2026, 3, 15, 12, 0, 0);
  const combined = getCombinedDeparturesForStop('lucentum', 0, now, 10, 'laborable');
  assert.equal(combined.length, 10);
  const linesSeen = new Set(combined.map((d) => d.lineId));
  assert.ok(linesSeen.size >= 3);
  for (let i = 1; i < combined.length; i++) {
    assert.ok(combined[i].secondsRemaining >= combined[i - 1].secondsRemaining);
  }
});

test('filterStations matches ignoring accents and supports aliases and line filters', () => {
  const denia = filterStations('denia');
  assert.equal(denia[0].name, 'Dénia');
  assert.ok(denia.some((s) => s.id === 'la-xara'));

  const coruna = filterStations('coruna', 'L4');
  assert.equal(coruna.length, 1);
  assert.equal(coruna[0].id, 'plaza-de-la-coruna');

  const none = filterStations('costablanca', 'L2');
  assert.equal(none.length, 0);
});

test('getLineStopsWindow marks past, current, and upcoming stops accurately', () => {
  const win = getLineStopsWindow('L3', 'costablanca', 0);
  assert.equal(win.orderedStops[win.index].stopId, 'costablanca');
  assert.equal(win.orderedStops[win.index].status, 'current');
  assert.equal(win.orderedStops[win.index].offsetFromCurrent, 0);
  assert.equal(win.orderedStops[0].status, 'past');
  assert.equal(win.orderedStops[win.orderedStops.length - 1].status, 'upcoming');
});

test('favorites parsing and toggling handle invalid JSON safely', () => {
  assert.deepEqual(parseFavorites('{bad-json'), []);
  const fav = { stopId: 'costablanca', lineId: 'L3' as const, direction: 0 as const };
  const added = toggleFavorite([], fav);
  assert.equal(added.length, 1);
  assert.deepEqual(parseFavorites(JSON.stringify(added)), added);
  const removed = toggleFavorite(added, fav);
  assert.equal(removed.length, 0);
});
