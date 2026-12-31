export type LineId = 'L1' | 'L2' | 'L3' | 'L4' | 'L5' | 'L9';

export type DayType = 'laborable' | 'sabado' | 'festivo';

/**
 * 0 = outbound (from origin to destination terminus)
 * 1 = inbound (from destination back to origin terminus)
 */
export type Direction = 0 | 1;

export interface LineStop {
  stopId: string;
  offsetMinutes: number;
}

export interface FrequencyBand {
  startMinutes: number; // minutes from midnight (e.g. 360 = 06:00)
  endMinutes: number;   // inclusive last departure from terminus
  everyMinutes: number; // headway
}

export interface TramLine {
  id: LineId;
  shortName: string;
  name: string;
  color: string;       // official badge fill color
  textColor: string;   // accessible text color on top of color
  accentText: string;  // high-contrast line text color on light surface
  darkAccentText: string; // high-contrast line text color on dark surface
  originName: string;
  destinationName: string;
  zoneInfo: string;
  frequencySummary: string;
  notes?: string;
  stops: LineStop[];
  schedules: Record<DayType, {
    outbound: FrequencyBand[];
    inbound: FrequencyBand[];
  }>;
}

export interface TramStation {
  id: string;
  name: string;
  zone: string;
  municipality: string;
  lines: LineId[];
  aliases?: string[];
}

