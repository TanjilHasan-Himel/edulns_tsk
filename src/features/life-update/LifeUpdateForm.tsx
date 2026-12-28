import {
  ArrowRightIcon,
  CheckIcon,
  CodeIcon,
  CpuIcon,
  FilmIcon,
  FlaskIcon,
  MinusClockIcon,
  PlusIcon,
  TrendingUpIcon,
} from '../../components/Icons';
import { parseNote } from '../../engine/parseNote';
import {
  MAX_DAILY_HOURS,
  MIN_DAILY_HOURS,
  STUDY_DAYS_PER_WEEK,
  dailyToWeeklyHours,
  formatHours,
} from '../../engine/scheduleSubtree';
import type { BranchKind, TrackConfig } from '../../types/plan';

interface LifeUpdateFormProps {
  track: TrackConfig;
  scenarioId: string | null;
  dailyHours: number;
  note: string;
  noteOpen: boolean;
  hasPendingChanges: boolean;
  noChangeMessage: string;
  isUpdating: boolean;
  onSelectScenario: (id: string, defaultDailyHours: number) => void;
  onChangeDailyHours: (hours: number) => void;
  onChangeNote: (note: string) => void;
  onToggleNote: () => void;
  onSubmit: () => void;
}

function BranchScenarioIcon({ branch }: { branch: BranchKind }) {
  if (branch === 'robotics') return <CpuIcon className="h-4 w-4 shrink-0" />;
  if (branch === 'backend') return <CodeIcon className="h-4 w-4 shrink-0" />;
  if (branch === 'chemistry') return <FlaskIcon className="h-4 w-4 shrink-0" />;
  if (branch === 'video') return <FilmIcon className="h-4 w-4 shrink-0" />;
  if (branch === 'practice') return <TrendingUpIcon className="h-4 w-4 shrink-0" />;
  return <MinusClockIcon className="h-4 w-4 shrink-0" />;
}

