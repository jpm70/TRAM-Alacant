import { useEffect } from 'react';
import { X } from 'lucide-react';
import { TIMETABLE } from '../data/tramNetwork';
import { formatDateShort } from '../utils/schedule';
import { PWAInstallButton } from './PWAInstallButton';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  walkMinutes: number;
  onChangeWalkMinutes: (minutes: number) => void;
}

export function SettingsModal({
  isOpen,
  onClose,
  walkMinutes,
  onChangeWalkMinutes,
}: SettingsModalProps) {
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end md:items-center justify-center bg-slate-950/50 backdrop-blur-sm p-0 md:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full md:max-w-lg bg-white dark:bg-[#111827] rounded-t-3xl md:rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xl max-h-[88dvh] flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="md:hidden pt-3 pb-1 flex justify-center">
          <span className="w-10 h-1.5 rounded-full bg-slate-300 dark:bg-slate-700" aria-hidden="true" />
        </div>

        <div className="px-5 py-3 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3">
          <h2
            id="settings-modal-title"
            className="text-lg font-bold text-slate-900 dark:text-white"
          >
            Ajustes
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar ajustes"
            className="min-h-[44px] min-w-[44px] -mr-2 flex items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="p-5 space-y-6 overflow-y-auto pb-safe">
          {/* Default walking time */}
          <section className="space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor="walk-minutes-range"
                className="text-sm font-bold text-slate-900 dark:text-white"
              >
                Tiempo andando hasta la parada
              </label>
              <span className="font-mono text-sm font-bold text-slate-900 dark:text-white tabular-nums">
                {walkMinutes === 0 ? 'Desactivado' : `${walkMinutes} min`}
              </span>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Te marca qué tram alcanzas de verdad y cuándo salir de casa o de la playa.
            </p>
            <input
              id="walk-minutes-range"
              type="range"
              min={0}
              max={25}
              step={1}
              value={walkMinutes}
              onChange={(e) => onChangeWalkMinutes(Number(e.target.value))}
              className="w-full accent-slate-900 dark:accent-slate-100 cursor-pointer"
            />
            <div className="flex justify-between text-[11px] text-slate-400 tabular-nums">
              <span>0 min</span>
              <span>5</span>
              <span>10</span>
              <span>15</span>
              <span>20</span>
              <span>25 min</span>
            </div>
          </section>

          <section className="space-y-2 pt-4 border-t border-slate-100 dark:border-slate-800">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">Datos del horario</h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
              Horario oficial que publica FGV (GTFS de TRAM d&apos;Alacant), descargado el{' '}
              <strong>{formatDateShort(TIMETABLE.checkedAt)}</strong> y con trenes hasta el{' '}
              <strong>{formatDateShort(TIMETABLE.validTo)}</strong>. Son horas previstas: no incluyen
              retrasos ni incidencias.
            </p>
          </section>

          {/* Install PWA */}
          <section className="pt-4 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                Aplicación sin conexión
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Guárdala en la pantalla de inicio para abrirla en el túnel sin cobertura.
              </p>
            </div>
            <PWAInstallButton />
          </section>
        </div>
      </div>
    </div>
  );
}
