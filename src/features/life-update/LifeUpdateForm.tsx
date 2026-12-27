import {
  ArrowRightIcon,
  CheckIcon,
  CpuIcon,
  MinusClockIcon,
  PlusIcon,
  TrendingUpIcon,
} from '../../components/Icons';
import { MAX_HOURS, MIN_HOURS, SCENARIO_PRESETS } from '../../data/mockPlan';
import type { ScenarioId } from '../../types/plan';
import { parseNote } from './parseNote';

interface LifeUpdateFormProps {
  scenarioId: ScenarioId | null;
  weeklyHours: number;
  note: string;
  noteOpen: boolean;
  isUpdating: boolean;
  onSelectScenario: (id: ScenarioId, defaultHours: number) => void;
  onChangeHours: (hours: number) => void;
  onChangeNote: (note: string) => void;
  onToggleNote: () => void;
  onSubmit: () => void;
}

function ScenarioIcon({ id }: { id: ScenarioId }) {
  if (id === 'robotics') return <CpuIcon className="h-4 w-4 shrink-0" />;
  if (id === 'more-time') return <TrendingUpIcon className="h-4 w-4 shrink-0" />;
  return <MinusClockIcon className="h-4 w-4 shrink-0" />;
}

export function LifeUpdateForm({
  scenarioId,
  weeklyHours,
  note,
  noteOpen,
  isUpdating,
  onSelectScenario,
  onChangeHours,
  onChangeNote,
  onToggleNote,
  onSubmit,
}: LifeUpdateFormProps) {
  const noteIntent = parseNote(note);
  const sliderPercent = ((weeklyHours - MIN_HOURS) / (MAX_HOURS - MIN_HOURS)) * 100;
  const noteOverridesScenario =
    Boolean(scenarioId) && Boolean(noteIntent.track);

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit();
      }}
      className="animate-arrive rounded-2xl border border-line bg-paper p-5 shadow-[0_1px_2px_rgba(34,41,32,0.03)]"
      style={{ animationDelay: '70ms' }}
    >
      <div>
        <h2 className="font-display text-[19px] font-bold tracking-[-0.025em] text-ink">
          Life update
        </h2>
        <p className="mt-1 text-[13px] text-muted">
          What&apos;s changed for you lately?
        </p>
      </div>

      <fieldset className="mt-4 min-w-0 w-full border-0 p-0" disabled={isUpdating}>
        <legend className="text-[11px] font-medium uppercase tracking-[0.08em] text-muted font-mono-label">
          Sample scenarios
        </legend>

        <div className="mt-2 space-y-2">
          {SCENARIO_PRESETS.map((preset) => {
            const active = scenarioId === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                aria-pressed={active}
                onClick={() => onSelectScenario(preset.id, preset.hours)}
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
                    <ScenarioIcon id={preset.id} />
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
        <div className="flex items-center justify-between gap-2">
          <label
            htmlFor="weekly-hours"
            className="text-[11px] font-medium uppercase tracking-[0.08em] text-muted font-mono-label"
          >
            Weekly study time
          </label>
          <span className="rounded-full border border-line bg-field px-2.5 py-0.5 text-[12px] font-medium text-ink font-mono-label tabular-nums">
            {weeklyHours} h / wk
          </span>
        </div>

        <div className="mt-3 flex items-center gap-2.5">
          <button
            type="button"
            disabled={isUpdating || weeklyHours <= MIN_HOURS}
            onClick={() => onChangeHours(Math.max(MIN_HOURS, weeklyHours - 1))}
            aria-label="Decrease weekly study hours"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-line bg-paper text-ink transition hover:border-line-strong hover:bg-field active:scale-95 disabled:opacity-40"
          >
            −
          </button>

          <input
            id="weekly-hours"
            type="range"
            min={MIN_HOURS}
            max={MAX_HOURS}
            step={1}
            value={weeklyHours}
            disabled={isUpdating}
            onChange={(e) => onChangeHours(Number(e.target.value))}
            className="hours-slider w-full"
            style={{
              background: `linear-gradient(to right, #222920 0%, #222920 ${sliderPercent}%, #dce0d3 ${sliderPercent}%, #dce0d3 100%)`,
            }}
          />

          <button
            type="button"
            disabled={isUpdating || weeklyHours >= MAX_HOURS}
            onClick={() => onChangeHours(Math.min(MAX_HOURS, weeklyHours + 1))}
            aria-label="Increase weekly study hours"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-line bg-paper text-ink transition hover:border-line-strong hover:bg-field active:scale-95 disabled:opacity-40"
          >
            +
          </button>
        </div>

        <div className="mt-1.5 flex justify-between px-10 text-[11px] text-muted font-mono-label">
          <span>{MIN_HOURS}h</span>
          <span>12h base</span>
          <span>{MAX_HOURS}h</span>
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
          className={`grid transition-[grid-template-rows,opacity] duration-200 ease-out ${
            noteOpen ? 'grid-rows-[1fr] opacity-100 mt-2.5' : 'grid-rows-[0fr] opacity-0 invisible pointer-events-none'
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
              placeholder="e.g. I'd like to try Arduino, Figma, or testing"
              className="w-full resize-none rounded-xl border border-line bg-field/60 px-3 py-2 text-[13px] text-ink placeholder:text-muted/70 transition focus:border-ink focus:bg-paper focus:outline-none"
            />
            <p className="mt-1.5 text-[12px] text-muted">
              {noteIntent.topics.length > 0
                ? `Detected focus: ${noteIntent.topics.join(', ')}.${
                    noteOverridesScenario ? ' Overrides scenario focus.' : ' Hours follow the slider above.'
                  }`
                : noteIntent.hasUnmatchedText
                  ? 'Demo recognizes robotics/Arduino, Figma/design, and testing.'
                  : 'Optional: mention robotics, Arduino, Figma, or testing.'}
            </p>
          </div>
        </div>
      </div>

      <button
        type="submit"
        disabled={isUpdating}
        className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-lime px-4 py-3 font-display text-[14px] font-bold text-ink transition-all duration-150 hover:bg-lime-hover active:scale-[0.985] disabled:cursor-wait disabled:opacity-75"
      >
        {isUpdating ? (
          <>
            <span
              className="h-4 w-4 animate-spin rounded-full border-2 border-ink/25 border-t-ink"
              aria-hidden="true"
            />
            <span>Adjusting your route…</span>
          </>
        ) : (
          <>
            <span>Update my plan</span>
            <ArrowRightIcon className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
          </>
        )}
      </button>
    </form>
  );
}
