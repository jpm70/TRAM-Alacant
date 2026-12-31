# TRAM Alacant Horarios

Aplicación web para saber cuándo pasa el próximo **TRAM d'Alacant** por tu parada, planificar viajes con transbordos y consultarlo todo sin conexión. Es estática, instalable (PWA) y no usa servidor propio ni claves de API.

**Abrir la app: https://jpm70.github.io/TRAM-Alacant/**

> **App no oficial, sin relación con FGV.** Los horarios son los que publica FGV, pero son horas **previstas**: no incluyen retrasos, incidencias ni la posición de los trenes. Ante la duda, consulta la [web oficial](https://www.tramalacant.es/es/consulta-de-horarios-y-planificador/).

## De dónde salen los horarios

Del [GTFS oficial de FGV](https://www.tramalacant.es/google_transit_feed/google_transit.zip): cada tren, con su hora de paso por cada parada y los días en que circula, incluidos festivos y servicios especiales.

- `scripts/update-timetable.mjs` lo descarga, lo comprueba y genera `src/data/timetable.json`.
- El workflow de despliegue lo hace **cada madrugada** y publica la app con los datos del día. Si la descarga falla o el fichero no cuadra (parada desconocida, días sin trenes, horas desordenadas), se queda publicada la versión anterior.
- La app muestra la fecha del horario y avisa si lleva más de 14 días sin renovarse o ya no cubre el día de hoy.

Las tarifas y la reducción temporal de los bonos están escritas a mano en `src/utils/transitFeatures.ts`, según la [página de tarifas de FGV](https://www.tramalacant.es/ca/tarifes/), y hay que revisarlas cuando cambien.

## Funcionalidades

- **Próximas salidas** con cuenta atrás, por parada, línea y sentido, y horario completo de cualquier fecha publicada.
- **Recorrido del próximo tren** con su hora de paso por cada parada.
- **Planificador** con trenes reales: hora de salida y llegada, transbordos, zonas y precio.
- **Parada más cercana** por GPS. La ubicación se calcula en el dispositivo y no se envía a ningún sitio.
- **«Sal ya» y alarma** según lo que tardes andando. La alarma necesita la app abierta.
- **Mapa esquemático**, favoritos, enlaces compartibles (`#costablanca/L3/luceros`), modo oscuro y uso sin conexión.

## Uso en local

Hace falta Node.js 22 o superior y [Bun](https://bun.sh).

```bash
bun install
bun run dev        # servidor de desarrollo
bun run horarios   # renovar el horario desde FGV
bun run test       # tests
bun run lint       # tipos
bun run build      # web estática en dist/
```

## Estructura

```text
scripts/update-timetable.mjs   GTFS de FGV -> timetable.json
src/data/timetable.json        Horario generado (no editar a mano)
src/data/tramNetwork.ts        Líneas y paradas
src/utils/schedule.ts          Próximas salidas y horario por fecha
src/utils/transitFeatures.ts   GPS, enlaces, planificador, zonas y tarifas
src/components/                Pantallas
.github/workflows/deploy.yml   Tests, renovación diaria y publicación
```

## Tecnologías

- React 19 + TypeScript
- Vite 8 + `vite-plugin-pwa` (Workbox)
- Tailwind CSS v4
- `lucide-react`