export function LifeUpdateForm({
  track,
  scenarioId,
  dailyHours,
  note,
  noteOpen,
  hasPendingChanges,
  noChangeMessage,
  isUpdating,
  onSelectScenario,
  onChangeDailyHours,
  onChangeNote,
  onToggleNote,
  onSubmit,
}: LifeUpdateFormProps) {
  const noteIntent = parseNote(note);
  const weeklyHours = dailyToWeeklyHours(dailyHours);
  const sliderPercent =
    ((dailyHours - MIN_DAILY_HOURS) / (MAX_DAILY_HOURS - MIN_DAILY_HOURS)) * 100;
  const noteOverridesScenario = Boolean(scenarioId) && Boolean(noteIntent.branch);

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit();
      }}
      className="animate-arrive rounded-2xl border border-line bg-paper p-5 shadow-[0_1px_2px_rgba(34,41,32,0.03)]"
      style={{ animationDelay: '70ms' }}
    >
      <div className="flex items-start justify-between gap-2">
        <div>
          <h2 className="font-display text-[19px] font-bold tracking-[-0.025em] text-ink">
            Life update
          </h2>
          <p className="mt-1 text-[13px] text-muted">
            Shift your goal or daily pace to re-route the timeline.
          </p>
        </div>

        {hasPendingChanges && !isUpdating && (
          <span className="shrink-0 rounded-full border border-amber-border bg-amber-bg px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.06em] text-amber-ink font-mono-label">
            Draft
          </span>
        )}
      </div>

      <fieldset className="mt-4 min-w-0 w-full border-0 p-0" disabled={isUpdating}>
        <legend className="text-[11px] font-medium uppercase tracking-[0.08em] text-muted font-mono-label">
          Sample scenarios
        </legend>

        <div className="mt-2 space-y-2">
          {track.scenarios.map((preset) => {
            const active = scenarioId === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                aria-pressed={active}
                onClick={() => onSelectScenario(preset.id, preset.dailyHours)}
                className={`group flex w-full min-w-0 items-center justify-between gap-3 rounded-xl border px-3.5 py-3 text-left transition-all duration-150 active:scale-[0.985] disabled:opacity-60 ${
                  active
                    ? 'border-line-strong bg-sage-bg text-ink shadow-[0_1px_4px_rgba(57,75,28,0.08)]'
                    : 'border-line bg-paper text-ink hover:border-line-strong hover:bg-field/70'
                }`}
              >
                <span className="flex flex-1 items-center gap-2.5 min-w-0">
                  <span
                    className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg transition-colors ${
                      active
                        ? 'bg-sage-badge text-sage-ink'
                        : 'bg-field text-muted group-hover:text-ink'
                    }`}
                  >
                    <BranchScenarioIcon branch={preset.branchHint} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-[14px] font-semibold leading-tight">
                      {preset.label}
                    </span>
                    <span className="mt-0.5 block text-[12px] leading-snug text-muted">
                      {preset.description}
                    </span>
                  </span>
                </span>

                <span
                  className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border transition-all ${
                    active
                      ? 'border-ink bg-ink text-lime'
                      : 'border-line-strong bg-paper'
                  }`}
                  aria-hidden="true"
                >
                  {active && <CheckIcon className="h-3 w-3" />}
                </span>
              </button>
            );
          })}
        </div>
      </fieldset>

      <div className="mt-5 border-t border-line pt-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <label
            htmlFor="daily-hours"
            className="text-[11px] font-medium uppercase tracking-[0.08em] text-muted font-mono-label"
          >
            Daily study pace
          </label>
          <span className="rounded-full border border-line bg-field px-2.5 py-0.5 text-[12px] font-medium text-ink font-mono-label tabular-nums">
            {formatHours(dailyHours)}/d · {formatHours(weeklyHours)}/wk
          </span>
        </div>

        <div className="mt-3 flex items-center gap-2.5">
          <button
            type="button"
            disabled={isUpdating || dailyHours <= MIN_DAILY_HOURS}
            onClick={() =>
              onChangeDailyHours(Math.max(MIN_DAILY_HOURS, dailyHours - 0.5))
            }
            aria-label="Decrease daily study hours"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-line bg-paper text-ink transition hover:border-line-strong hover:bg-field active:scale-95 disabled:opacity-40"
          >
            −
          </button>

          <input
            id="daily-hours"
            type="range"
            min={MIN_DAILY_HOURS}
            max={MAX_DAILY_HOURS}
            step={0.5}
            value={dailyHours}
            disabled={isUpdating}
            onChange={(e) => onChangeDailyHours(Number(e.target.value))}
            className="hours-slider w-full"
            style={{
              background: `linear-gradient(to right, #222920 0%, #222920 ${sliderPercent}%, #dce0d3 ${sliderPercent}%, #dce0d3 100%)`,
            }}
          />

          <button
            type="button"
            disabled={isUpdating || dailyHours >= MAX_DAILY_HOURS}
            onClick={() =>
              onChangeDailyHours(Math.min(MAX_DAILY_HOURS, dailyHours + 0.5))
            }
            aria-label="Increase daily study hours"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-line bg-paper text-ink transition hover:border-line-strong hover:bg-field active:scale-95 disabled:opacity-40"
          >
            +
          </button>
        </div>

        <div className="mt-1.5 flex justify-between px-11 text-[11px] text-muted font-mono-label">
          <span>0.5h</span>
          <span>{STUDY_DAYS_PER_WEEK} days/wk</span>
          <span>6h/d</span>
        </div>
      </div>

      <div className="mt-4 border-t border-line pt-3.5">
        <button
          type="button"
          disabled={isUpdating}
          aria-expanded={noteOpen}
          onClick={onToggleNote}
          className="flex w-full items-center justify-between rounded-lg py-1 text-[13px] font-medium text-muted transition hover:text-ink"
        >
          <span className="inline-flex items-center gap-1.5">
            <PlusIcon
              className={`h-3.5 w-3.5 transition-transform duration-200 ${
                noteOpen ? 'rotate-45 text-ink' : ''
              }`}
            />
            Optional note
          </span>
          {note.trim() && (
            <span className="rounded-full bg-sage-badge px-2 py-0.5 text-[11px] font-medium text-sage-ink font-mono-label">
              {noteIntent.topics.length > 0 ? noteIntent.topics[0] : 'Note added'}
            </span>
          )}
        </button>

        <div
          aria-hidden={!noteOpen}
          inert={!noteOpen}
          className={`grid transition-[grid-template-rows,opacity] duration-200 ease-out ${
            noteOpen
              ? 'mt-2.5 grid-rows-[1fr] opacity-100'
              : 'pointer-events-none invisible grid-rows-[0fr] opacity-0'
          }`}
        >
          <div className="overflow-hidden">
            <label htmlFor="life-update-note" className="sr-only">
              What else has changed?
            </label>
            <textarea
              id="life-update-note"
              rows={2}
              value={note}
              tabIndex={noteOpen ? 0 : -1}
              disabled={isUpdating || !noteOpen}
              onChange={(e) => onChangeNote(e.target.value)}
              placeholder={track.notePlaceholder}
              className="w-full resize-none rounded-xl border border-line bg-field/60 px-3 py-2 text-[13px] text-ink placeholder:text-muted transition focus:border-ink focus:bg-paper focus:outline-none"
            />
            <p className="mt-1.5 text-[12px] text-muted">
              {noteIntent.topics.length > 0
                ? `Detected focus: ${noteIntent.topics.join(', ')}.${
                    noteOverridesScenario
                      ? ' Overrides scenario focus.'
                      : ' Pace follows the slider above.'
                  }`
                : track.noteHint}
            </p>
          </div>
        </div>
      </div>

      <button
        type="submit"
        disabled={isUpdating}
        className={`spring-btn mt-5 flex w-full items-center justify-center gap-2 rounded-xl px-4 py-3 font-display text-[14px] font-bold disabled:cursor-wait disabled:opacity-75 ${
          hasPendingChanges
            ? 'bg-ink text-lime shadow-[0_6px_16px_rgba(34,41,32,0.18)] hover:bg-[#2c352a]'
            : 'bg-lime text-ink hover:bg-lime-hover'
        }`}
      >
        {isUpdating ? (
          <>
            <span
              className="h-4 w-4 animate-spin rounded-full border-2 border-ink/25 border-t-ink"
              aria-hidden="true"
            />
            <span>Re-routing timeline…</span>
          </>
        ) : (
          <>
            <span>{hasPendingChanges ? 'Apply update' : 'Update my plan'}</span>
            <ArrowRightIcon className="h-4 w-4" />
          </>
        )}
      </button>

      {noChangeMessage && !hasPendingChanges && !isUpdating && (
        <p role="status" className="mt-2 text-center text-[12px] text-muted">
          {noChangeMessage}
        </p>
      )}
    </form>
  );
}
