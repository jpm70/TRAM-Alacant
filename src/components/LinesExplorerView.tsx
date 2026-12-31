import { useState } from 'react';
import { ArrowLeftRight, ArrowRight, ChevronDown, ChevronUp } from 'lucide-react';
import { Direction, LINE_ORDER, LineId, STATION_MAP, TRAM_LINES } from '../data/tramNetwork';
import { getLineSummary, getLocalNow } from '../utils/schedule';
import { LineBadge } from './LineBadge';

interface LinesExplorerViewProps {
  now: Date;
  onOpenStop: (stopId: string, lineId: LineId, direction: Direction) => void;
}

export function LinesExplorerView({ now, onOpenStop }: LinesExplorerViewProps) {
  const [expandedLine, setExpandedLine] = useState<LineId | null>('L3');
  const [direction, setDirection] = useState<Direction>(0);
  const today = getLocalNow(now).dateKey;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
        <div>
          <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
            Red TRAM d&apos;Alacant
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            Explora todas las paradas de cada línea y pulsa una estación para ver sus próximas salidas.
          </p>
        </div>
        <p className="text-xs text-slate-500 dark:text-slate-400 whitespace-nowrap">
          6 líneas · L1, L2, L3, L4, L5 y L9
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-start">
        {LINE_ORDER.map((lineId) => {
          const line = TRAM_LINES[lineId];
          const isOpen = expandedLine === lineId;
          const { stops, offsets } = line.patterns[direction];
          const totalMin = offsets[offsets.length - 1];

          return (
            <section
              key={lineId}
              className="bg-white dark:bg-[#111827] rounded-2xl border border-slate-200/80 dark:border-slate-800 overflow-hidden"
            >
              <button
                type="button"
                onClick={() => setExpandedLine(isOpen ? null : lineId)}
                aria-expanded={isOpen}
                className="w-full p-5 flex items-start justify-between gap-4 text-left hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors cursor-pointer"
              >
                <div className="flex items-start gap-3.5 min-w-0">
                  <LineBadge lineId={lineId} size="lg" className="mt-0.5" />
                  <div className="min-w-0">
                    <h2 className="text-base md:text-lg font-bold text-slate-900 dark:text-slate-100 leading-snug">
                      {line.originName} — {line.destinationName}
                    </h2>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                      {line.zoneInfo} · {totalMin} min de trayecto · {stops.length} paradas
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
                      {getLineSummary(lineId, today)}
                    </p>
                  </div>
                </div>
                <span className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg text-slate-500 dark:text-slate-400 shrink-0">
                  {isOpen ? (
                    <ChevronUp className="h-5 w-5" />
                  ) : (
                    <ChevronDown className="h-5 w-5" />
                  )}
                </span>
              </button>

              {isOpen && (
                <div className="border-t border-slate-100 dark:border-slate-800 px-5 pb-5 pt-4">
                  {line.notes && (
                    <p className="text-xs text-slate-600 dark:text-slate-400 mb-4">
                      {line.notes}
                    </p>
                  )}
                  <button
                    type="button"
                    onClick={() => setDirection((d) => (d === 0 ? 1 : 0))}
                    className="mb-3 min-h-[44px] px-3.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <ArrowLeftRight className="h-4 w-4" aria-hidden="true" />
                    Hacia {direction === 0 ? line.destinationName : line.originName}
                  </button>
                  <ol className="space-y-0">
                    {stops.map((stopId, idx) => {
                      const station = STATION_MAP[stopId];
                      const isFirst = idx === 0;
                      const isLast = idx === stops.length - 1;
                      const otherLines = station.lines.filter((l) => l !== lineId);

                      return (
                        <li key={stopId} className="relative flex items-stretch">
                          {/* Track graphic */}
                          <div className="w-6 flex flex-col items-center shrink-0">
                            <span
                              className="w-0.5 flex-1"
                              style={{
                                backgroundColor: isFirst ? 'transparent' : line.color,
                              }}
                              aria-hidden="true"
                            />
                            <span
                              className={`h-3 w-3 rounded-full border-2 shrink-0 ${
                                isFirst || isLast ? 'bg-white dark:bg-[#111827]' : ''
                              }`}
                              style={{
                                borderColor: line.color,
                                backgroundColor: isFirst || isLast ? undefined : line.color,
                              }}
                              aria-hidden="true"
                            />
                            <span
                              className="w-0.5 flex-1"
                              style={{
                                backgroundColor: isLast ? 'transparent' : line.color,
                              }}
                              aria-hidden="true"
                            />
                          </div>

                          <button
                            type="button"
                            onClick={() => onOpenStop(stopId, lineId, isLast && !isFirst ? (direction === 0 ? 1 : 0) : direction)}
                            className="flex-1 min-h-[44px] pl-3 pr-2 py-2 flex items-center justify-between gap-3 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors text-left cursor-pointer group"
                          >
                            <div className="flex items-center gap-2 min-w-0">
                              <span className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                                {station.name}
                              </span>
                              {otherLines.length > 0 && (
                                <span className="text-[11px] text-slate-400 dark:text-slate-500 whitespace-nowrap">
                                  · {otherLines.join(' ')}
                                </span>
                              )}
                            </div>
                            <div className="flex items-center gap-2 shrink-0">
                              <span className="font-mono text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                                {offsets[idx] === 0 ? 'Salida' : `${offsets[idx]} min`}
                              </span>
                              <ArrowRight
                                className="h-3.5 w-3.5 text-slate-400 group-hover:text-slate-700 dark:group-hover:text-slate-200 transition-colors"
                                aria-hidden="true"
                              />
                            </div>
                          </button>
                        </li>
                      );
                    })}
                  </ol>
                </div>
              )}
            </section>
          );
        })}
      </div>
    </div>
  );
}
