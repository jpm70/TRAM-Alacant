import { useRef, useState } from 'react';
import { Download, RotateCcw, Sun, Upload, X } from 'lucide-react';
import {
  CustomScheduleOverrides,
  exportCurrentSchedulesTemplate,
  parseCustomScheduleOverrides,
} from '../utils/transitFeatures';
import { SeasonMode } from '../utils/schedule';
import { PWAInstallButton } from './PWAInstallButton';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  season: SeasonMode;
  onChangeSeason: (season: SeasonMode) => void;
  walkMinutes: number;
  onChangeWalkMinutes: (minutes: number) => void;
  customOverrides: CustomScheduleOverrides | null;
  onSaveCustomOverrides: (overrides: CustomScheduleOverrides | null) => void;
}

export function SettingsModal({
  isOpen,
  onClose,
  season,
  onChangeSeason,
  walkMinutes,
  onChangeWalkMinutes,
  customOverrides,
  onSaveCustomOverrides,
}: SettingsModalProps) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [jsonText, setJsonText] = useState('');
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; msg: string } | null>(null);

  if (!isOpen) return null;

  const applyJson = (raw: string) => {
    const res = parseCustomScheduleOverrides(raw);
    if (!res.ok) {
      setFeedback({ type: 'err', msg: res.error });
      return;
    }
    onSaveCustomOverrides(res.data);
    setFeedback({
      type: 'ok',
      msg: `Horarios personalizados aplicados (${res.linesCount} ${res.linesCount === 1 ? 'línea' : 'líneas'}).`,
    });
    setJsonText('');
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const content = await file.text();
      applyJson(content);
    } catch {
      setFeedback({ type: 'err', msg: 'No se pudo leer el archivo seleccionado.' });
    }
    e.target.value = '';
  };

  const handleDownloadTemplate = () => {
    const json = exportCurrentSchedulesTemplate();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'tram-alacant-horarios-l3.json';
    a.click();
    URL.revokeObjectURL(url);
  };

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
            Ajustes y horarios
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
          {/* Season / Tramnochador */}
          <section className="space-y-2.5">
            <div className="flex items-center gap-2">
              <Sun className="h-4 w-4 text-slate-600 dark:text-slate-400" aria-hidden="true" />
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                Temporada y servicio nocturno
              </h3>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Activa el modo verano / Fogueres para ampliar L1, L2, L3 y L4 hasta las 02:30 (Tramnochador).
            </p>
            <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-slate-100 dark:bg-slate-800">
              <button
                type="button"
                onClick={() => onChangeSeason('normal')}
                aria-pressed={season === 'normal'}
                className={`min-h-[40px] rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                  season === 'normal'
                    ? 'bg-white dark:bg-[#111827] text-slate-950 dark:text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                Horario habitual
              </button>
              <button
                type="button"
                onClick={() => onChangeSeason('verano')}
                aria-pressed={season === 'verano'}
                className={`min-h-[40px] rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                  season === 'verano'
                    ? 'bg-white dark:bg-[#111827] text-slate-950 dark:text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                Verano · Tramnochador
              </button>
            </div>
          </section>

          {/* Default walking time */}
          <section className="space-y-2.5 pt-4 border-t border-slate-100 dark:border-slate-800">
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

          {/* Custom JSON Schedule Import */}
          <section className="space-y-3 pt-4 border-t border-slate-100 dark:border-slate-800">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                Importar horarios propios (JSON)
              </h3>
              {customOverrides && (
                <button
                  type="button"
                  onClick={() => {
                    onSaveCustomOverrides(null);
                    setFeedback({ type: 'ok', msg: 'Horarios restablecidos a los valores base.' });
                  }}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-rose-600 dark:text-rose-400 cursor-pointer"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  Restablecer
                </button>
              )}
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Actualiza frecuencias sin tocar código cuando FGV publique nuevos horarios o servicios especiales.
            </p>

            <div className="flex flex-wrap gap-2">
              <input
                ref={fileRef}
                type="file"
                accept="application/json,.json"
                onChange={handleFileChange}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className="min-h-[42px] px-3.5 rounded-xl bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                Subir archivo JSON
              </button>
              <button
                type="button"
                onClick={handleDownloadTemplate}
                className="min-h-[42px] px-3.5 rounded-xl bg-slate-100 text-slate-800 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-200 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                Descargar plantilla L3
              </button>
            </div>

            <div className="space-y-2">
              <label htmlFor="json-paste-input" className="sr-only">
                Pegar JSON de horarios
              </label>
              <textarea
                id="json-paste-input"
                rows={3}
                value={jsonText}
                onChange={(e) => setJsonText(e.target.value)}
                placeholder='O pega JSON aquí, ej. {"L3":{"laborable":{"outbound":[{"startMinutes":360,"endMinutes":1380,"everyMinutes":20}]}}}'
                className="w-full rounded-xl bg-slate-100 dark:bg-slate-800/80 p-3 font-mono text-[11px] text-slate-900 dark:text-slate-100 placeholder:text-slate-500 border border-transparent focus:border-slate-900 dark:focus:border-slate-400 focus:outline-none"
              />
              {jsonText.trim() && (
                <button
                  type="button"
                  onClick={() => applyJson(jsonText)}
                  className="min-h-[40px] px-4 rounded-xl bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900 text-xs font-semibold cursor-pointer"
                >
                  Aplicar JSON pegado
                </button>
              )}
            </div>

            {feedback && (
              <p
                role="status"
                className={`text-xs font-medium ${
                  feedback.type === 'ok'
                    ? 'text-emerald-700 dark:text-emerald-400'
                    : 'text-rose-600 dark:text-rose-400'
                }`}
              >
                {feedback.msg}
              </p>
            )}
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
