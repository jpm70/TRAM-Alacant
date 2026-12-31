import timetable from './timetable.json';

export type LineId = 'L1' | 'L2' | 'L3' | 'L4' | 'L5' | 'L9';

/** 0 = ida (desde Alicante; en L9, desde Benidorm) · 1 = vuelta */
export type Direction = 0 | 1;

/** Recorrido real de FGV: paradas y minutos transcurridos desde la salida. */
export interface TripPattern {
  line: LineId;
  direction: Direction;
  stops: string[];
  offsets: number[];
}

export interface Timetable {
  source: string;
  /** Fecha (AAAAMMDD) en que se descargó el horario de FGV. */
  checkedAt: string;
  validFrom: string;
  validTo: string;
  stops: Record<string, { lat: number; lng: number; zones: string[] }>;
  patterns: TripPattern[];
  /** servicio -> índice de recorrido -> minutos de salida desde medianoche */
  services: Record<string, Record<string, number[]>>;
  calendar: Record<string, string[]>;
}

/** Generado desde el GTFS oficial por scripts/update-timetable.mjs. No editar a mano. */
export const TIMETABLE = timetable as unknown as Timetable;

export interface TramLine {
  id: LineId;
  shortName: string;
  color: string;
  textColor: string;
  originId: string;
  originName: string;
  destinationId: string;
  destinationName: string;
  zoneInfo: string;
  notes: string;
  /** Recorrido más habitual en cada sentido: [ida, vuelta] */
  patterns: [TripPattern, TripPattern];
}

export interface TramStation {
  id: string;
  name: string;
  municipality: string;
  /** Texto de zona tarifaria, p. ej. «A» o «B/T1» */
  zone: string;
  lines: LineId[];
  aliases?: string[];
}

export const LINE_ORDER: LineId[] = ['L1', 'L2', 'L3', 'L4', 'L5', 'L9'];

