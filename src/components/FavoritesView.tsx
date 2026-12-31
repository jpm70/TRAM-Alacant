import { ArrowRight, Plus, Star, Trash2 } from 'lucide-react';
import { DayType, LineId, STATION_MAP, TRAM_LINES } from '../data/tramNetwork';
import {
  FavoriteRoute,
  SeasonMode,
  formatShortEta,
  getCombinedDeparturesForStop,
  getDirectionLabel,
  getFavoriteKey,
  getUpcomingDepartures,
} from '../utils/schedule';
import { CustomScheduleOverrides } from '../utils/transitFeatures';
import { LineBadge } from './LineBadge';

interface FavoritesViewProps {
  favorites: FavoriteRoute[];
  now: Date;
  dayTypeOverride?: DayType;
  season: SeasonMode;
  customOverrides?: CustomScheduleOverrides;
  onOpenFavorite: (fav: FavoriteRoute) => void;
  onRemoveFavorite: (fav: FavoriteRoute) => void;
  onAddSuggestion: (fav: FavoriteRoute) => void;
}

const SUGGESTED_FAVORITES: Array<{ fav: FavoriteRoute; subtitle: string }> = [
  {
    fav: { stopId: 'costablanca', lineId: 'L3', direction: 0 },
    subtitle: 'Playa / Muchavista → El Campello',
  },
  {
    fav: { stopId: 'costablanca', lineId: 'L3', direction: 1 },
    subtitle: 'Centro → Luceros',
  },
  {
    fav: { stopId: 'luceros', lineId: 'ALL', direction: 0 },
    subtitle: 'Todas las líneas desde el centro',
  },
  {
    fav: { stopId: 'universitat', lineId: 'L2', direction: 1 },
    subtitle: 'Campus UA → Luceros',
  },
];

export function FavoritesView({
  favorites,
  now,
  dayTypeOverride,
  season,
  customOverrides,
  onOpenFavorite,
  onRemoveFavorite,
  onAddSuggestion,
}: FavoritesViewProps) {
  const existingKeys = new Set(favorites.map(getFavoriteKey));
  const suggestions = SUGGESTED_FAVORITES.filter(
    (s) => !existingKeys.has(getFavoriteKey(s.fav))
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
          Paradas favoritas
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
          Guardadas en este dispositivo para consultar tus trayectos habituales al instante.
        </p>
      </div>

      {favorites.length === 0 ? (
        <div className="bg-white dark:bg-[#111827] rounded-2xl border border-slate-200/80 dark:border-slate-800 p-8 text-center">
          <span className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 mx-auto">
            <Star className="h-6 w-6" />
          </span>
          <h2 className="text-base font-bold text-slate-900 dark:text-slate-100 mt-4">
            Aún no tienes paradas guardadas
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1 max-w-md mx-auto">
            Pulsa la estrella en la pantalla de Salidas para fijar una estación y ver su cuenta atrás aquí.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {favorites.map((fav) => {
            const station = STATION_MAP[fav.stopId];
            if (!station) return null;

            const upcoming =
              fav.lineId === 'ALL'
                ? getCombinedDeparturesForStop(fav.stopId, fav.direction, now, 2, dayTypeOverride, season, customOverrides)
                : getUpcomingDepartures(fav.lineId, fav.stopId, fav.direction, now, 2, dayTypeOverride, season, customOverrides);

            const next = upcoming[0];
            const dirLabel =
              fav.lineId === 'ALL'
                ? fav.direction === 0
                  ? 'Salida / Norte'
                  : 'Hacia Alicante'
                : `Hacia ${getDirectionLabel(fav.lineId, fav.direction)}`;

            const accentColor =
              fav.lineId === 'ALL' ? '#0F172A' : TRAM_LINES[fav.lineId].color;

            return (
              <article
                key={getFavoriteKey(fav)}
                className="bg-white dark:bg-[#111827] rounded-2xl border border-slate-200/80 dark:border-slate-800 p-5 flex flex-col justify-between gap-4"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      {fav.lineId === 'ALL' ? (
                        <span className="inline-flex h-6 items-center px-2 rounded-md text-xs font-bold bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900">
                          Todas
                        </span>
                      ) : (
                        <LineBadge lineId={fav.lineId as LineId} size="sm" />
                      )}
                      <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100 truncate">
                        {station.name}
                      </h2>
                    </div>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                      {dirLabel} · {station.municipality}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => onRemoveFavorite(fav)}
                    aria-label={`Quitar ${station.name} de favoritos`}
                    className="min-h-[44px] min-w-[44px] -mr-2 -mt-2 flex items-center justify-center rounded-xl text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                  >
                    <Trash2 className="h-4.5 w-4.5" />
                  </button>
                </div>

                <div className="flex items-end justify-between gap-3 pt-3 border-t border-slate-100 dark:border-slate-800">
                  <div>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Próximo tram
                    </p>
                    {next ? (
                      <div className="flex items-baseline gap-2.5 mt-0.5">
                        <span
                          className="font-mono text-2xl font-semibold tracking-tight tabular-nums text-slate-900 dark:text-white"
                        >
                          {formatShortEta(next.secondsRemaining)}
                        </span>
                        <span className="font-mono text-sm text-slate-500 dark:text-slate-400 tabular-nums">
                          {next.departureTime}
                          {next.isTomorrow ? ' (mañana)' : ''}
                        </span>
                      </div>
                    ) : (
                      <p className="text-sm font-medium text-slate-500 mt-1">
                        Fin de línea en este sentido
                      </p>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => onOpenFavorite(fav)}
                    className="min-h-[44px] px-4 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0 bg-slate-900 text-white hover:bg-slate-800 dark:bg-slate-100 dark:text-slate-900 dark:hover:bg-white"
                  >
                    Ver horarios
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>
                <span
                  aria-hidden="true"
                  className="sr-only"
                  style={{ color: accentColor }}
                />
              </article>
            );
          })}
        </div>
      )}

      {suggestions.length > 0 && (
        <section className="pt-2 space-y-3">
          <h2 className="text-sm font-bold text-slate-700 dark:text-slate-300">
            Añadir rápidamente
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {suggestions.map(({ fav, subtitle }) => {
              const st = STATION_MAP[fav.stopId];
              if (!st) return null;
              return (
                <button
                  key={getFavoriteKey(fav)}
                  type="button"
                  onClick={() => onAddSuggestion(fav)}
                  className="min-h-[60px] px-4 py-3 rounded-xl bg-white dark:bg-[#111827] border border-slate-200/80 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 flex items-center justify-between gap-3 text-left transition-colors cursor-pointer"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    {fav.lineId === 'ALL' ? (
                      <span className="inline-flex h-6 items-center px-2 rounded-md text-xs font-bold bg-slate-200 text-slate-900 dark:bg-slate-700 dark:text-slate-100 shrink-0">
                        Todas
                      </span>
                    ) : (
                      <LineBadge lineId={fav.lineId as LineId} size="sm" />
                    )}
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                        {st.name}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                        {subtitle}
                      </p>
                    </div>
                  </div>
                  <Plus className="h-4.5 w-4.5 text-slate-500 shrink-0" aria-hidden="true" />
                </button>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}
