import { useEffect, useMemo, useState } from 'react';
import { BellRing, X } from 'lucide-react';
import {
  DEFAULT_LINE_ID,
  DEFAULT_STOP_ID,
  DayType,
  Direction,
  LineId,
  STATION_MAP,
  TramStation,
} from './data/tramNetwork';
import {
  FavoriteRoute,
  SeasonMode,
  formatClockTime,
  getFavoriteKey,
  parseFavorites,
  toggleFavorite,
} from './utils/schedule';
import {
  CustomScheduleOverrides,
  decodeRouteHash,
  encodeRouteHash,
  findNearestStations,
  formatDistance,
  parseCustomScheduleOverrides,
} from './utils/transitFeatures';
import { requestBrowserNotification, triggerTramAlarm } from './utils/alarm';
import { ActiveTab, Header } from './components/Header';
import { BottomNav } from './components/BottomNav';
import { ActiveAlarm, DeparturesView } from './components/DeparturesView';
import { JourneyPlannerView } from './components/JourneyPlannerView';
import { LinesExplorerView } from './components/LinesExplorerView';
import { FavoritesView } from './components/FavoritesView';
import { StationPickerModal } from './components/StationPickerModal';
import { SettingsModal } from './components/SettingsModal';
import { OfflineBanner } from './components/OfflineBanner';

const STORAGE_FAVS_KEY = 'tram-alacant-favorites-v1';
const STORAGE_LAST_KEY = 'tram-alacant-last-v1';
const STORAGE_THEME_KEY = 'tram-alacant-theme-v1';
const STORAGE_SEASON_KEY = 'tram-alacant-season-v1';
const STORAGE_WALK_KEY = 'tram-alacant-walk-v1';
const STORAGE_OVERRIDES_KEY = 'tram-alacant-overrides-v1';

interface SavedSelection {
  stopId: string;
  lineSelection: LineId | 'ALL';
  direction: Direction;
}

function loadInitialSelection(): SavedSelection {
  // 1. Deep-link URL hash takes precedence (#costablanca/L3/luceros)
  const fromHash = decodeRouteHash(window.location.hash);
  if (fromHash) {
    return fromHash;
  }

  // 2. Otherwise fall back to last viewed station in localStorage
  try {
    const raw = window.localStorage.getItem(STORAGE_LAST_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed.stopId === 'string' && STATION_MAP[parsed.stopId]) {
        const station = STATION_MAP[parsed.stopId];
        const validLine =
          parsed.lineSelection === 'ALL' || station.lines.includes(parsed.lineSelection)
            ? parsed.lineSelection
            : station.lines[0];
        return {
          stopId: parsed.stopId,
          lineSelection: validLine,
          direction: parsed.direction === 1 ? 1 : 0,
        };
      }
    }
  } catch {
    // ignore
  }

  return {
    stopId: DEFAULT_STOP_ID,
    lineSelection: DEFAULT_LINE_ID,
    direction: 0,
  };
}

function loadInitialTheme(): boolean {
  try {
    const stored = window.localStorage.getItem(STORAGE_THEME_KEY);
    if (stored === 'dark') return true;
    if (stored === 'light') return false;
  } catch {
    // ignore
  }
  return false;
}

function loadInitialSeason(): SeasonMode {
  try {
    return window.localStorage.getItem(STORAGE_SEASON_KEY) === 'verano'
      ? 'verano'
      : 'normal';
  } catch {
    return 'normal';
  }
}

function loadInitialWalk(): number {
  try {
    const val = Number(window.localStorage.getItem(STORAGE_WALK_KEY));
    if (Number.isFinite(val) && val >= 0 && val <= 30) return val;
  } catch {
    // ignore
  }
  return 0;
}

function loadInitialOverrides(): CustomScheduleOverrides | null {
  try {
    const raw = window.localStorage.getItem(STORAGE_OVERRIDES_KEY);
    if (!raw) return null;
    const parsed = parseCustomScheduleOverrides(raw);
    return parsed.ok ? parsed.data : null;
  } catch {
    return null;
  }
}