const STATION_INFO: Array<Omit<TramStation, 'zone' | 'lines'>> = [
  // Trunk & Alicante Centro
  { id: 'luceros', name: 'Luceros', municipality: 'Alicante', aliases: ['estels', 'centro'] },
  { id: 'mercado', name: 'Mercado', municipality: 'Alicante', aliases: ['mercat', 'rambla'] },
  { id: 'marq-castillo', name: 'MARQ-Castillo', municipality: 'Alicante', aliases: ['marq', 'castillo', 'santa barbara'] },
  { id: 'puerta-del-mar', name: 'Puerta del Mar', municipality: 'Alicante', aliases: ['porta del mar', 'postiguet', 'playa'] },
  { id: 'la-marina', name: 'La Marina', municipality: 'Alicante', aliases: ['marina', 'puerto'] },
  { id: 'sangueta', name: 'Sangueta', municipality: 'Alicante' },
  { id: 'la-isleta', name: 'La Isleta', municipality: 'Alicante', aliases: ['isleta', 'albufera'] },
  { id: 'albufereta', name: 'Albufereta', municipality: 'Alicante' },
  { id: 'lucentum', name: 'Lucentum', municipality: 'Alicante', aliases: ['intercambiador'] },

  // L3 corridor to El Campello
  { id: 'condomina', name: 'Condomina', municipality: 'Alicante', aliases: ['la condomina'] },
  { id: 'campo-de-golf', name: 'Campo de Golf', municipality: 'Alicante', aliases: ['golf'] },
  { id: 'costablanca', name: 'Costa Blanca', municipality: 'Alicante', aliases: ['costablanca', 'playa san juan'] },
  { id: 'carrabiners', name: 'Carrabiners', municipality: 'El Campello' },
  { id: 'muchavista', name: 'Muchavista', municipality: 'El Campello', aliases: ['playa muchavista'] },
  { id: 'les-llances', name: 'Les Llances', municipality: 'El Campello', aliases: ['lances'] },
  { id: 'fabraquer', name: 'Fabraquer', municipality: 'El Campello' },
  { id: 'salesians', name: 'Salesians', municipality: 'El Campello', aliases: ['salesianos'] },
  { id: 'pla-barraques', name: 'Pla Barraques', municipality: 'El Campello' },
  { id: 'el-campello', name: 'El Campello', municipality: 'El Campello', aliases: ['campello'] },

  // L4 & L5 Playa de San Juan branch
  { id: 'miriam-blasco', name: 'Miriam Blasco', municipality: 'Alicante' },
  { id: 'sergio-cardell', name: 'Sergio Cardell', municipality: 'Alicante' },
  { id: 'tridente', name: 'Tridente', municipality: 'Alicante' },
  { id: 'av-naciones', name: 'Av. Naciones', municipality: 'Alicante', aliases: ['naciones'] },
  { id: 'cabo-huertas', name: 'Cabo Huertas', municipality: 'Alicante', aliases: ['cabo de las huertas'] },
  { id: 'av-benidorm', name: 'Av. Benidorm', municipality: 'Alicante' },
  { id: 'londres', name: 'Londres', municipality: 'Alicante' },
  { id: 'plaza-de-la-coruna', name: 'Plaza de La Coruña', municipality: 'Alicante', aliases: ['coruna', 'playa san juan'] },
  { id: 'instituto', name: 'Instituto', municipality: 'Alicante' },
  { id: 'paises-escandinavos', name: 'Países Escandinavos', municipality: 'Alicante' },
  { id: 'holanda', name: 'Holanda', municipality: 'Alicante' },

  // L2 San Vicent del Raspeig
  { id: 'goteta-plaza-mar-2', name: 'Goteta-Plaza Mar 2', municipality: 'Alicante', aliases: ['plaza mar', 'goteta'] },
  { id: 'bulevar-del-pla', name: 'Bulevar del Pla', municipality: 'Alicante', aliases: ['pla'] },
  { id: 'garbinet', name: 'Garbinet', municipality: 'Alicante' },
  { id: 'hospital', name: 'Hospital', municipality: 'Alicante', aliases: ['hospital general'] },
  { id: 'maestro-alonso', name: 'Maestro Alonso', municipality: 'Alicante' },
  { id: 'pintor-gaston-castello', name: 'Pintor Gastón Castelló', municipality: 'Alicante', aliases: ['gaston castello'] },
  { id: 'virgen-del-remedio', name: 'Virgen del Remedio', municipality: 'Alicante' },
  { id: 'ciudad-jardin', name: 'Ciudad Jardín', municipality: 'Alicante' },
  { id: 'santa-isabel', name: 'Santa Isabel', municipality: 'San Vicent del Raspeig' },
  { id: 'universitat', name: 'Universitat', municipality: 'San Vicent del Raspeig', aliases: ['ua', 'universidad'] },
  { id: 'san-vicent-del-raspeig', name: 'San Vicent del Raspeig', municipality: 'San Vicent del Raspeig', aliases: ['san vicente', 'sant vicent'] },

  // L1 to Benidorm
  { id: 'poble-espanyol', name: 'Poble Espanyol', municipality: 'El Campello' },
  { id: 'amerador', name: 'Amerador', municipality: 'El Campello' },
  { id: 'coveta-fuma', name: 'Coveta Fumà', municipality: 'El Campello' },
  { id: 'cala-piteres', name: 'Cala Piteres', municipality: 'El Campello' },
  { id: 'venta-lanuza', name: 'Venta Lanuza', municipality: 'El Campello' },
  { id: 'paradis', name: 'Paradís', municipality: 'La Vila Joiosa' },
  { id: 'vila-joiosa', name: 'La Vila Joiosa', municipality: 'La Vila Joiosa', aliases: ['villajoyosa'] },
  { id: 'creueta', name: 'Creueta', municipality: 'La Vila Joiosa' },
  { id: 'costera-pastor', name: 'Costera Pastor', municipality: 'La Vila Joiosa' },
  { id: 'hospital-vila', name: 'Hospital Vila', municipality: 'La Vila Joiosa' },
  { id: 'cala-finestrat', name: 'Cala Finestrat', municipality: 'Finestrat' },
  { id: 'terra-mitica', name: 'Terra Mítica', municipality: 'Benidorm' },
  { id: 'benidorm-intermodal', name: 'Benidorm Intermodal', municipality: 'Benidorm', aliases: ['estacion autobuses'] },
  { id: 'benidorm', name: 'Benidorm', municipality: 'Benidorm' },

  // L9 Benidorm to Dénia
  { id: 'cami-coves', name: 'Camí Coves', municipality: 'Benidorm' },
  { id: 'alfas-del-pi', name: "L'Alfàs del Pi", municipality: "L'Alfàs del Pi", aliases: ['alfaz'] },
  { id: 'el-albir', name: 'El Albir', municipality: "L'Alfàs del Pi", aliases: ['albir'] },
  { id: 'altea', name: 'Altea', municipality: 'Altea' },
  { id: 'garganes', name: 'Garganes', municipality: 'Altea' },
  { id: 'cap-negret', name: 'Cap Negret', municipality: 'Altea' },
  { id: 'olla-de-altea', name: 'Olla de Altea', municipality: 'Altea' },
  { id: 'calp', name: 'Calp', municipality: 'Calp', aliases: ['calpe'] },
  { id: 'benissa', name: 'Benissa', municipality: 'Benissa' },
  { id: 'teulada', name: 'Teulada', municipality: 'Teulada' },
  { id: 'gata-de-gorgos', name: 'Gata de Gorgos', municipality: 'Gata de Gorgos', aliases: ['gata'] },
  { id: 'la-xara', name: 'La Xara', municipality: 'Dénia' },
  { id: 'pedrera-vessanes', name: 'Pedrera-Vessanes', municipality: 'Dénia' },
  { id: 'bosc-de-diana', name: 'Bosc de Diana', municipality: 'Dénia' },
  { id: 'denia', name: 'Dénia', municipality: 'Dénia' },
];