export const STATIONS: TramStation[] = [
  // Trunk & Alicante Centro
  { id: 'luceros', name: 'Luceros', zone: 'A', municipality: 'Alicante', lines: ['L1', 'L2', 'L3', 'L4'], aliases: ['estels', 'centro'] },
  { id: 'mercado', name: 'Mercado', zone: 'A', municipality: 'Alicante', lines: ['L1', 'L2', 'L3', 'L4'], aliases: ['mercat', 'rambla'] },
  { id: 'marq-castillo', name: 'MARQ-Castillo', zone: 'A', municipality: 'Alicante', lines: ['L1', 'L2', 'L3', 'L4'], aliases: ['marq', 'castillo', 'santa barbara'] },
  { id: 'puerta-del-mar', name: 'Puerta del Mar', zone: 'A', municipality: 'Alicante', lines: ['L5'], aliases: ['porta del mar', 'postiguet', 'playa'] },
  { id: 'la-marina', name: 'La Marina', zone: 'A', municipality: 'Alicante', lines: ['L5'], aliases: ['marina', 'puerto'] },
  { id: 'sangueta', name: 'Sangueta', zone: 'A', municipality: 'Alicante', lines: ['L1', 'L3', 'L4', 'L5'] },
  { id: 'la-isleta', name: 'La Isleta', zone: 'A', municipality: 'Alicante', lines: ['L3', 'L4', 'L5'], aliases: ['isleta', 'albufera'] },
  { id: 'albufereta', name: 'Albufereta', zone: 'A', municipality: 'Alicante', lines: ['L3', 'L4', 'L5'] },
  { id: 'lucentum', name: 'Lucentum', zone: 'A', municipality: 'Alicante', lines: ['L1', 'L3', 'L4', 'L5'], aliases: ['intercambiador'] },

  // L3 corridor to El Campello
  { id: 'condomina', name: 'Condomina', zone: 'A', municipality: 'Alicante', lines: ['L3'], aliases: ['la condomina'] },
  { id: 'campo-de-golf', name: 'Campo de Golf', zone: 'A', municipality: 'Alicante', lines: ['L3'], aliases: ['golf'] },
  { id: 'costablanca', name: 'Costablanca', zone: 'A', municipality: 'Alicante', lines: ['L3'], aliases: ['costa blanca', 'playa san juan'] },
  { id: 'carrabiners', name: 'Carrabiners', zone: 'A', municipality: 'El Campello', lines: ['L3'] },
  { id: 'muchavista', name: 'Muchavista', zone: 'A', municipality: 'El Campello', lines: ['L3'], aliases: ['playa muchavista'] },
  { id: 'les-llances', name: 'Les Llances', zone: 'A', municipality: 'El Campello', lines: ['L3'], aliases: ['lances'] },
  { id: 'fabraquer', name: 'Fabraquer', zone: 'A', municipality: 'El Campello', lines: ['L3'] },
  { id: 'salesians', name: 'Salesians', zone: 'A', municipality: 'El Campello', lines: ['L3'], aliases: ['salesianos'] },
  { id: 'pla-barraques', name: 'Pla Barraques', zone: 'A', municipality: 'El Campello', lines: ['L3'] },
  { id: 'el-campello', name: 'El Campello', zone: 'A', municipality: 'El Campello', lines: ['L1', 'L3'], aliases: ['campello'] },

  // L4 & L5 Playa de San Juan branch
  { id: 'miriam-blasco', name: 'Miriam Blasco', zone: 'A', municipality: 'Alicante', lines: ['L4', 'L5'] },
  { id: 'sergio-cardell', name: 'Sergio Cardell', zone: 'A', municipality: 'Alicante', lines: ['L4', 'L5'] },
  { id: 'tridente', name: 'Tridente', zone: 'A', municipality: 'Alicante', lines: ['L4', 'L5'] },
  { id: 'av-naciones', name: 'Av. Naciones', zone: 'A', municipality: 'Alicante', lines: ['L4', 'L5'], aliases: ['naciones'] },
  { id: 'cabo-huertas', name: 'Cabo Huertas', zone: 'A', municipality: 'Alicante', lines: ['L4', 'L5'], aliases: ['cabo de las huertas'] },
  { id: 'av-benidorm', name: 'Av. Benidorm', zone: 'A', municipality: 'Alicante', lines: ['L4', 'L5'] },
  { id: 'londres', name: 'Londres', zone: 'A', municipality: 'Alicante', lines: ['L4', 'L5'] },
  { id: 'plaza-de-la-coruna', name: 'Plaza de La Coruña', zone: 'A', municipality: 'Alicante', lines: ['L4', 'L5'], aliases: ['coruna', 'playa san juan'] },

  // L2 San Vicent del Raspeig
  { id: 'goteta-plaza-mar-2', name: 'Goteta-Plaza Mar 2', zone: 'A', municipality: 'Alicante', lines: ['L2'], aliases: ['plaza mar', 'goteta'] },
  { id: 'bulevar-del-pla', name: 'Bulevar del Pla', zone: 'A', municipality: 'Alicante', lines: ['L2'], aliases: ['pla'] },
  { id: 'garbinet', name: 'Garbinet', zone: 'A', municipality: 'Alicante', lines: ['L2'] },
  { id: 'hospital', name: 'Hospital', zone: 'A', municipality: 'Alicante', lines: ['L2'], aliases: ['hospital general'] },
  { id: 'maestro-alonso', name: 'Maestro Alonso', zone: 'A', municipality: 'Alicante', lines: ['L2'] },
  { id: 'pintor-gaston-castello', name: 'Pintor Gastón Castelló', zone: 'A', municipality: 'Alicante', lines: ['L2'], aliases: ['gaston castello'] },
  { id: 'virgen-del-remedio', name: 'Virgen del Remedio', zone: 'A', municipality: 'Alicante', lines: ['L2'] },
  { id: 'ciudad-jardin', name: 'Ciudad Jardín', zone: 'A', municipality: 'Alicante', lines: ['L2'] },
  { id: 'santa-isabel', name: 'Santa Isabel', zone: 'A', municipality: 'San Vicent del Raspeig', lines: ['L2'] },
  { id: 'universitat', name: 'Universitat', zone: 'A', municipality: 'San Vicent del Raspeig', lines: ['L2'], aliases: ['ua', 'universidad'] },
  { id: 'san-vicent-del-raspeig', name: 'San Vicent del Raspeig', zone: 'A', municipality: 'San Vicent del Raspeig', lines: ['L2'], aliases: ['san vicente', 'sant vicent'] },

  // L1 to Benidorm
  { id: 'poble-espanyol', name: 'Poble Espanyol', zone: 'B', municipality: 'El Campello', lines: ['L1'] },
  { id: 'amerador', name: 'Amerador', zone: 'B', municipality: 'El Campello', lines: ['L1'] },
  { id: 'coveta-fuma', name: 'Coveta Fumà', zone: 'B', municipality: 'El Campello', lines: ['L1'] },
  { id: 'cala-piteres', name: 'Cala Piteres', zone: 'B', municipality: 'El Campello', lines: ['L1'] },
  { id: 'venta-lanuza', name: 'Venta Lanuza', zone: 'B', municipality: 'El Campello', lines: ['L1'] },
  { id: 'paradis', name: 'Paradís', zone: 'B', municipality: 'La Vila Joiosa', lines: ['L1'] },
  { id: 'vila-joiosa', name: 'Vila Joiosa', zone: 'B', municipality: 'La Vila Joiosa', lines: ['L1'], aliases: ['villajoyosa'] },
  { id: 'creueta', name: 'Creueta', zone: 'B', municipality: 'La Vila Joiosa', lines: ['L1'] },
  { id: 'costera-pastor', name: 'Costera Pastor', zone: 'B', municipality: 'La Vila Joiosa', lines: ['L1'] },
  { id: 'hospital-vila', name: 'Hospital Vila', zone: 'B', municipality: 'La Vila Joiosa', lines: ['L1'] },
  { id: 'cala-finestrat', name: 'Cala Finestrat', zone: 'B', municipality: 'Finestrat', lines: ['L1'] },
  { id: 'terra-mitica', name: 'Terra Mítica', zone: 'B', municipality: 'Benidorm', lines: ['L1'] },
  { id: 'benidorm-intermodal', name: 'Benidorm Intermodal', zone: 'B', municipality: 'Benidorm', lines: ['L1', 'L9'], aliases: ['estacion autobuses'] },
  { id: 'benidorm', name: 'Benidorm', zone: 'B', municipality: 'Benidorm', lines: ['L1', 'L9'] },

  // L9 Benidorm to Dénia
  { id: 'cami-coves', name: 'Camí Coves', zone: 'B', municipality: 'Benidorm', lines: ['L9'] },
  { id: 'alfas-del-pi', name: "L'Alfàs del Pi", zone: 'B', municipality: "L'Alfàs del Pi", lines: ['L9'], aliases: ['alfaz'] },
  { id: 'el-albir', name: 'El Albir', zone: 'B', municipality: "L'Alfàs del Pi", lines: ['L9'], aliases: ['albir'] },
  { id: 'altea', name: 'Altea', zone: 'B', municipality: 'Altea', lines: ['L9'] },
  { id: 'garganes', name: 'Garganes', zone: 'B', municipality: 'Altea', lines: ['L9'] },
  { id: 'cap-negret', name: 'Cap Negret', zone: 'B', municipality: 'Altea', lines: ['L9'] },
  { id: 'olla-de-altea', name: 'Olla de Altea', zone: 'B', municipality: 'Altea', lines: ['L9'] },
  { id: 'calp', name: 'Calp', zone: 'C', municipality: 'Calp', lines: ['L9'], aliases: ['calpe'] },
  { id: 'benissa', name: 'Benissa', zone: 'C', municipality: 'Benissa', lines: ['L9'] },
  { id: 'teulada', name: 'Teulada', zone: 'C', municipality: 'Teulada', lines: ['L9'] },
  { id: 'gata-de-gorgos', name: 'Gata de Gorgos', zone: 'C', municipality: 'Gata de Gorgos', lines: ['L9'], aliases: ['gata'] },
  { id: 'la-xara', name: 'La Xara', zone: 'C', municipality: 'Dénia', lines: ['L9'] },
  { id: 'denia', name: 'Dénia', zone: 'C', municipality: 'Dénia', lines: ['L9'], aliases: ['denia'] },
];

