import { CalendarIcon, FlameIcon } from '../../components/Icons';
import { formatHours } from '../../engine/scheduleSubtree';
import type { SubtreeSchedule } from '../../types/plan';

interface SubtreeDrawerProps {
  schedule: SubtreeSchedule;
  isOpen: boolean;
  accent?: 'default' | 'sage';
}

export function SubtreeDrawer({
  schedule,
  isOpen,
  accent = 'default',
}: SubtreeDrawerProps) {
  return (
    <div
      aria-hidden={!isOpen}
      className={`grid transition-[grid-template-rows,opacity] duration-250 ease-out ${
        isOpen
          ? 'mt-3 grid-rows-[1fr] opacity-100'
          : 'pointer-events-none invisible grid-rows-[0fr] opacity-0'
      }`}
    >
      <div className="overflow-hidden">
        <div
          className={`rounded-xl border p-3 ${
            accent === 'sage'
              ? 'border-line-strong/80 bg-paper/90'
              : 'border-line bg-field/70'
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-line/80 text-[11px] font-mono-label text-muted">
            <span className="inline-flex items-center gap-1.5 text-ink font-medium">
              <CalendarIcon className="h-3.5 w-3.5 text-sage-ink" />
              {formatHours(schedule.totalHours)} total ·{' '}
              {schedule.totalDays} {schedule.totalDays === 1 ? 'day' : 'days'}
            </span>
            <span className="inline-flex items-center gap-1">
              <FlameIcon className="h-3.5 w-3.5 text-amber-bar" filled />
              {formatHours(schedule.dailyHours)} / day streak
            </span>
          </div>

          <ol className="mt-2.5 space-y-2">
            {schedule.days.map((day, idx) => (
              <li
                key={`${schedule.stepId}-day-${day.day}`}
                className="relative flex gap-3 pl-1"
              >
                {/* Vertical connector line */}
                {idx < schedule.days.length - 1 && (
                  <span
                    aria-hidden="true"
                    className="absolute left-[13px] top-6 bottom-[-10px] w-px bg-line-strong"
                  />
                )}

                <span
                  aria-hidden="true"
                  className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-ink/25 bg-lime text-[10px] font-bold text-ink font-mono-label tabular-nums"
                >
                  {day.day}
                </span>

                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-semibold uppercase tracking-[0.06em] text-ink font-mono-label">
                      Day {day.day}
                    </span>
                    <span className="text-[11px] text-muted font-mono-label tabular-nums">
                      {formatHours(day.hours)}
                    </span>
                  </div>

                  {day.topics.map((topic) => (
                    <div
                      key={topic.id}
                      className="rounded-lg bg-paper px-2.5 py-1.5 border border-line/75"
                    >
                      <div className="flex items-baseline justify-between gap-2">
                        <span className="text-[12px] font-medium leading-snug text-ink">
                          {topic.title}
                          {topic.partLabel && (
                            <span className="ml-1.5 rounded bg-field px-1.5 py-0.5 text-[10px] font-medium text-muted font-mono-label">
                              {topic.partLabel}
                            </span>
                          )}
                        </span>
                        <span className="shrink-0 text-[11px] text-muted font-mono-label tabular-nums">
                          {formatHours(topic.hours)}
                        </span>
                      </div>
                      {topic.outcome && (
                        <p className="mt-0.5 text-[11px] leading-snug text-muted">
                          {topic.outcome}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </div>
  );
}
