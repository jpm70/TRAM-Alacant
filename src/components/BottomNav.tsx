import { Clock, Map, Route, Star } from 'lucide-react';
import { ActiveTab } from './Header';

interface BottomNavProps {
  activeTab: ActiveTab;
  onSelectTab: (tab: ActiveTab) => void;
  favoritesCount: number;
}

export function BottomNav({ activeTab, onSelectTab, favoritesCount }: BottomNavProps) {
  const items: Array<{ id: ActiveTab; label: string; icon: typeof Clock }> = [
    { id: 'departures', label: 'Salidas', icon: Clock },
    { id: 'planner', label: 'Viaje', icon: Route },
    { id: 'lines', label: 'Líneas', icon: Map },
    { id: 'favorites', label: 'Favoritos', icon: Star },
  ];

  return (
    <nav
      aria-label="Navegación móvil"
      className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 dark:bg-[#0f172a]/95 backdrop-blur-md border-t border-slate-200 dark:border-slate-800 pb-safe"
    >
      <div className="grid grid-cols-4 h-14">
        {items.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectTab(item.id)}
              aria-current={active ? 'page' : undefined}
              className={`min-h-[44px] flex flex-col items-center justify-center gap-0.5 transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-slate-900 dark:focus-visible:ring-slate-300 ${
                active
                  ? 'text-slate-950 dark:text-white'
                  : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              <span className="relative inline-flex items-center justify-center">
                <Icon
                  className="h-5 w-5"
                  strokeWidth={active ? 2.4 : 1.9}
                  fill={item.id === 'favorites' && active ? 'currentColor' : 'none'}
                />
                {item.id === 'favorites' && favoritesCount > 0 && (
                  <span className="absolute -top-1 -right-2.5 text-[10px] font-bold tabular-nums leading-none text-slate-900 dark:text-slate-100">
                    {favoritesCount}
                  </span>
                )}
              </span>
              <span className={`text-[11px] leading-tight whitespace-nowrap ${active ? 'font-bold' : 'font-medium'}`}>
                {item.label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