export const TRAM_LINES: Record<LineId, TramLine> = {
  L1: {
    id: 'L1',
    shortName: 'L1',
    name: 'Luceros — Benidorm',
    color: '#D9272E',
    textColor: '#FFFFFF',
    accentText: '#B91C1C',
    darkAccentText: '#F87171',
    originName: 'Luceros',
    destinationName: 'Benidorm',
    zoneInfo: 'Zonas A · B',
    frequencySummary: 'Cada 30 min',
    notes: 'Servicio semidirecto entre Luceros y El Campello (no para en Costablanca).',
    stops: [
      { stopId: 'luceros', offsetMinutes: 0 },
      { stopId: 'mercado', offsetMinutes: 2 },
      { stopId: 'marq-castillo', offsetMinutes: 5 },
      { stopId: 'sangueta', offsetMinutes: 7 },
      { stopId: 'lucentum', offsetMinutes: 12 },
      { stopId: 'el-campello', offsetMinutes: 27 },
      { stopId: 'poble-espanyol', offsetMinutes: 31 },
      { stopId: 'amerador', offsetMinutes: 34 },
      { stopId: 'coveta-fuma', offsetMinutes: 37 },
      { stopId: 'cala-piteres', offsetMinutes: 40 },
      { stopId: 'venta-lanuza', offsetMinutes: 44 },
      { stopId: 'paradis', offsetMinutes: 51 },
      { stopId: 'vila-joiosa', offsetMinutes: 54 },
      { stopId: 'creueta', offsetMinutes: 56 },
      { stopId: 'costera-pastor', offsetMinutes: 58 },
      { stopId: 'hospital-vila', offsetMinutes: 61 },
      { stopId: 'cala-finestrat', offsetMinutes: 66 },
      { stopId: 'terra-mitica', offsetMinutes: 69 },
      { stopId: 'benidorm-intermodal', offsetMinutes: 72 },
      { stopId: 'benidorm', offsetMinutes: 75 },
    ],
    schedules: {
      laborable: {
        outbound: [
          { startMinutes: 355, endMinutes: 1335, everyMinutes: 30 },
        ],
        inbound: [
          { startMinutes: 365, endMinutes: 1315, everyMinutes: 30 },
        ],
      },
      sabado: {
        outbound: [
          { startMinutes: 370, endMinutes: 1330, everyMinutes: 30 },
        ],
        inbound: [
          { startMinutes: 375, endMinutes: 1305, everyMinutes: 30 },
        ],
      },
      festivo: {
        outbound: [
          { startMinutes: 385, endMinutes: 1315, everyMinutes: 30 },
        ],
        inbound: [
          { startMinutes: 390, endMinutes: 1290, everyMinutes: 30 },
        ],
      },
    },
  },
  L2: {
    id: 'L2',
    shortName: 'L2',
    name: 'Luceros — San Vicent del Raspeig',
    color: '#008752',
    textColor: '#FFFFFF',
    accentText: '#046A41',
    darkAccentText: '#34D399',
    originName: 'Luceros',
    destinationName: 'San Vicent del Raspeig',
    zoneInfo: 'Zona A',
    frequencySummary: 'Cada 10–15 min',
    notes: 'Conexión directa con el Hospital General y la Universidad de Alicante.',
    stops: [
      { stopId: 'luceros', offsetMinutes: 0 },
      { stopId: 'mercado', offsetMinutes: 2 },
      { stopId: 'marq-castillo', offsetMinutes: 5 },
      { stopId: 'goteta-plaza-mar-2', offsetMinutes: 8 },
      { stopId: 'bulevar-del-pla', offsetMinutes: 10 },
      { stopId: 'garbinet', offsetMinutes: 12 },
      { stopId: 'hospital', offsetMinutes: 15 },
      { stopId: 'maestro-alonso', offsetMinutes: 17 },
      { stopId: 'pintor-gaston-castello', offsetMinutes: 19 },
      { stopId: 'virgen-del-remedio', offsetMinutes: 21 },
      { stopId: 'ciudad-jardin', offsetMinutes: 23 },
      { stopId: 'santa-isabel', offsetMinutes: 26 },
      { stopId: 'universitat', offsetMinutes: 28 },
      { stopId: 'san-vicent-del-raspeig', offsetMinutes: 31 },
    ],
    schedules: {
      laborable: {
        outbound: [
          { startMinutes: 355, endMinutes: 420, everyMinutes: 15 },
          { startMinutes: 430, endMinutes: 1240, everyMinutes: 10 },
          { startMinutes: 1255, endMinutes: 1390, everyMinutes: 15 },
        ],
        inbound: [
          { startMinutes: 350, endMinutes: 425, everyMinutes: 15 },
          { startMinutes: 435, endMinutes: 1245, everyMinutes: 10 },
          { startMinutes: 1260, endMinutes: 1380, everyMinutes: 15 },
        ],
      },
      sabado: {
        outbound: [
          { startMinutes: 380, endMinutes: 1370, everyMinutes: 15 },
        ],
        inbound: [
          { startMinutes: 375, endMinutes: 1365, everyMinutes: 15 },
        ],
      },
      festivo: {
        outbound: [
          { startMinutes: 390, endMinutes: 1350, everyMinutes: 15 },
        ],
        inbound: [
          { startMinutes: 385, endMinutes: 1345, everyMinutes: 15 },
        ],
      },
    },
  },
  L3: {
    id: 'L3',
    shortName: 'L3',
    name: 'Luceros — El Campello',
    color: '#F59E0B',
    textColor: '#1E1605',
    accentText: '#B45309',
    darkAccentText: '#FBBF24',
    originName: 'Luceros',
    destinationName: 'El Campello',
    zoneInfo: 'Zona A',
    frequencySummary: 'Cada 20–30 min',
    notes: 'Da servicio a Albufereta, Costablanca y toda la playa de Muchavista.',
    stops: [
      { stopId: 'luceros', offsetMinutes: 0 },
      { stopId: 'mercado', offsetMinutes: 2 },
      { stopId: 'marq-castillo', offsetMinutes: 5 },
      { stopId: 'sangueta', offsetMinutes: 7 },
      { stopId: 'la-isleta', offsetMinutes: 9 },
      { stopId: 'albufereta', offsetMinutes: 11 },
      { stopId: 'lucentum', offsetMinutes: 13 },
      { stopId: 'condomina', offsetMinutes: 15 },
      { stopId: 'campo-de-golf', offsetMinutes: 16 },
      { stopId: 'costablanca', offsetMinutes: 18 },
      { stopId: 'carrabiners', offsetMinutes: 20 },
      { stopId: 'muchavista', offsetMinutes: 22 },
      { stopId: 'les-llances', offsetMinutes: 24 },
      { stopId: 'fabraquer', offsetMinutes: 26 },
      { stopId: 'salesians', offsetMinutes: 28 },
      { stopId: 'pla-barraques', offsetMinutes: 30 },
      { stopId: 'el-campello', offsetMinutes: 32 },
    ],
    schedules: {
      laborable: {
        outbound: [
          { startMinutes: 364, endMinutes: 424, everyMinutes: 30 },
          { startMinutes: 442, endMinutes: 1282, everyMinutes: 20 },
          { startMinutes: 1304, endMinutes: 1394, everyMinutes: 30 },
        ],
        inbound: [
          { startMinutes: 358, endMinutes: 418, everyMinutes: 30 },
          { startMinutes: 438, endMinutes: 1278, everyMinutes: 20 },
          { startMinutes: 1300, endMinutes: 1390, everyMinutes: 30 },
        ],
      },
      sabado: {
        outbound: [
          { startMinutes: 374, endMinutes: 434, everyMinutes: 30 },
          { startMinutes: 454, endMinutes: 1274, everyMinutes: 20 },
          { startMinutes: 1294, endMinutes: 1384, everyMinutes: 30 },
        ],
        inbound: [
          { startMinutes: 368, endMinutes: 428, everyMinutes: 30 },
          { startMinutes: 448, endMinutes: 1268, everyMinutes: 20 },
          { startMinutes: 1288, endMinutes: 1378, everyMinutes: 30 },
        ],
      },
      festivo: {
        outbound: [
          { startMinutes: 384, endMinutes: 1344, everyMinutes: 30 },
        ],
        inbound: [
          { startMinutes: 378, endMinutes: 1338, everyMinutes: 30 },
        ],
      },
    },
  },
  L4: {
    id: 'L4',
    shortName: 'L4',
    name: 'Luceros — Plaza de La Coruña',
    color: '#1A5FB4',
    textColor: '#FFFFFF',
    accentText: '#1D4ED8',
    darkAccentText: '#60A5FA',
    originName: 'Luceros',
    destinationName: 'Plaza de La Coruña',
    zoneInfo: 'Zona A',
    frequencySummary: 'Cada 30 min',
    notes: 'Recorrido por Cabo de las Huertas y avenida de la Playa de San Juan.',
    stops: [
      { stopId: 'luceros', offsetMinutes: 0 },
      { stopId: 'mercado', offsetMinutes: 2 },
      { stopId: 'marq-castillo', offsetMinutes: 5 },
      { stopId: 'sangueta', offsetMinutes: 7 },
      { stopId: 'la-isleta', offsetMinutes: 9 },
      { stopId: 'albufereta', offsetMinutes: 11 },
      { stopId: 'lucentum', offsetMinutes: 13 },
      { stopId: 'miriam-blasco', offsetMinutes: 15 },
      { stopId: 'sergio-cardell', offsetMinutes: 17 },
      { stopId: 'tridente', offsetMinutes: 19 },
      { stopId: 'av-naciones', offsetMinutes: 21 },
      { stopId: 'cabo-huertas', offsetMinutes: 23 },
      { stopId: 'av-benidorm', offsetMinutes: 25 },
      { stopId: 'londres', offsetMinutes: 27 },
      { stopId: 'plaza-de-la-coruna', offsetMinutes: 29 },
    ],
    schedules: {
      laborable: {
        outbound: [
          { startMinutes: 356, endMinutes: 1376, everyMinutes: 30 },
        ],
        inbound: [
          { startMinutes: 368, endMinutes: 1388, everyMinutes: 30 },
        ],
      },
      sabado: {
        outbound: [
          { startMinutes: 366, endMinutes: 1356, everyMinutes: 30 },
        ],
        inbound: [
          { startMinutes: 378, endMinutes: 1368, everyMinutes: 30 },
        ],
      },
      festivo: {
        outbound: [
          { startMinutes: 386, endMinutes: 1346, everyMinutes: 30 },
        ],
        inbound: [
          { startMinutes: 398, endMinutes: 1358, everyMinutes: 30 },
        ],
      },
    },
  },
  L5: {
    id: 'L5',
    shortName: 'L5',
    name: 'Puerta del Mar — Plaza de La Coruña',
    color: '#0086B3',
    textColor: '#FFFFFF',
    accentText: '#0369A1',
    darkAccentText: '#38BDF8',
    originName: 'Puerta del Mar',
    destinationName: 'Plaza de La Coruña',
    zoneInfo: 'Zona A',
    frequencySummary: 'Cada 30 min',
    notes: 'Enlace costero entre el Postiguet, la Marina y Playa de San Juan.',
    stops: [
      { stopId: 'puerta-del-mar', offsetMinutes: 0 },
      { stopId: 'la-marina', offsetMinutes: 2 },
      { stopId: 'sangueta', offsetMinutes: 4 },
      { stopId: 'la-isleta', offsetMinutes: 6 },
      { stopId: 'albufereta', offsetMinutes: 8 },
      { stopId: 'lucentum', offsetMinutes: 10 },
      { stopId: 'miriam-blasco', offsetMinutes: 12 },
      { stopId: 'sergio-cardell', offsetMinutes: 14 },
      { stopId: 'tridente', offsetMinutes: 16 },
      { stopId: 'av-naciones', offsetMinutes: 18 },
      { stopId: 'cabo-huertas', offsetMinutes: 20 },
      { stopId: 'av-benidorm', offsetMinutes: 22 },
      { stopId: 'londres', offsetMinutes: 24 },
      { stopId: 'plaza-de-la-coruna', offsetMinutes: 26 },
    ],
    schedules: {
      laborable: {
        outbound: [
          { startMinutes: 371, endMinutes: 1361, everyMinutes: 30 },
        ],
        inbound: [
          { startMinutes: 383, endMinutes: 1373, everyMinutes: 30 },
        ],
      },
      sabado: {
        outbound: [
          { startMinutes: 381, endMinutes: 1341, everyMinutes: 30 },
        ],
        inbound: [
          { startMinutes: 393, endMinutes: 1353, everyMinutes: 30 },
        ],
      },
      festivo: {
        outbound: [
          { startMinutes: 401, endMinutes: 1331, everyMinutes: 30 },
        ],
        inbound: [
          { startMinutes: 413, endMinutes: 1343, everyMinutes: 30 },
        ],
      },
    },
  },
  L9: {
    id: 'L9',
    shortName: 'L9',
    name: 'Benidorm — Dénia',
    color: '#4A4E54',
    textColor: '#FFFFFF',
    accentText: '#334155',
    darkAccentText: '#CBD5E1',
    originName: 'Benidorm',
    destinationName: 'Dénia',
    zoneInfo: 'Zonas B · C',
    frequencySummary: 'Cada 60 min',
    notes: 'Enlace con la Marina Alta (Altea, Calp, Teulada y Dénia).',
    stops: [
      { stopId: 'benidorm', offsetMinutes: 0 },
      { stopId: 'benidorm-intermodal', offsetMinutes: 3 },
      { stopId: 'cami-coves', offsetMinutes: 6 },
      { stopId: 'alfas-del-pi', offsetMinutes: 12 },
      { stopId: 'el-albir', offsetMinutes: 16 },
      { stopId: 'altea', offsetMinutes: 22 },
      { stopId: 'garganes', offsetMinutes: 24 },
      { stopId: 'cap-negret', offsetMinutes: 27 },
      { stopId: 'olla-de-altea', offsetMinutes: 30 },
      { stopId: 'calp', offsetMinutes: 42 },
      { stopId: 'benissa', offsetMinutes: 56 },
      { stopId: 'teulada', offsetMinutes: 64 },
      { stopId: 'gata-de-gorgos', offsetMinutes: 73 },
      { stopId: 'la-xara', offsetMinutes: 82 },
      { stopId: 'denia', offsetMinutes: 88 },
    ],
    schedules: {
      laborable: {
        outbound: [
          { startMinutes: 370, endMinutes: 1270, everyMinutes: 60 },
        ],
        inbound: [
          { startMinutes: 350, endMinutes: 1250, everyMinutes: 60 },
        ],
      },
      sabado: {
        outbound: [
          { startMinutes: 370, endMinutes: 1270, everyMinutes: 60 },
        ],
        inbound: [
          { startMinutes: 350, endMinutes: 1250, everyMinutes: 60 },
        ],
      },
      festivo: {
        outbound: [
          { startMinutes: 430, endMinutes: 1270, everyMinutes: 60 },
        ],
        inbound: [
          { startMinutes: 410, endMinutes: 1250, everyMinutes: 60 },
        ],
      },
    },
  },
};

export const LINE_ORDER: LineId[] = ['L1', 'L2', 'L3', 'L4', 'L5', 'L9'];

export const STATION_MAP: Record<string, TramStation> = Object.fromEntries(
  STATIONS.map((s) => [s.id, s])
);

export const DEFAULT_STOP_ID = 'costablanca';
export const DEFAULT_LINE_ID: LineId = 'L3';
