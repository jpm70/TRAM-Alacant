import { TriangleAlert } from 'lucide-react';
import { TIMETABLE } from '../data/tramNetwork';
import { addDays, formatDateShort, getLocalNow, hasTimetable } from '../utils/schedule';

const STALE_DAYS = 14;

/** Avisa si el horario guardado ya no cubre hoy o lleva demasiado sin renovarse. */
export function TimetableNotice({ now }: { now: Date }) {
  const today = getLocalNow(now).dateKey;
  const expired = !hasTimetable(today);
  if (!expired && today <= addDays(TIMETABLE.checkedAt, STALE_DAYS)) return null;

  return (
    <div
      role="status"
      className="bg-amber-100 text-amber-950 dark:bg-amber-500/20 dark:text-amber-200 border-b border-amber-200 dark:border-amber-500/30 px-4 py-2 text-xs font-medium flex items-center justify-center gap-2"
    >
      <TriangleAlert className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span>
        {expired
          ? 'El horario guardado no cubre el día de hoy.'
          : `El horario guardado es del ${formatDateShort(TIMETABLE.checkedAt)} y puede haber cambiado.`}{' '}
        Abre la app con conexión para renovarlo.
      </span>
    </div>
  );
}
