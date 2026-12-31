// Convierte el GTFS oficial de FGV (TRAM d'Alacant) en src/data/timetable.json.
// Uso: node scripts/update-timetable.mjs [ruta-a-un-zip-local]
// Si algo no cuadra termina con error y NO toca el fichero existente.
import { readFileSync, writeFileSync } from 'node:fs';
import { inflateRawSync } from 'node:zlib';

const FEED_URL = 'https://www.tramalacant.es/google_transit_feed/google_transit.zip';
const OUT = new URL('../src/data/timetable.json', import.meta.url);

// Identificador de FGV -> identificador estable de la app (se usa en enlaces y favoritos).
const STOP_IDS = {
  2: 'luceros', 3: 'mercado', 4: 'marq-castillo', 5: 'sangueta', 6: 'la-isleta', 7: 'albufereta',
  8: 'lucentum', 9: 'condomina', 51: 'campo-de-golf', 10: 'costablanca', 11: 'carrabiners',
  12: 'muchavista', 13: 'les-llances', 14: 'fabraquer', 15: 'salesians', 16: 'pla-barraques',
  17: 'el-campello', 19: 'poble-espanyol', 20: 'amerador', 21: 'coveta-fuma', 22: 'cala-piteres',
  25: 'venta-lanuza', 26: 'paradis', 27: 'vila-joiosa', 28: 'creueta', 29: 'costera-pastor',
  30: 'hospital-vila', 31: 'cala-finestrat', 32: 'terra-mitica', 33: 'benidorm',
  125: 'benidorm-intermodal', 35: 'cami-coves', 36: 'alfas-del-pi', 37: 'el-albir', 38: 'altea',
  39: 'garganes', 40: 'cap-negret', 41: 'olla-de-altea', 42: 'calp', 44: 'benissa', 45: 'teulada',
  46: 'gata-de-gorgos', 47: 'la-xara', 48: 'pedrera-vessanes', 49: 'bosc-de-diana', 50: 'denia',
  101: 'puerta-del-mar', 102: 'la-marina', 103: 'miriam-blasco', 104: 'sergio-cardell',
  105: 'tridente', 106: 'av-naciones', 107: 'cabo-huertas', 108: 'av-benidorm', 109: 'londres',
  110: 'plaza-de-la-coruna', 111: 'instituto', 112: 'paises-escandinavos', 113: 'holanda',
  114: 'goteta-plaza-mar-2', 115: 'bulevar-del-pla', 116: 'garbinet', 117: 'hospital',
  118: 'maestro-alonso', 119: 'pintor-gaston-castello', 120: 'virgen-del-remedio',
  121: 'ciudad-jardin', 122: 'santa-isabel', 123: 'universitat', 124: 'san-vicent-del-raspeig',
};
const LINES = ['L1', 'L2', 'L3', 'L4', 'L5', 'L9'];
// Paradas que marcan el sentido «hacia Alicante / hacia Benidorm» (1) según la línea.
const INBOUND_ENDS = {
  L1: ['luceros', 'mercado'], L2: ['luceros', 'mercado'], L3: ['luceros', 'mercado'],
  L4: ['luceros', 'mercado'], L5: ['puerta-del-mar', 'la-marina', 'sangueta'], L9: ['benidorm'],
};

function check(condition, message) {
  if (!condition) throw new Error(message);
}

function unzip(buf) {
  let eocd = buf.length - 22;
  while (eocd >= 0 && buf.readUInt32LE(eocd) !== 0x06054b50) eocd--;
  check(eocd >= 0, 'La descarga no es un ZIP válido');
  const files = {};
  let p = buf.readUInt32LE(eocd + 16);
  for (let i = buf.readUInt16LE(eocd + 10); i > 0; i--) {
    const method = buf.readUInt16LE(p + 10);
    const size = buf.readUInt32LE(p + 20);
    const nameLen = buf.readUInt16LE(p + 28);
    const local = buf.readUInt32LE(p + 42);
    const name = buf.toString('utf8', p + 46, p + 46 + nameLen);
    const start = local + 30 + buf.readUInt16LE(local + 26) + buf.readUInt16LE(local + 28);
    const data = buf.subarray(start, start + size);
    files[name] = (method === 8 ? inflateRawSync(data) : data).toString('utf8');
    p += 46 + nameLen + buf.readUInt16LE(p + 30) + buf.readUInt16LE(p + 32);
  }
  return files;
}