export default function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('departures');
  const [selection, setSelection] = useState<SavedSelection>(() => loadInitialSelection());
  const [dayTypeOverride, setDayTypeOverride] = useState<DayType | null>(null);
  const [season, setSeason] = useState<SeasonMode>(() => loadInitialSeason());
  const [walkMinutes, setWalkMinutes] = useState<number>(() => loadInitialWalk());
  const [customOverrides, setCustomOverrides] = useState<CustomScheduleOverrides | null>(() =>
    loadInitialOverrides()
  );
  const [isPickerOpen, setIsPickerOpen] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isDark, setIsDark] = useState<boolean>(() => loadInitialTheme());
  const [now, setNow] = useState<Date>(() => new Date());
  const [gpsStatus, setGpsStatus] = useState<string | null>(null);
  const [activeAlarm, setActiveAlarm] = useState<ActiveAlarm | null>(null);
  const [alarmBanner, setAlarmBanner] = useState<string | null>(null);
  const [favorites, setFavorites] = useState<FavoriteRoute[]>(() => {
    try {
      return parseFavorites(window.localStorage.getItem(STORAGE_FAVS_KEY));
    } catch {
      return [];
    }
  });

  // Live 1-second clock tick
  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(id);
  }, []);

  // Alarm watcher (triggers chime + vibration + notification + banner)
  useEffect(() => {
    if (!activeAlarm) return;
    if (now.getTime() >= activeAlarm.triggerAtMs) {
      const msg = `¡Sal ya! Tu ${activeAlarm.lineId} hacia ${activeAlarm.destination} sale de ${activeAlarm.stopName} a las ${activeAlarm.departureTime}.`;
      triggerTramAlarm();
      requestBrowserNotification('TRAM Alacant · Hora de salir', msg);
      setAlarmBanner(msg);
      setActiveAlarm(null);
    }
  }, [now, activeAlarm]);

  // Listen to browser hash navigation (back/forward or pasted links)
  useEffect(() => {
    const onHashChange = () => {
      const decoded = decodeRouteHash(window.location.hash);
      if (decoded) {
        setSelection(decoded);
        setActiveTab('departures');
      }
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  // Sync URL hash & last selection persistence
  useEffect(() => {
    const nextHash = encodeRouteHash(
      selection.stopId,
      selection.lineSelection,
      selection.direction
    );
    if (window.location.hash !== nextHash) {
      window.history.replaceState(null, '', nextHash);
    }
    try {
      window.localStorage.setItem(STORAGE_LAST_KEY, JSON.stringify(selection));
    } catch {
      // ignore
    }
  }, [selection]);

  // Sync dark mode class
  useEffect(() => {
    document.documentElement.classList.toggle('dark', isDark);
    try {
      window.localStorage.setItem(STORAGE_THEME_KEY, isDark ? 'dark' : 'light');
    } catch {
      // ignore
    }
  }, [isDark]);

  // Persist favorites, season, walk time, custom schedule JSON
  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_FAVS_KEY, JSON.stringify(favorites));
    } catch {
      // ignore
    }
  }, [favorites]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_SEASON_KEY, season);
    } catch {
      // ignore
    }
  }, [season]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_WALK_KEY, String(walkMinutes));
    } catch {
      // ignore
    }
  }, [walkMinutes]);

  const handleSaveOverrides = (next: CustomScheduleOverrides | null) => {
    setCustomOverrides(next);
    try {
      if (next) {
        window.localStorage.setItem(STORAGE_OVERRIDES_KEY, JSON.stringify(next));
      } else {
        window.localStorage.removeItem(STORAGE_OVERRIDES_KEY);
      }
    } catch {
      // ignore
    }
  };

  const currentFavoriteRoute: FavoriteRoute = useMemo(
    () => ({
      stopId: selection.stopId,
      lineId: selection.lineSelection,
      direction: selection.direction,
    }),
    [selection]
  );

  const isCurrentFavorite = useMemo(() => {
    const key = getFavoriteKey(currentFavoriteRoute);
    return favorites.some((f) => getFavoriteKey(f) === key);
  }, [favorites, currentFavoriteRoute]);

  const handleLocateNearest = () => {
    if (!navigator.geolocation) {
      setGpsStatus('Tu navegador no admite geolocalización.');
      return;
    }
    setGpsStatus('Buscando la parada más cercana...');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const nearest = findNearestStations(pos.coords.latitude, pos.coords.longitude, 1);
        if (nearest[0]) {
          const item = nearest[0];
          setSelection({
            stopId: item.station.id,
            lineSelection: item.station.lines.includes(selection.lineSelection as LineId)
              ? selection.lineSelection
              : item.station.lines[0],
            direction: selection.direction,
          });
          setGpsStatus(
            `Parada más cercana: ${item.station.name} (${formatDistance(item.distanceKm)} · ~${item.walkMinutes} min andando)`
          );
          window.setTimeout(() => setGpsStatus(null), 6000);
        } else {
          setGpsStatus('No se encontraron paradas cercanas.');
        }
      },
      () => {
        setGpsStatus('Permiso de ubicación denegado. Puedes elegirla en el buscador.');
        window.setTimeout(() => setGpsStatus(null), 5000);
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  const handleShareLink = async (): Promise<boolean> => {
    const hash = encodeRouteHash(
      selection.stopId,
      selection.lineSelection,
      selection.direction
    );
    const shareUrl = `${window.location.origin}${window.location.pathname}${hash}`;
    const stationName = STATION_MAP[selection.stopId]?.name ?? 'TRAM Alacant';

    if (navigator.share) {
      try {
        await navigator.share({
          title: `${stationName} · TRAM Alacant`,
          text: `Próximos horarios del TRAM en ${stationName}`,
          url: shareUrl,
        });
        return true;
      } catch {
        // user cancelled or not supported — fall through to clipboard
      }
    }

    try {
      await navigator.clipboard.writeText(shareUrl);
      return true;
    } catch {
      return false;
    }
  };

  const handleToggleAlarm = (alarm: ActiveAlarm | null) => {
    setActiveAlarm(alarm);
    if (alarm && typeof Notification !== 'undefined' && Notification.permission === 'default') {
      Notification.requestPermission().catch(() => {});
    }
  };

  const handleSelectStation = (station: TramStation, filterLine: LineId | 'ALL') => {
    let nextLine: LineId | 'ALL';
    if (filterLine !== 'ALL' && station.lines.includes(filterLine)) {
      nextLine = filterLine;
    } else if (
      selection.lineSelection !== 'ALL' &&
      station.lines.includes(selection.lineSelection)
    ) {
      nextLine = selection.lineSelection;
    } else {
      nextLine = station.lines[0];
    }
    setSelection({
      stopId: station.id,
      lineSelection: nextLine,
      direction: selection.direction,
    });
    setActiveTab('departures');
  };

  const handleOpenStop = (stopId: string, lineId: LineId, dir: Direction = 0) => {
    setSelection({
      stopId,
      lineSelection: lineId,
      direction: dir,
    });
    setActiveTab('departures');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenFavorite = (fav: FavoriteRoute) => {
    setSelection({
      stopId: fav.stopId,
      lineSelection: fav.lineId,
      direction: fav.direction,
    });
    setActiveTab('departures');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="min-h-dvh flex flex-col bg-[#f5f6f8] dark:bg-[#0b1120] text-slate-900 dark:text-slate-100">
      <Header
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        favoritesCount={favorites.length}
        isDark={isDark}
        onToggleTheme={() => setIsDark((prev) => !prev)}
        onOpenSettings={() => setIsSettingsOpen(true)}
        currentTimeLabel={formatClockTime(now)}
      />

      <OfflineBanner />

      {alarmBanner && (
        <div
          role="alert"
          className="bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900 px-4 py-3 text-sm font-semibold"
        >
          <div className="max-w-6xl mx-auto flex items-center justify-between gap-3">
            <span className="flex items-center gap-2">
              <BellRing className="h-4.5 w-4.5 shrink-0" aria-hidden="true" />
              {alarmBanner}
            </span>
            <button
              type="button"
              onClick={() => setAlarmBanner(null)}
              aria-label="Cerrar aviso"
              className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg hover:bg-white/10 dark:hover:bg-black/10 cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      <main className="flex-1 w-full max-w-6xl mx-auto px-4 md:px-6 pt-5 md:pt-7 pb-24 md:pb-12">
        {activeTab === 'departures' && (
          <DeparturesView
            stopId={selection.stopId}
            lineSelection={selection.lineSelection}
            direction={selection.direction}
            dayTypeOverride={dayTypeOverride}
            season={season}
            walkMinutes={walkMinutes}
            customOverrides={customOverrides}
            now={now}
            isFavorite={isCurrentFavorite}
            activeAlarm={activeAlarm}
            gpsStatus={gpsStatus}
            onLocateNearest={handleLocateNearest}
            onOpenStationPicker={() => setIsPickerOpen(true)}
            onSelectLine={(line) =>
              setSelection((prev) => ({ ...prev, lineSelection: line }))
            }
            onSelectStop={(id, lid) => handleOpenStop(id, lid, selection.direction)}
            onSwapDirection={() =>
              setSelection((prev) => ({
                ...prev,
                direction: prev.direction === 0 ? 1 : 0,
              }))
            }
            onChangeDayType={setDayTypeOverride}
            onToggleFavorite={() =>
              setFavorites((prev) => toggleFavorite(prev, currentFavoriteRoute))
            }
            onToggleAlarm={handleToggleAlarm}
            onShareLink={handleShareLink}
            onOpenSettings={() => setIsSettingsOpen(true)}
          />
        )}

        {activeTab === 'planner' && (
          <JourneyPlannerView
            initialFromId={selection.stopId}
            now={now}
            dayTypeOverride={dayTypeOverride}
            season={season}
            customOverrides={customOverrides ?? undefined}
            onOpenStop={handleOpenStop}
          />
        )}

        {activeTab === 'lines' && (
          <LinesExplorerView onOpenStop={(id, lid) => handleOpenStop(id, lid, 0)} />
        )}

        {activeTab === 'favorites' && (
          <FavoritesView
            favorites={favorites}
            now={now}
            dayTypeOverride={dayTypeOverride ?? undefined}
            season={season}
            customOverrides={customOverrides ?? undefined}
            onOpenFavorite={handleOpenFavorite}
            onRemoveFavorite={(fav) => {
              const key = getFavoriteKey(fav);
              setFavorites((prev) => prev.filter((item) => getFavoriteKey(item) !== key));
            }}
            onAddSuggestion={(fav) =>
              setFavorites((prev) => {
                const key = getFavoriteKey(fav);
                if (prev.some((item) => getFavoriteKey(item) === key)) return prev;
                return [fav, ...prev];
              })
            }
          />
        )}
      </main>

      <footer className="hidden md:block border-t border-slate-200/70 dark:border-slate-800/70 py-5 px-6">
        <div className="max-w-6xl mx-auto flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
          <span>TRAM Alacant · PWA offline y sin servidor</span>
          <span>Datos base orientativos · Compatible con GitHub Pages</span>
        </div>
      </footer>

      <BottomNav
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        favoritesCount={favorites.length}
      />

      <StationPickerModal
        isOpen={isPickerOpen}
        onClose={() => setIsPickerOpen(false)}
        selectedStopId={selection.stopId}
        initialLineFilter="ALL"
        onSelectStation={handleSelectStation}
      />

      <SettingsModal
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
        season={season}
        onChangeSeason={setSeason}
        walkMinutes={walkMinutes}
        onChangeWalkMinutes={setWalkMinutes}
        customOverrides={customOverrides}
        onSaveCustomOverrides={handleSaveOverrides}
      />
    </div>
  );
}
