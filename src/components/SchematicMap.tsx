import { LineId, STATION_MAP, TRAM_LINES } from '../data/tramNetwork';

interface SchematicMapProps {
  selectedStopId?: string;
  highlightedStopIds?: string[];
  onSelectStop: (stopId: string, lineId: LineId | 'ALL') => void;
}

interface MapNode {
  id: string;
  x: number;
  y: number;
  label: string;
  labelPos?: 'left' | 'right' | 'top' | 'bottom';
  hub?: boolean;
  primaryLine: LineId;
}

const MAP_NODES: MapNode[] = [
  // Zona A - Centro y enlaces
  { id: 'luceros', x: 100, y: 270, label: 'Luceros', labelPos: 'bottom', hub: true, primaryLine: 'L3' },
  { id: 'mercado', x: 155, y: 270, label: 'Mercado', labelPos: 'bottom', hub: true, primaryLine: 'L3' },
  { id: 'marq-castillo', x: 215, y: 270, label: 'MARQ-Castillo', labelPos: 'top', hub: true, primaryLine: 'L3' },
  { id: 'puerta-del-mar', x: 165, y: 345, label: 'Puerta del Mar', labelPos: 'bottom', primaryLine: 'L5' },
  { id: 'la-marina', x: 255, y: 345, label: 'La Marina', labelPos: 'bottom', primaryLine: 'L5' },
  { id: 'sangueta', x: 290, y: 270, label: 'Sangueta', labelPos: 'top', hub: true, primaryLine: 'L3' },
  { id: 'la-isleta', x: 350, y: 270, label: 'La Isleta', labelPos: 'bottom', hub: true, primaryLine: 'L3' },
  { id: 'albufereta', x: 410, y: 270, label: 'Albufereta', labelPos: 'bottom', hub: true, primaryLine: 'L3' },
  { id: 'lucentum', x: 470, y: 270, label: 'Lucentum', labelPos: 'top', hub: true, primaryLine: 'L3' },

  // L2 - San Vicent branch (up-left from MARQ)
  { id: 'goteta-plaza-mar-2', x: 215, y: 215, label: 'Goteta', labelPos: 'right', primaryLine: 'L2' },
  { id: 'hospital', x: 215, y: 160, label: 'Hospital', labelPos: 'right', primaryLine: 'L2' },
  { id: 'virgen-del-remedio', x: 185, y: 115, label: 'V. del Remedio', labelPos: 'left', primaryLine: 'L2' },
  { id: 'universitat', x: 130, y: 78, label: 'Universitat', labelPos: 'top', primaryLine: 'L2' },
  { id: 'san-vicent-del-raspeig', x: 68, y: 78, label: 'San Vicent', labelPos: 'bottom', primaryLine: 'L2' },

  // L3 - Costablanca / El Campello (middle-right upward)
  { id: 'condomina', x: 525, y: 235, label: 'Condomina', labelPos: 'right', primaryLine: 'L3' },
  { id: 'costablanca', x: 570, y: 200, label: 'Costa Blanca', labelPos: 'right', primaryLine: 'L3' },
  { id: 'muchavista', x: 615, y: 165, label: 'Muchavista', labelPos: 'right', primaryLine: 'L3' },
  { id: 'salesians', x: 655, y: 135, label: 'Salesians', labelPos: 'right', primaryLine: 'L3' },
  { id: 'el-campello', x: 695, y: 105, label: 'El Campello', labelPos: 'top', hub: true, primaryLine: 'L3' },

  // L4 / L5 - Playa San Juan branch (bottom-right)
  { id: 'miriam-blasco', x: 530, y: 315, label: 'Miriam Blasco', labelPos: 'left', primaryLine: 'L4' },
  { id: 'av-naciones', x: 590, y: 345, label: 'Av. Naciones', labelPos: 'left', primaryLine: 'L4' },
  { id: 'cabo-huertas', x: 650, y: 345, label: 'Cabo Huertas', labelPos: 'bottom', primaryLine: 'L4' },
  { id: 'holanda', x: 620, y: 300, label: 'Holanda', labelPos: 'top', primaryLine: 'L4' },
  { id: 'instituto', x: 675, y: 285, label: 'Instituto', labelPos: 'top', primaryLine: 'L4' },
  { id: 'plaza-de-la-coruna', x: 715, y: 315, label: 'Pl. La Coruña', labelPos: 'right', primaryLine: 'L4' },

  // Zona B - L1 to Benidorm (across top-right)
  { id: 'coveta-fuma', x: 765, y: 105, label: 'Coveta Fumà', labelPos: 'bottom', primaryLine: 'L1' },
  { id: 'vila-joiosa', x: 830, y: 105, label: 'Vila Joiosa', labelPos: 'top', primaryLine: 'L1' },
  { id: 'terra-mitica', x: 890, y: 105, label: 'Terra Mítica', labelPos: 'bottom', primaryLine: 'L1' },
  { id: 'benidorm', x: 945, y: 105, label: 'Benidorm', labelPos: 'top', hub: true, primaryLine: 'L1' },

  // Zona B/C - L9 to Dénia (downward right side)
  { id: 'altea', x: 945, y: 175, label: 'Altea', labelPos: 'left', primaryLine: 'L9' },
  { id: 'calp', x: 945, y: 240, label: 'Calp', labelPos: 'left', primaryLine: 'L9' },
  { id: 'teulada', x: 945, y: 300, label: 'Teulada', labelPos: 'left', primaryLine: 'L9' },
  { id: 'denia', x: 945, y: 355, label: 'Dénia', labelPos: 'left', primaryLine: 'L9' },
];