function parseCsv(text, name) {
  check(text, `Falta ${name} en el GTFS`);
  const split = (line) =>
    (line.match(/("([^"]|"")*"|[^,]*)(,|$)/g) ?? []).map((c) =>
      c.replace(/,$/, '').trim().replace(/^"|"$/g, '').replace(/""/g, '"')
    );
  const [head, ...rows] = text.replace(/^\uFEFF/, '').split(/\r?\n/).filter((l) => l.trim());
  const keys = split(head);
  return rows.map((r) => {
    const cells = split(r);
    return Object.fromEntries(keys.map((k, i) => [k, cells[i] ?? '']));
  });
}

const toMinutes = (t) => {
  const [h, m] = t.split(':').map(Number);
  check(Number.isInteger(h) && Number.isInteger(m), `Hora no válida: ${t}`);
  return h * 60 + m;
};
const dayKey = (d) => d.toISOString().slice(0, 10).replaceAll('-', '');
const madridToday = () =>
  new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Madrid' }).format(new Date()).replaceAll('-', '');

async function loadFeed() {
  if (process.argv[2]) return readFileSync(process.argv[2]);
  const res = await fetch(FEED_URL, { signal: AbortSignal.timeout(60_000) });
  check(res.ok, `FGV respondió ${res.status}`);
  return Buffer.from(await res.arrayBuffer());
}

const files = unzip(await loadFeed());
const csv = (n) => parseCsv(files[`${n}.txt`], `${n}.txt`);

const routes = Object.fromEntries(csv('routes').map((r) => [r.route_id, `L${r.route_short_name}`]));

const stops = {};
for (const s of csv('stops')) {
  const id = STOP_IDS[s.stop_id];
  check(id, `Parada nueva sin dar de alta: ${s.stop_id} ${s.stop_name}`);
  stops[id] = {
    lat: Number(Number(s.stop_lat).toFixed(5)),
    lng: Number(Number(s.stop_lon).toFixed(5)),
    zones: s.zone_id.split(/\s+/),
  };
}

// Calendario: fecha -> servicios activos (base semanal + excepciones).
const active = new Map();
const setDay = (date, service, on) => {
  if (!active.has(date)) active.set(date, new Set());
  if (on) active.get(date).add(service);
  else active.get(date).delete(service);
};
const WEEK = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
for (const c of files['calendar.txt'] ? csv('calendar') : []) {
  if (!WEEK.some((w) => c[w] === '1')) continue;
  const at = (s) => new Date(Date.UTC(+s.slice(0, 4), +s.slice(4, 6) - 1, +s.slice(6, 8)));
  for (let d = at(c.start_date); d <= at(c.end_date); d.setUTCDate(d.getUTCDate() + 1)) {
    if (c[WEEK[d.getUTCDay()]] === '1') setDay(dayKey(d), c.service_id, true);
  }
}
for (const c of csv('calendar_dates')) setDay(c.date, c.service_id, c.exception_type === '1');

const byTrip = new Map();
for (const s of csv('stop_times')) {
  if (!byTrip.has(s.trip_id)) byTrip.set(s.trip_id, []);
  byTrip.get(s.trip_id).push([Number(s.stop_sequence), STOP_IDS[s.stop_id], toMinutes(s.departure_time)]);
}

