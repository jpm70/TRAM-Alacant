import { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronRight, LocateFixed, Search, X } from 'lucide-react';
import { LINE_ORDER, LineId, TRAM_LINES, TramStation } from '../data/tramNetwork';
import { filterStations } from '../utils/schedule';
import {
  NearestStationResult,
  findNearestStations,
  formatDistance,
} from '../utils/transitFeatures';
import { LineBadge } from './LineBadge';

interface StationPickerModalProps {
  isOpen: boolean;
  onClose: () => void;
  selectedStopId: string;
  initialLineFilter?: LineId | 'ALL';
  onSelectStation: (station: TramStation, lineFilter: LineId | 'ALL') => void;
}

export function StationPickerModal({
  isOpen,
  onClose,
  selectedStopId,
  initialLineFilter = 'ALL',
  onSelectStation,
}: StationPickerModalProps) {
  const [query, setQuery] = useState('');
  const [lineFilter, setLineFilter] = useState<LineId | 'ALL'>(initialLineFilter);
  const [gpsResults, setGpsResults] = useState<NearestStationResult[]>([]);
  const [gpsLoading, setGpsLoading] = useState(false);
  const [gpsError, setGpsError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      setQuery('');
      setLineFilter(initialLineFilter);
      setGpsError(null);
      const timer = window.setTimeout(() => inputRef.current?.focus(), 60);
      return () => window.clearTimeout(timer);
    }
  }, [isOpen, initialLineFilter]);

  const handleFindNearest = () => {
    if (!navigator.geolocation) {
      setGpsError('Tu navegador no admite geolocalización.');
      return;
    }
    setGpsLoading(true);
    setGpsError(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setGpsResults(findNearestStations(pos.coords.latitude, pos.coords.longitude, 3));
        setGpsLoading(false);
      },
      () => {
        setGpsError('No se pudo obtener tu ubicación.');
        setGpsLoading(false);
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  const stations = useMemo(
    () => filterStations(query, lineFilter),
    [query, lineFilter]
  );

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end md:items-center justify-center bg-slate-950/50 backdrop-blur-sm p-0 md:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="station-picker-title"
      onClick={onClose}
    >
      <div
        className="w-full md:max-w-xl bg-white dark:bg-[#111827] rounded-t-3xl md:rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-2xl flex flex-col max-h-[86dvh] md:max-h-[78vh] overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Mobile grab handle */}
        <div className="md:hidden pt-3 pb-1 flex justify-center">
          <span className="w-10 h-1.5 rounded-full bg-slate-300 dark:bg-slate-700" aria-hidden="true" />
        </div>

        {/* Header */}
        <div className="px-5 pt-3 pb-3 flex items-center justify-between gap-4">
          <h2
            id="station-picker-title"
            className="text-lg font-bold tracking-tight text-slate-900 dark:text-slate-100"
          >
            Elegir estación
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar selector de estaciones"
            className="min-h-[44px] min-w-[44px] -mr-2 flex items-center justify-center rounded-xl text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Search input + GPS nearest trigger */}
        <div className="px-5 pb-3 space-y-2.5">
          <div className="relative">
            <Search
              className="h-4.5 w-4.5 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <label htmlFor="station-search-input" className="sr-only">
              Buscar parada por nombre o municipio
            </label>
            <input
              ref={inputRef}
              id="station-search-input"
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && stations.length > 0) {
                  onSelectStation(stations[0], lineFilter);
                  onClose();
                }
              }}
              placeholder="Buscar parada (ej. Costablanca, Luceros, UA...)"
              className="w-full h-12 pl-10 pr-4 rounded-xl bg-slate-100 dark:bg-slate-800/90 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-500 dark:placeholder:text-slate-400 border border-transparent focus:border-slate-900 dark:focus:border-slate-400 focus:bg-white dark:focus:bg-slate-900 focus:outline-none transition-colors"
            />
          </div>

          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={handleFindNearest}
              disabled={gpsLoading}
              className="min-h-[38px] px-3 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-xs font-semibold text-slate-800 dark:text-slate-100 inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <LocateFixed className="h-3.5 w-3.5" aria-hidden="true" />
              {gpsLoading ? 'Buscando parada cercana...' : 'Buscar estación más cercana (GPS)'}
            </button>
            {gpsError && (
              <span className="text-[11px] text-rose-600 dark:text-rose-400" role="alert">
                {gpsError}
              </span>
            )}
          </div>

          {gpsResults.length > 0 && !query && (
            <div className="rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200/70 dark:border-slate-700/70 divide-y divide-slate-200/60 dark:divide-slate-700/60 overflow-hidden">
              {gpsResults.map((item) => (
                <button
                  key={`gps-${item.station.id}`}
                  type="button"
                  onClick={() => {
                    onSelectStation(item.station, lineFilter);
                    onClose();
                  }}
                  className="w-full min-h-[46px] px-3.5 py-2 flex items-center justify-between gap-2 text-left hover:bg-slate-100 dark:hover:bg-slate-700/50 transition-colors cursor-pointer"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-slate-900 dark:text-white truncate">
                      {item.station.name}
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                      A {formatDistance(item.distanceKm)} · ~{item.walkMinutes} min andando
                    </p>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    {item.station.lines.map((lid) => (
                      <LineBadge key={lid} lineId={lid} size="sm" />
                    ))}
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Line filter segmented buttons */}
        <div className="px-5 pb-3 pt-1 flex items-center gap-1.5 overflow-x-auto no-scrollbar border-b border-slate-200/80 dark:border-slate-800">
          <button
            type="button"
            onClick={() => setLineFilter('ALL')}
            className={`min-h-[38px] px-3 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
              lineFilter === 'ALL'
                ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
            }`}
          >
            Todas
          </button>
          {LINE_ORDER.map((id) => {
            const active = lineFilter === id;
            const line = TRAM_LINES[id];
            return (
              <button
                key={id}
                type="button"
                onClick={() => setLineFilter(id)}
                className={`min-h-[38px] px-2.5 rounded-lg text-xs font-bold whitespace-nowrap shrink-0 transition-all cursor-pointer ${
                  active
                    ? 'shadow-sm ring-2 ring-inset ring-black/25 dark:ring-white/35'
                    : 'opacity-75 hover:opacity-100'
                }`}
                style={{
                  backgroundColor: line.color,
                  color: line.textColor,
                }}
              >
                {id}
              </button>
            );
          })}
        </div>

        {/* Station results list */}
        <div className="flex-1 overflow-y-auto overscroll-contain divide-y divide-slate-100 dark:divide-slate-800/80 pb-safe">
          {stations.length === 0 ? (
            <div className="px-6 py-12 text-center">
              <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                No se encontraron estaciones
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Prueba otro nombre o quita el filtro de línea.
              </p>
              <button
                type="button"
                onClick={() => {
                  setQuery('');
                  setLineFilter('ALL');
                }}
                className="mt-4 min-h-[40px] px-4 rounded-xl text-xs font-semibold bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900 cursor-pointer"
              >
                Mostrar todas las paradas
              </button>
            </div>
          ) : (
            stations.map((station) => {
              const isSelected = station.id === selectedStopId;
              return (
                <button
                  key={station.id}
                  type="button"
                  onClick={() => {
                    onSelectStation(station, lineFilter);
                    onClose();
                  }}
                  className={`w-full min-h-[60px] px-5 py-3 flex items-center justify-between gap-3 text-left transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-slate-100/90 dark:bg-slate-800/70'
                      : 'hover:bg-slate-50 dark:hover:bg-slate-800/40'
                  }`}
                >
                  <div className="min-w-0 flex-1">
                    <p className="text-sm md:text-[15px] font-semibold text-slate-900 dark:text-slate-100 truncate">
                      {station.name}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 truncate">
                      {station.municipality} · Zona {station.zone}
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    {station.lines.map((lid) => (
                      <LineBadge key={lid} lineId={lid} size="sm" />
                    ))}
                    <ChevronRight className="h-4 w-4 text-slate-400 ml-1" aria-hidden="true" />
                  </div>
                </button>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
