export interface LatLng {
  lat: number;
  lng: number;
}

/**
 * Geographic coordinates (WGS84) of TRAM d'Alacant stations
 * used strictly client-side for nearest-stop GPS calculation.
 */
export const STATION_COORDS: Record<string, LatLng> = {
  // Alicante centro & trunk
  luceros: { lat: 38.3461, lng: -0.4908 },
  mercado: { lat: 38.3468, lng: -0.4859 },
  'marq-castillo': { lat: 38.3531, lng: -0.4793 },
  'puerta-del-mar': { lat: 38.3446, lng: -0.4799 },
  'la-marina': { lat: 38.3474, lng: -0.4728 },
  sangueta: { lat: 38.3578, lng: -0.4648 },
  'la-isleta': { lat: 38.3596, lng: -0.4534 },
  albufereta: { lat: 38.3612, lng: -0.4452 },
  lucentum: { lat: 38.3649, lng: -0.4368 },

  // L3 corridor to El Campello
  condomina: { lat: 38.3728, lng: -0.4278 },
  'campo-de-golf': { lat: 38.3765, lng: -0.4227 },
  costablanca: { lat: 38.3812, lng: -0.4176 },
  carrabiners: { lat: 38.3879, lng: -0.4109 },
  muchavista: { lat: 38.3958, lng: -0.4041 },
  'les-llances': { lat: 38.4043, lng: -0.3982 },
  fabraquer: { lat: 38.4119, lng: -0.3932 },
  salesians: { lat: 38.4193, lng: -0.3887 },
  'pla-barraques': { lat: 38.4254, lng: -0.3863 },
  'el-campello': { lat: 38.4314, lng: -0.3921 },

  // L4 & L5 Playa de San Juan branch
  'miriam-blasco': { lat: 38.3665, lng: -0.4272 },
  'sergio-cardell': { lat: 38.3669, lng: -0.4201 },
  tridente: { lat: 38.3679, lng: -0.4135 },
  'av-naciones': { lat: 38.3688, lng: -0.4084 },
  'cabo-huertas': { lat: 38.3652, lng: -0.4067 },
  'av-benidorm': { lat: 38.3694, lng: -0.4064 },
  londres: { lat: 38.3738, lng: -0.4089 },
  'plaza-de-la-coruna': { lat: 38.3788, lng: -0.4106 },

  // L2 San Vicent del Raspeig
  'goteta-plaza-mar-2': { lat: 38.3563, lng: -0.4718 },
  'bulevar-del-pla': { lat: 38.3607, lng: -0.4737 },
  garbinet: { lat: 38.3654, lng: -0.4767 },
  hospital: { lat: 38.3674, lng: -0.4836 },
  'maestro-alonso': { lat: 38.3691, lng: -0.4883 },
  'pintor-gaston-castello': { lat: 38.3739, lng: -0.4911 },
  'virgen-del-remedio': { lat: 38.3788, lng: -0.4969 },
  'ciudad-jardin': { lat: 38.3827, lng: -0.5015 },
  'santa-isabel': { lat: 38.3851, lng: -0.5082 },
  universitat: { lat: 38.3879, lng: -0.5159 },
  'san-vicent-del-raspeig': { lat: 38.3951, lng: -0.5256 },

  // L1 to Benidorm
  'poble-espanyol': { lat: 38.4426, lng: -0.3712 },
  amerador: { lat: 38.4508, lng: -0.3547 },
  'coveta-fuma': { lat: 38.4581, lng: -0.3408 },
  'cala-piteres': { lat: 38.4648, lng: -0.3282 },
  'venta-lanuza': { lat: 38.4774, lng: -0.3113 },
  paradis: { lat: 38.5023, lng: -0.2512 },
  'vila-joiosa': { lat: 38.5078, lng: -0.2329 },
  creueta: { lat: 38.5105, lng: -0.2238 },
  'costera-pastor': { lat: 38.5142, lng: -0.2145 },
  'hospital-vila': { lat: 38.5186, lng: -0.2031 },
  'cala-finestrat': { lat: 38.5269, lng: -0.1748 },
  'terra-mitica': { lat: 38.5356, lng: -0.1559 },
  'benidorm-intermodal': { lat: 38.5453, lng: -0.1419 },
  benidorm: { lat: 38.5432, lng: -0.1304 },

  // L9 Benidorm to Dénia
  'cami-coves': { lat: 38.5484, lng: -0.1194 },
  'alfas-del-pi': { lat: 38.5678, lng: -0.0972 },
  'el-albir': { lat: 38.5735, lng: -0.0721 },
  altea: { lat: 38.5988, lng: -0.0521 },
  garganes: { lat: 38.6061, lng: -0.0472 },
  'cap-negret': { lat: 38.6134, lng: -0.0419 },
  'olla-de-altea': { lat: 38.6224, lng: -0.0298 },
  calp: { lat: 38.6444, lng: 0.0322 },
  benissa: { lat: 38.7097, lng: 0.0585 },
  teulada: { lat: 38.7279, lng: 0.1011 },
  'gata-de-gorgos': { lat: 38.7745, lng: 0.0861 },
  'la-xara': { lat: 38.8214, lng: 0.0825 },
  denia: { lat: 38.8384, lng: 0.1072 },
};