// Recorridos = línea + sentido + paradas + minutos desde la salida.
const patterns = [];
const patternIndex = new Map();
const services = {};
for (const t of csv('trips')) {
  const line = routes[t.route_id];
  check(LINES.includes(line), `Línea desconocida: ${t.route_id}`);
  const rows = (byTrip.get(t.trip_id) ?? []).sort((a, b) => a[0] - b[0]);
  check(rows.length > 1, `Viaje sin paradas: ${t.trip_id}`);
  const ids = rows.map((r) => r[1]);
  const offsets = rows.map((r) => r[2] - rows[0][2]);
  check(ids.every(Boolean), `Parada desconocida en el viaje ${t.trip_id}`);
  check(offsets.every((o, i) => i === 0 || o >= offsets[i - 1]), `Horas desordenadas: ${t.trip_id}`);

  // Errata del GTFS: algunos L9 hacia Dénia traen Bosc de Diana antes que Pedrera-Vessanes.
  const xara = ids.indexOf('la-xara');
  if (xara >= 0 && ids[xara + 1] === 'bosc-de-diana' && ids[xara + 2] === 'pedrera-vessanes') {
    [ids[xara + 1], ids[xara + 2]] = [ids[xara + 2], ids[xara + 1]];
  }

  const last = ids[ids.length - 1];
  const direction =
    INBOUND_ENDS[line].includes(last) ||
    (line === 'L1' && ids.indexOf('terra-mitica') >= 0 && last === 'el-campello')
      ? 1
      : 0;
  const key = JSON.stringify([line, direction, ids, offsets]);
  if (!patternIndex.has(key)) {
    patternIndex.set(key, patterns.length);
    patterns.push({ line, direction, stops: ids, offsets });
  }
  const p = patternIndex.get(key);
  ((services[t.service_id] ??= {})[p] ??= []).push(rows[0][2]);
}
for (const s of Object.values(services)) for (const k of Object.keys(s)) s[k].sort((a, b) => a - b);

// Se guarda desde ayer (los trenes de madrugada pertenecen al día anterior).
const today = madridToday();
const yesterday = dayKey(new Date(Date.UTC(+today.slice(0, 4), +today.slice(4, 6) - 1, +today.slice(6, 8) - 1)));
const calendar = {};
for (const [date, set] of [...active].sort(([a], [b]) => (a < b ? -1 : 1))) {
  if (date >= yesterday && set.size) calendar[date] = [...set];
}
const used = new Set(Object.values(calendar).flat());
for (const id of Object.keys(services)) if (!used.has(id)) delete services[id];

// Controles de cordura: mejor no publicar que publicar un horario roto.
const dates = Object.keys(calendar);
check(calendar[today], 'El GTFS no cubre el día de hoy');
check(dates.length >= 7, `El GTFS solo cubre ${dates.length} días`);
for (const date of dates) {
  const trips = calendar[date].flatMap((id) => Object.entries(services[id] ?? {}));
  const perLine = Object.fromEntries(LINES.map((l) => [l, 0]));
  for (const [p, starts] of trips) perLine[patterns[p].line] += starts.length;
  const total = Object.values(perLine).reduce((a, b) => a + b, 0);
  check(total >= 150 && total <= 1500, `Número de viajes sospechoso el ${date}: ${total}`);
}

for (const line of LINES) {
  for (const d of [0, 1]) {
    check(patterns.some((p) => p.line === line && p.direction === d), `${line} sin trenes en sentido ${d}`);
  }
}
for (const id of Object.values(STOP_IDS)) check(stops[id], `Falta la parada ${id}`);

const out = {
  source: FEED_URL,
  checkedAt: today,
  validFrom: dates[0],
  validTo: dates[dates.length - 1],
  stops,
  patterns,
  services,
  calendar,
};
writeFileSync(OUT, JSON.stringify(out) + '\n');
console.log(`Horario actualizado: ${dates.length} días (${dates[0]} a ${dates.at(-1)}), ${patterns.length} recorridos.`);
