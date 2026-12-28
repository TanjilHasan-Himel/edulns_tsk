import { useState } from 'react';
import {
  CalendarIcon,
  CheckIcon,
  CloseIcon,
  ExternalLinkIcon,
  FlameIcon,
  PlusIcon,
} from '../../components/Icons';
import { createStepResource } from '../../engine/enrichCustomStep';
import { formatHours } from '../../engine/scheduleSubtree';
import type { StepResource, SubtreeSchedule } from '../../types/plan';

interface SubtreeDrawerProps {
  schedule: SubtreeSchedule;
  isOpen: boolean;
  accent?: 'default' | 'sage';
  completedTopicIds?: string[];
  resources?: StepResource[];
  onToggleDoneTopic?: (topicId: string) => void;
  onAddResource?: (stepId: string, resource: StepResource) => void;
  onRemoveResource?: (stepId: string, resourceId: string) => void;
}

export function SubtreeDrawer({
  schedule,
  isOpen,
  accent = 'default',
  completedTopicIds = [],
  resources = [],
  onToggleDoneTopic,
  onAddResource,
  onRemoveResource,
}: SubtreeDrawerProps) {
  const [addingRes, setAddingRes] = useState(false);
  const [resLabel, setResLabel] = useState('');
  const [resUrl, setResUrl] = useState('');
  const [resError, setResError] = useState('');

  const doneSet = new Set(completedTopicIds);
  const allChunks = schedule.days.flatMap((d) => d.topics);
  const doneCount = allChunks.filter((t) => doneSet.has(t.id)).length;

  const handleSaveResource = (e: React.FormEvent) => {
    e.preventDefault();
    const { resource, error } = createStepResource(resUrl, resLabel);
    if (!resource) {
      setResError(error ?? 'Enter a valid https:// or http:// link.');
      return;
    }
    onAddResource?.(schedule.stepId, resource);
    setResLabel('');
    setResUrl('');
    setResError('');
    setAddingRes(false);
  };

  return (
    <div
      aria-hidden={!isOpen}
      inert={!isOpen}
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
              {formatHours(schedule.totalHours)} · {schedule.totalDays}{' '}
              {schedule.totalDays === 1 ? 'day' : 'days'}
              {allChunks.length > 0 && (
                <span className="rounded bg-sage-badge px-1.5 py-0.5 text-[10px] text-sage-ink tabular-nums">
                  {doneCount}/{allChunks.length} done
                </span>
              )}
            </span>
            <span className="inline-flex items-center gap-1">
              <FlameIcon className="h-3.5 w-3.5 text-amber-bar" filled />
              {formatHours(schedule.dailyHours)} / day
            </span>
          </div>

          <ol className="mt-2.5 space-y-2">
            {schedule.days.map((day, idx) => (
              <li
                key={`${schedule.stepId}-day-${day.day}`}
                className="relative flex gap-3 pl-1"
              >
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

                  {day.topics.map((topic) => {
                    const checked = doneSet.has(topic.id);
                    return (
                      <button
                        key={topic.id}
                        type="button"
                        disabled={!onToggleDoneTopic || !isOpen}
                        tabIndex={isOpen ? 0 : -1}
                        aria-pressed={checked}
                        onClick={() => onToggleDoneTopic?.(topic.id)}
                        className={`spring-btn flex w-full items-start gap-2 rounded-lg border px-2.5 py-1.5 text-left ${
                          checked
                            ? 'border-line-strong bg-sage-bg/80 opacity-80'
                            : 'border-line/75 bg-paper hover:border-line-strong'
                        }`}
                      >
                        <span
                          aria-hidden="true"
                          className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded border transition ${
                            checked
                              ? 'border-ink bg-ink text-lime'
                              : 'border-line-strong bg-paper'
                          }`}
                        >
                          {checked && <CheckIcon className="h-2.5 w-2.5" />}
                        </span>

                        <span className="min-w-0 flex-1">
                          <span className="flex items-baseline justify-between gap-2">
                            <span
                              className={`text-[12px] font-medium leading-snug ${
                                checked ? 'line-through text-muted' : 'text-ink'
                              }`}
                            >
                              {topic.title}
                              {topic.partLabel && (
                                <span className="ml-1.5 inline-block rounded bg-field px-1.5 py-0.5 text-[10px] font-medium text-muted no-underline font-mono-label">
                                  {topic.partLabel}
                                </span>
                              )}
                            </span>
                            <span className="shrink-0 text-[11px] text-muted font-mono-label tabular-nums">
                              {formatHours(topic.hours)}
                            </span>
                          </span>
                          {topic.outcome && (
                            <span className="mt-0.5 block text-[11px] leading-snug text-muted">
                              {topic.outcome}
                            </span>
                          )}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </li>
            ))}
          </ol>

          {/* Saved Resources & Quick Add */}
          {(resources.length > 0 || onAddResource) && (
            <div className="mt-3 border-t border-line/80 pt-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[10px] font-medium uppercase tracking-[0.1em] text-muted font-mono-label">
                  Resources ({resources.length})
                </span>
                {onAddResource && !addingRes && (
                  <button
                    type="button"
                    tabIndex={isOpen ? 0 : -1}
                    onClick={() => setAddingRes(true)}
                    className="spring-btn inline-flex items-center gap-1 rounded-md border border-line bg-paper px-2 py-0.5 text-[11px] font-semibold text-ink hover:border-line-strong"
                  >
                    <PlusIcon className="h-3 w-3" />
                    Add link
                  </button>
                )}
              </div>

              {resources.length > 0 && (
                <ul className="mt-2 flex flex-wrap gap-1.5">
                  {resources.map((res) => (
                    <li
                      key={res.id}
                      className="inline-flex items-center gap-1 rounded-lg border border-line bg-paper px-2 py-1 text-[11px]"
                    >
                      <a
                        href={res.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        tabIndex={isOpen ? 0 : -1}
                        className="inline-flex items-center gap-1 font-medium text-ink hover:underline"
                      >
                        <ExternalLinkIcon className="h-3 w-3 text-muted" />
                        <span>{res.label}</span>
                      </a>
                      {onRemoveResource && (
                        <button
                          type="button"
                          tabIndex={isOpen ? 0 : -1}
                          aria-label={`Remove ${res.label}`}
                          onClick={() => onRemoveResource(schedule.stepId, res.id)}
                          className="ml-0.5 text-muted hover:text-ink"
                        >
                          <CloseIcon className="h-3 w-3" />
                        </button>
                      )}
                    </li>
                  ))}
                </ul>
              )}

              {addingRes && (
                <form onSubmit={handleSaveResource} className="animate-pop-in mt-2 space-y-1.5">
                  <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                    <div>
                      <label htmlFor={`res-label-${schedule.stepId}`} className="sr-only">
                        Resource label
                      </label>
                      <input
                        id={`res-label-${schedule.stepId}`}
                        type="text"
                        maxLength={40}
                        value={resLabel}
                        onChange={(e) => setResLabel(e.target.value)}
                        placeholder="Label (e.g. YouTube crash course)"
                        className="w-full rounded-lg border border-line bg-paper px-2.5 py-1.5 text-[12px] text-ink placeholder:text-muted focus:border-ink focus:outline-none"
                      />
                    </div>
                    <div>
                      <label htmlFor={`res-url-${schedule.stepId}`} className="sr-only">
                        Resource URL
                      </label>
                      <input
                        id={`res-url-${schedule.stepId}`}
                        type="url"
                        value={resUrl}
                        onChange={(e) => {
                          setResUrl(e.target.value);
                          if (resError) setResError('');
                        }}
                        placeholder="https://..."
                        className="w-full rounded-lg border border-line bg-paper px-2.5 py-1.5 text-[12px] text-ink placeholder:text-muted focus:border-ink focus:outline-none"
                      />
                    </div>
                  </div>
                  {resError && (
                    <p role="alert" className="text-[11px] text-amber-ink">
                      {resError}
                    </p>
                  )}
                  <div className="flex justify-end gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        setAddingRes(false);
                        setResError('');
                      }}
                      className="rounded-md px-2 py-1 text-[11px] font-medium text-muted hover:text-ink"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="spring-btn rounded-md bg-lime px-2.5 py-1 font-display text-[11px] font-bold text-ink hover:bg-lime-hover"
                    >
                      Save link
                    </button>
                  </div>
                </form>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
