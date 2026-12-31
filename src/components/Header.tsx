import { Moon, SlidersHorizontal, Sun, TramFront } from 'lucide-react';

export type ActiveTab = 'departures' | 'planner' | 'lines' | 'favorites';

interface HeaderProps {
  activeTab: ActiveTab;
  onSelectTab: (tab: ActiveTab) => void;
  favoritesCount: number;
  isDark: boolean;
  onToggleTheme: () => void;
  onOpenSettings: () => void;
  currentTimeLabel: string;
}

export function Header({
  activeTab,
  onSelectTab,
  favoritesCount,
  isDark,
  onToggleTheme,
  onOpenSettings,
  currentTimeLabel,
}: HeaderProps) {
  const navItems: Array<{ id: ActiveTab; label: string }> = [
    { id: 'departures', label: 'Salidas' },
    { id: 'planner', label: 'Viaje' },
    { id: 'lines', label: 'Líneas' },
    {
      id: 'favorites',
      label: favoritesCount > 0 ? `Favoritos (${favoritesCount})` : 'Favoritos',
    },
  ];

  return (
    <header className="sticky top-0 z-30 h-13 md:h-16 bg-white/90 dark:bg-[#0f172a]/90 backdrop-blur-md border-b border-slate-200/80 dark:border-slate-800/80 pt-safe">
      <div className="max-w-6xl mx-auto h-full px-4 md:px-6 flex items-center justify-between gap-3 md:gap-8">
        {/* Zone 1: Brand wordmark */}
        <button
          type="button"
          onClick={() => onSelectTab('departures')}
          className="flex items-center gap-2 text-slate-900 dark:text-slate-100 whitespace-nowrap shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-900 dark:focus-visible:ring-slate-300 rounded-lg py-1 cursor-pointer"
          aria-label="Ir a salidas de TRAM Alacant"
        >
          <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900">
            <TramFront className="h-4.5 w-4.5" strokeWidth={2.2} />
          </span>
          <span className="text-base md:text-lg font-extrabold tracking-tight">
            TRAM Alacant
          </span>
        </button>

        {/* Zone 2: Desktop nav links */}
        <nav
          aria-label="Navegación principal"
          className="hidden md:flex items-center gap-6 text-sm font-medium"
        >
          {navItems.map((item) => {
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                aria-current={active ? 'page' : undefined}
                className={`relative py-2 whitespace-nowrap shrink-0 transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-900 dark:focus-visible:ring-slate-300 rounded ${
                  active
                    ? 'text-slate-950 dark:text-white font-semibold'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                }`}
              >
                {item.label}
                {active && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-0 -bottom-[17px] h-0.5 bg-slate-900 dark:bg-slate-100 rounded-full"
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Clock + settings + theme toggle */}
        <div className="flex items-center gap-1 md:gap-2 shrink-0">
          <time
            className="hidden sm:inline font-mono text-xs md:text-sm font-medium text-slate-600 dark:text-slate-300 tabular-nums whitespace-nowrap mr-1"
            aria-label="Hora actual"
          >
            {currentTimeLabel}
          </time>
          <button
            type="button"
            onClick={onOpenSettings}
            aria-label="Abrir ajustes, temporada e importación JSON"
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-900 dark:focus-visible:ring-slate-300"
          >
            <SlidersHorizontal className="h-4.5 w-4.5" />
          </button>
          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={isDark ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-900 dark:focus-visible:ring-slate-300"
          >
            {isDark ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
          </button>
        </div>
      </div>
    </header>
  );
}
