import { LineId, TRAM_LINES } from '../data/tramNetwork';

interface LineBadgeProps {
  lineId: LineId;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

export function LineBadge({ lineId, size = 'md', className = '' }: LineBadgeProps) {
  const line = TRAM_LINES[lineId];
  const sizeClass =
    size === 'sm'
      ? 'h-6 min-w-[2.1rem] px-1.5 text-xs rounded-md'
      : size === 'lg'
        ? 'h-9 min-w-[3rem] px-2.5 text-base rounded-lg'
        : 'h-7 min-w-[2.4rem] px-2 text-sm rounded-md';

  return (
    <span
      className={`inline-flex items-center justify-center font-bold tracking-tight tabular-nums shrink-0 ${sizeClass} ${className}`}
      style={{ backgroundColor: line.color, color: line.textColor }}
    >
      {line.shortName}
    </span>
  );
}