export function SchematicMap({
  selectedStopId,
  highlightedStopIds = [],
  onSelectStop,
}: SchematicMapProps) {
  const highlighted = new Set(highlightedStopIds);

  const labelOffset = (pos: MapNode['labelPos']) => {
    switch (pos) {
      case 'top':
        return { dx: 0, dy: -18, anchor: 'middle' as const };
      case 'bottom':
        return { dx: 0, dy: 27, anchor: 'middle' as const };
      case 'left':
        return { dx: -12, dy: 4, anchor: 'end' as const };
      case 'right':
      default:
        return { dx: 13, dy: 8, anchor: 'start' as const };
    }
  };

  return (
    <div className="bg-white dark:bg-[#111827] rounded-2xl border border-slate-200/80 dark:border-slate-800 overflow-hidden">
      <div className="px-4 md:px-5 py-3.5 border-b border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-base font-bold text-slate-900 dark:text-white">
            Plano esquemático de la red
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Pulsa cualquier estación para ver sus próximas salidas.
          </p>
        </div>
        <div className="flex items-center gap-3 text-[11px] font-medium text-slate-500 dark:text-slate-400">
          <span>Zona A</span>
          <span>·</span>
          <span>Zona B</span>
          <span>·</span>
          <span>Zona C</span>
        </div>
      </div>

      <div className="overflow-x-auto p-3 md:p-4">
        <svg
          viewBox="0 0 1030 410"
          className="w-full min-w-[680px] h-auto select-none"
          role="img"
          aria-label="Mapa esquemático interactivo de las líneas L1, L2, L3, L4, L5 y L9 de TRAM Alacant"
        >
          {/* Subtle zone bands */}
          <rect x="20" y="25" width="778" height="360" rx="18" className="fill-slate-50 dark:fill-slate-900/50" />
          <text x="38" y="48" className="fill-slate-400 dark:fill-slate-500 text-[11px] font-semibold">ZONA A · Alicante y área metropolitana</text>

          <rect x="806" y="25" width="204" height="175" rx="18" className="fill-amber-50/45 dark:fill-amber-500/5" />
          <text x="820" y="48" className="fill-slate-400 dark:fill-slate-500 text-[11px] font-semibold">ZONA B · Marina Baixa</text>

          <rect x="806" y="208" width="204" height="177" rx="18" className="fill-sky-50/50 dark:fill-sky-500/5" />
          <text x="820" y="376" className="fill-slate-400 dark:fill-slate-500 text-[11px] font-semibold">ZONA C · Marina Alta</text>

          {/* L1 (Red) */}
          <path
            d="M 100 264 L 468 264 L 692 100 L 695 105 L 945 105"
            fill="none"
            stroke={TRAM_LINES.L1.color}
            strokeWidth="5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {/* L2 (Green) */}
          <path
            d="M 100 278 L 215 278 L 215 160 L 185 115 L 130 78 L 68 78"
            fill="none"
            stroke={TRAM_LINES.L2.color}
            strokeWidth="5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {/* L3 (Amber) */}
          <path
            d="M 100 270 L 470 270 L 695 105"
            fill="none"
            stroke={TRAM_LINES.L3.color}
            strokeWidth="6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {/* L4 (Blue) */}
          <path
            d="M 100 276 L 470 276 L 530 315 L 590 345 L 650 345 L 715 315 L 675 285 L 620 300 L 590 345"
            fill="none"
            stroke={TRAM_LINES.L4.color}
            strokeWidth="4.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {/* L5 (Cyan) */}
          <path
            d="M 165 345 L 255 345 L 290 282 L 467 282 L 527 321 L 588 351 L 652 351 L 719 319 L 675 280 L 616 296 L 586 345"
            fill="none"
            stroke={TRAM_LINES.L5.color}
            strokeWidth="4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {/* L9 (Charcoal) */}
          <path
            d="M 945 105 L 945 355"
            fill="none"
            stroke={TRAM_LINES.L9.color}
            strokeWidth="5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {/* Station nodes */}
          {MAP_NODES.map((node) => {
            const isSelected = node.id === selectedStopId;
            const isHighlighted = highlighted.has(node.id);
            const { dx, dy, anchor } = labelOffset(node.labelPos);
            const lineColor = TRAM_LINES[node.primaryLine].color;
            const station = STATION_MAP[node.id];

            return (
              <g
                key={node.id}
                role="button"
                tabIndex={0}
                aria-label={`Abrir horarios de ${station?.name ?? node.label}`}
                className="cursor-pointer focus:outline-none group"
                onClick={() => onSelectStop(node.id, station.lines.length > 1 ? 'ALL' : station.lines[0])}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onSelectStop(node.id, station.lines.length > 1 ? 'ALL' : station.lines[0]);
                  }
                }}
              >
                {/* Hit area for easy touch tapping */}
                <circle cx={node.x} cy={node.y} r="16" fill="transparent" />

                {(isSelected || isHighlighted) && (
                  <circle
                    cx={node.x}
                    cy={node.y}
                    r="11"
                    fill={lineColor}
                    opacity="0.3"
                  />
                )}

                <circle
                  cx={node.x}
                  cy={node.y}
                  r={node.hub || isSelected ? 7.5 : 5.5}
                  className={`fill-white dark:fill-[#111827] ${
                    isSelected || (node.hub && !isHighlighted) ? 'stroke-slate-900 dark:stroke-slate-100' : ''
                  }`}
                  stroke={lineColor}
                  strokeWidth={isSelected ? 3.5 : node.hub ? 2.5 : 2.2}
                />

                <text
                  x={node.x + dx}
                  y={node.y + dy}
                  textAnchor={anchor}
                  className={`text-[10.5px] transition-colors ${
                    isSelected || isHighlighted || node.hub
                      ? 'fill-slate-900 dark:fill-white font-bold'
                      : 'fill-slate-600 dark:fill-slate-300 font-medium group-hover:fill-slate-950 dark:group-hover:fill-white'
                  }`}
                >
                  {node.label}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      {/* Compact color legend */}
      <div className="px-4 md:px-5 py-3 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-slate-600 dark:text-slate-400">
        {(['L1', 'L2', 'L3', 'L4', 'L5', 'L9'] as LineId[]).map((lid) => (
          <span key={lid} className="inline-flex items-center gap-1.5 whitespace-nowrap">
            <span
              className="h-2.5 w-4 rounded-sm shrink-0"
              style={{ backgroundColor: TRAM_LINES[lid].color }}
              aria-hidden="true"
            />
            <span className="font-semibold text-slate-800 dark:text-slate-200">{lid}</span>
            <span className="hidden sm:inline">{TRAM_LINES[lid].destinationName}</span>
          </span>
        ))}
      </div>
    </div>
  );
}
