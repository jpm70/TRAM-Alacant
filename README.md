# TRAM Alacant Horarios

Aplicación web estática, *mobile-first* e instalable (PWA) para consultar cuándo pasa el próximo **TRAM d'Alacant** por una parada concreta, planificar viajes con transbordos y usarla sin conexión. Funciona **sin backend** ni claves de API y está preparada para desplegarse directamente en **GitHub Pages**.

> **Aviso sobre los horarios:** Los tiempos mostrados se calculan localmente en el navegador a partir de frecuencias de referencia por línea y tipo de día (**no** están conectados a datos en tiempo real de FGV). Para horarios oficiales actualizados, incidencias o servicios especiales, consulta [tramalacant.es/horarios](https://www.tramalacant.es/horarios/).

## Funcionalidades

- **Próximas salidas y cuenta atrás en vivo:** Selector de parada, línea (`L1`, `L2`, `L3`, `L4`, `L5`, `L9` o `Todas` en estaciones de intercambio), sentido y tipo de día (`Automático`, `Laborable`, `Sábado`, `Festivo`). Incluye cuadro completo de horarios por hora y favoritos guardados en `localStorage`.
- **Parada más cercana por GPS:** Usa la geolocalización del navegador para calcular en local la distancia y el tiempo estimado a pie hasta las estaciones más próximas.
- **Indicador «Sal ya» y alarma de salida:** Ajusta tu tiempo andando a la parada (0–25 min) para ver si llegas (*Alcanzas*, *Llegas justo*, *No llegas*) y activa una alarma con sonido, vibración y notificación del navegador.
- **Planificador de viajes, transbordos y tarifas:** Calcula la ruta más rápida entre dos estaciones (Dijkstra con penalización por transbordo, hasta 2 transbordos), muestra las zonas cruzadas (`A`, `B`, `C`) y estima el precio aproximado (Billete sencillo, Ida y vuelta, Bono 10 / Móbilis y Bono 30).
- **Mapa esquemático interactivo:** Plano SVG de las líneas L1–L9 con zonas tarifarias y paradas clicables para saltar al planificador o a sus horarios.
- **Enlaces compartibles:** La selección actual se sincroniza en el hash de la URL (`#<parada>/<linea>/<sentido>`), por ejemplo: `#costablanca/L3/el-campello`.
- **Modo Verano / Tramnochador:** Permite alternar entre horario habitual y horario extendido de verano / Fogueres en las líneas principales.
- **Importación y exportación de horarios en JSON:** Carga tus propias bandas de frecuencia desde los ajustes (archivo o pegado directo), descarga la plantilla de ejemplo o restaura los valores por defecto.
- **PWA sin conexión:** Service worker con caché local para consultar horarios offline, icono instalable en Android/iOS/escritorio y aviso automático cuando no hay conexión.
- **Diseño adaptable y modo oscuro:** Interfaz pensada para móvil y escritorio, con cambio de tema claro/oscuro.

## Requisitos

- Node.js 20 o superior
- npm

## Uso en local

```bash
# Instalar dependencias
npm install

# Arrancar servidor de desarrollo (http://localhost:3000)
npm run dev

# Ejecutar tests unitarios de lógica de horarios y rutas
npx tsx --test src/utils/schedule.test.ts src/utils/transitFeatures.test.ts

# Comprobar tipos con TypeScript
npm run lint

# Generar build estático en dist/
npm run build

# Previsualizar el build de producción
npm run preview
```

## Despliegue en GitHub Pages

El proyecto ya tiene configurado `base: './'` en `vite.config.ts` y rutas relativas en el manifiesto PWA, por lo que funciona tanto en un dominio raíz como en un subdirectorio (`https://<usuario>.github.io/<repositorio>/`).

1. Sube el proyecto a un repositorio de GitHub.
2. En **Settings → Pages → Build and deployment**, elige **GitHub Actions** como origen.
3. Crea el archivo `.github/workflows/deploy.yml` con el siguiente contenido:

```yaml
name: Desplegar en GitHub Pages

on:
  push:
    branches: ["main"]
  workflow_dispatch:

permissions:
  contents: read
  pages: write
  id-token: write

concurrency:
  group: "pages"
  cancel-in-progress: false

jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 20
          cache: npm
      - run: npm ci
      - run: npm run build
      - uses: actions/upload-pages-artifact@v3
        with:
          path: ./dist

  deploy:
    environment:
      name: github-pages
      url: ${{ steps.deployment.outputs.page_url }}
    runs-on: ubuntu-latest
    needs: build
    steps:
      - id: deployment
        uses: actions/deploy-pages@v4
```

4. Al hacer push a `main`, GitHub Actions compilará y publicará automáticamente el contenido de `dist/`.

## Formato JSON para horarios personalizados

Desde el panel de **Ajustes y horarios** puedes subir o pegar un JSON para sobrescribir las frecuencias de una o varias líneas (`L1`, `L2`, `L3`, `L4`, `L5`, `L9`). Los tiempos se expresan en minutos desde medianoche (se admiten valores hasta `1800` para servicios nocturnos tras las 00:00):

```json
{
  "L3": {
    "laborable": {
      "outbound": [
        { "startMinutes": 360, "endMinutes": 480, "everyMinutes": 30 },
        { "startMinutes": 480, "endMinutes": 1320, "everyMinutes": 20 }
      ],
      "inbound": [
        { "startMinutes": 360, "endMinutes": 1320, "everyMinutes": 20 }
      ]
    },
    "sabado": {
      "outbound": [
        { "startMinutes": 390, "endMinutes": 1380, "everyMinutes": 30 }
      ]
    },
    "festivo": {
      "outbound": [
        { "startMinutes": 420, "endMinutes": 1320, "everyMinutes": 30 }
      ]
    }
  }
}
```

Los cambios se guardan únicamente en el `localStorage` de tu navegador y pueden restablecerse en cualquier momento.

## Estructura del proyecto

```text
public/                     Iconos PWA (SVG, PNG 192/512, maskable y Apple Touch)
src/
  components/               Vistas y componentes de interfaz (salidas, viaje, mapa, ajustes, PWA)
  data/
    tramNetwork.ts          Líneas L1–L9, paradas, tiempos entre estaciones y frecuencias base
    stationCoords.ts        Coordenadas WGS84 de las estaciones para el cálculo GPS
  hooks/
    usePWA.ts               Instalación de PWA y estado de conexión
  utils/
    schedule.ts             Cálculo de horarios, tipo de día, modo verano y búsqueda
    transitFeatures.ts      GPS, enlaces hash, «Sal ya», Dijkstra, tarifas y parser JSON
    alarm.ts                Alarma sonora, vibración y notificaciones
    *.test.ts               Tests unitarios (node:test)
  App.tsx                   Estado principal, sincronización hash y persistencia local
  index.css                 Estilos Tailwind CSS v4 y soporte claro/oscuro
  main.tsx                  Arranque y registro del service worker
```

## Tecnologías

- React 19 + TypeScript
- Vite 8 + `vite-plugin-pwa` (Workbox)
- Tailwind CSS v4
- `lucide-react`