export const STATIONS: TramStation[] = STATION_INFO.map((info) => ({
  ...info,
  zone: TIMETABLE.stops[info.id].zones.join('/'),
  lines: LINE_ORDER.filter((line) =>
    TIMETABLE.patterns.some((p) => p.line === line && p.stops.includes(info.id))
  ),
}));

export const STATION_MAP: Record<string, TramStation> = Object.fromEntries(
  STATIONS.map((s) => [s.id, s])
);

/** Recorrido de cabecera a cabecera; si FGV lo corta por obras, el más largo que quede. */
function mainPattern(line: LineId, direction: Direction, terminals: string[]): TripPattern {
  const candidates = TIMETABLE.patterns.filter(
    (p) => p.line === line && p.direction === direction
  );
  return (
    candidates.find(
      (p) => p.stops[0] === terminals[0] && p.stops[p.stops.length - 1] === terminals[1]
    ) ?? [...candidates].sort((a, b) => b.stops.length - a.stops.length)[0]
  );
}

function defineLine(
  id: LineId,
  color: string,
  textColor: string,
  originId: string,
  destinationId: string,
  zoneInfo: string,
  notes: string
): TramLine {
  return {
    id,
    shortName: id,
    color,
    textColor,
    originId,
    originName: STATION_MAP[originId].name,
    destinationId,
    destinationName: STATION_MAP[destinationId].name,
    zoneInfo,
    notes,
    patterns: [
      mainPattern(id, 0, [originId, destinationId]),
      mainPattern(id, 1, [destinationId, originId]),
    ],
  };
}

// Colores oficiales del GTFS de FGV; el del texto se elige por contraste.
export const TRAM_LINES: Record<LineId, TramLine> = {
  L1: defineLine('L1', '#CE142B', '#FFFFFF', 'luceros', 'benidorm', 'Zonas A · B',
    'Para en todas las estaciones. Algunos trenes siguen hasta Benidorm Intermodal o solo cubren una parte del recorrido.'),
  L2: defineLine('L2', '#00B23C', '#04210D', 'luceros', 'san-vicent-del-raspeig', 'Zona A',
    'Conexión directa con el Hospital General y la Universidad de Alicante.'),
  L3: defineLine('L3', '#FBC817', '#1E1605', 'luceros', 'el-campello', 'Zona A',
    'Comparte recorrido con la L1 entre Luceros y El Campello.'),
  L4: defineLine('L4', '#CEA8CE', '#2A1030', 'luceros', 'plaza-de-la-coruna', 'Zona A',
    'Bucle de sentido único en la Playa de San Juan: la ida pasa por Cabo Huertas y Londres; la vuelta, por Instituto y Holanda.'),
  L5: defineLine('L5', '#005396', '#FFFFFF', 'puerta-del-mar', 'plaza-de-la-coruna', 'Zona A',
    'Mismo bucle que la L4 en la Playa de San Juan. Algunos trenes van a El Campello o salen de Sangueta.'),
  L9: defineLine('L9', '#A2A3A5', '#111827', 'benidorm', 'denia', 'Zonas B · C',
    'Enlace con la Marina Alta (Altea, Calp, Teulada y Dénia).'),
};

export const DEFAULT_STOP_ID = 'costablanca';
