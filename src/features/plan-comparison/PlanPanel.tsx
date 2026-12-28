import {
  AlertIcon,
  BranchIcon,
  ColumnsIcon,
  LockIcon,
  PinIcon,
  PlusIcon,
  RotateCcwIcon,
  SparkIcon,
  UnlockIcon,
} from '../../components/Icons';
import { formatHours } from '../../engine/scheduleSubtree';
import type { PlanResult, StepResource, StudentProfile, ViewMode } from '../../types/plan';
import { RoadmapView } from './RoadmapView';
import { StepCard } from './StepCard';

interface PlanPanelProps {
  plan: PlanResult;
  profile: StudentProfile;
  viewMode: ViewMode;
  expandedIds: string[];
  completedStepIds: string[];
  completedTopicIds: string[];
  resourcesByStepId: Record<string, StepResource[]>;
  isUpdating: boolean;
  onChangeView: (mode: ViewMode) => void;
  onToggleExpand: (id: string) => void;
  onToggleDoneStep: (id: string) => void;
  onToggleDoneTopic: (topicId: string) => void;
  onAddResource: (stepId: string, resource: StepResource) => void;
  onRemoveResource: (stepId: string, resourceId: string) => void;
  onTogglePin: (id: string) => void;
  onSkip: (id: string) => void;
  onRestore: (id: string) => void;
  onOpenAddModal: () => void;
  onReset: () => void;
}

export function PlanPanel({
  plan,
  profile,
  viewMode,
  expandedIds,
  completedStepIds,
  completedTopicIds,
  resourcesByStepId,
  isUpdating,
  onChangeView,
  onToggleExpand,
  onToggleDoneStep,
  onToggleDoneTopic,
  onAddResource,
  onRemoveResource,
  onTogglePin,
  onSkip,
  onRestore,
  onOpenAddModal,
  onReset,
}: PlanPanelProps) {
  const isOverBudget = plan.overBudgetHours > 0;
  const meterRatio = Math.min(
    100,
    plan.weeklyHours > 0
      ? Math.round((plan.scheduledHours / plan.weeklyHours) * 100)
      : 0
  );
  const expandedSet = new Set(expandedIds);
  const doneStepSet = new Set(completedStepIds);

  return (
    <section
      aria-label="Learning plan comparison"
      aria-busy={isUpdating}
      className="min-w-0 rounded-2xl border border-line bg-paper p-5 shadow-[0_1px_2px_rgba(34,41,32,0.03)] sm:p-6"
    >
      {/* Panel Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h2 className="font-display text-[22px] font-extrabold tracking-[-0.03em] text-ink sm:text-[24px]">
            Learning plan
          </h2>
          <p className="mt-1 text-[14px] text-muted">
            See what stays, what moves, and expand any step into daily chunks.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            disabled={isUpdating}
            onClick={onReset}
            aria-label="Reset plan and clear custom steps"
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-line bg-paper px-3.5 py-2 text-[13px] font-semibold text-ink transition hover:border-line-strong hover:bg-field active:scale-[0.98] disabled:opacity-50"
          >
            <RotateCcwIcon className="h-3.5 w-3.5" />
            Reset plan
          </button>

          <button
            type="button"
            disabled={isUpdating}
            onClick={onOpenAddModal}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-lime px-3.5 py-2 font-display text-[13px] font-bold text-ink transition hover:bg-lime-hover active:scale-[0.98] disabled:opacity-50"
          >
            <PlusIcon className="h-4 w-4" />
            Add my step
          </button>
        </div>
      </div>

      {/* Status & Budget Summary Banner */}
      <div
        className={`mt-5 rounded-xl border p-4 transition-colors duration-300 ${
          isUpdating
            ? 'border-line bg-field'
            : isOverBudget
              ? 'border-amber-border bg-amber-bg'
              : 'border-line-strong bg-sage-bg'
        }`}
      >
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <span
              className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${
                isUpdating
                  ? 'bg-paper text-muted'
                  : isOverBudget
                    ? 'bg-amber-border/40 text-amber-ink'
                    : 'bg-sage-badge text-sage-ink'
              }`}
            >
              {isOverBudget && !isUpdating ? (
                <AlertIcon className="h-4 w-4" />
              ) : (
                <SparkIcon className={`h-4 w-4 ${isUpdating ? 'animate-soft-pulse' : ''}`} />
              )}
            </span>

            <div>
              <h3 className="font-display text-[15px] font-bold text-ink">
                {isUpdating ? 'Re-routing your timeline…' : plan.headline}
              </h3>
              <p
                className={`mt-0.5 text-[13px] ${
                  isOverBudget && !isUpdating ? 'font-medium text-amber-ink' : 'text-muted'
                }`}
              >
                {isUpdating
                  ? 'Calculating Day 1–N sub-trees, daily pace, and prerequisite gates.'
                  : plan.subline}
              </p>
            </div>
          </div>

          <span className="shrink-0 self-start rounded-full border border-line bg-paper px-3 py-1 text-[12px] font-medium text-ink font-mono-label tabular-nums sm:self-center">
            {formatHours(plan.scheduledHours)} / {formatHours(plan.weeklyHours)}
          </span>
        </div>

        {/* Animated Budget Meter */}
        <div
          className="mt-3.5 h-2 w-full overflow-hidden rounded-full bg-paper/90 ring-1 ring-line/60"
          role="progressbar"
          aria-valuenow={Math.min(plan.scheduledHours, plan.weeklyHours)}
          aria-valuemin={0}
          aria-valuemax={plan.weeklyHours}
          aria-valuetext={
            isOverBudget
              ? `${formatHours(plan.scheduledHours)} scheduled of ${formatHours(plan.weeklyHours)} weekly budget (${formatHours(plan.overBudgetHours)} over budget)`
              : `${formatHours(plan.scheduledHours)} of ${formatHours(plan.weeklyHours)} weekly budget scheduled`
          }
          aria-label="Weekly study hours scheduled"
        >
          <div
            className={`h-full rounded-full transition-all duration-500 ease-out ${
              isOverBudget ? 'bg-amber-bar' : 'bg-ink'
            }`}
            style={{ width: `${isUpdating ? 38 : meterRatio}%` }}
          />
        </div>
      </div>

      {/* Liquid Glass Animated Sliding Toggle + Unlock Status */}
      <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
        <div
          role="tablist"
          aria-label="Plan display mode"
          className="glass-pill glass-refract relative grid w-[226px] grid-cols-2 rounded-xl p-1"
        >
          {/* Animated sliding indicator pill */}
          <span
            aria-hidden="true"
            className={`pill-slider pointer-events-none absolute top-1 bottom-1 left-1 w-[calc(50%-4px)] rounded-lg ${
              viewMode === 'timeline'
                ? 'translate-x-full bg-ink shadow-[0_3px_10px_rgba(34,41,32,0.24)]'
                : 'translate-x-0 bg-paper shadow-[0_2px_8px_rgba(34,41,32,0.12)]'
            }`}
          />

          <button
            type="button"
            id="plan-tab-compare"
            role="tab"
            aria-selected={viewMode === 'compare'}
            aria-controls="plan-panel-compare"
            onClick={() => onChangeView('compare')}
            className={`relative z-10 inline-flex min-h-[34px] items-center justify-center gap-1.5 rounded-lg px-3 py-1.5 text-[13px] font-semibold transition-colors duration-200 ${
              viewMode === 'compare' ? 'text-ink' : 'text-muted hover:text-ink'
            }`}
          >
            <ColumnsIcon className="h-3.5 w-3.5" />
            Compare
          </button>

          <button
            type="button"
            id="plan-tab-timeline"
            role="tab"
            aria-selected={viewMode === 'timeline'}
            aria-controls="plan-panel-timeline"
            onClick={() => onChangeView('timeline')}
            className={`relative z-10 inline-flex min-h-[34px] items-center justify-center gap-1.5 rounded-lg px-3 py-1.5 text-[13px] font-semibold transition-colors duration-200 ${
              viewMode === 'timeline' ? 'text-lime' : 'text-muted hover:text-ink'
            }`}
          >
            <BranchIcon className="h-3.5 w-3.5" />
            Timeline
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {plan.totalSteps > 0 && (
            <span className="inline-flex items-center rounded-full border border-line bg-field px-2.5 py-1 text-[11px] font-medium text-ink font-mono-label tabular-nums">
              {plan.doneSteps}/{plan.totalSteps} done
            </span>
          )}
          <span
            className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium font-mono-label ${
              plan.milestone.achieved
                ? 'border-ink bg-ink text-lime'
                : plan.milestone.unlocked
                  ? 'border-line-strong bg-sage-badge text-sage-ink'
                  : 'border-amber-border bg-amber-bg text-amber-ink'
            }`}
          >
            {plan.milestone.achieved ? (
              <UnlockIcon className="h-3 w-3" />
            ) : (
              <LockIcon className="h-3 w-3" />
            )}
            {plan.milestone.achieved
              ? `Unlocked: ${plan.milestone.title}`
              : plan.milestone.unlocked
                ? `Route ready: ${plan.milestone.doneHours}/${plan.milestone.requiredHours}h done`
                : `Locked: ${plan.milestone.completedHours}/${plan.milestone.requiredHours}h`}
          </span>
        </div>
      </div>

      {/* Main Content */}
      <div className="mt-4">
        {viewMode === 'compare' ? (
          <div
            id="plan-panel-compare"
            role="tabpanel"
            aria-labelledby="plan-tab-compare"
            className="grid grid-cols-1 gap-4 xl:grid-cols-2"
          >
            {/* Column A: Original Plan */}
            <div className="min-w-0 rounded-xl border border-line bg-field/65 p-4">
              <div className="mb-3.5 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="inline-flex h-6 w-6 items-center justify-center rounded-md border border-line bg-paper text-[11px] font-bold text-ink font-mono-label">
                    A
                  </span>
                  <h3 className="font-display text-[15px] font-bold text-ink">
                    Original plan
                  </h3>
                </div>
                <span className="text-[12px] text-muted font-mono-label">
                  {formatHours(profile.originalHours)} / wk
                </span>
              </div>

              <div className="space-y-3">
                {plan.originalSteps.map((step, i) => (
                  <StepCard
                    key={step.id}
                    step={step}
                    index={i}
                    variant="baseline"
                  />
                ))}
              </div>
            </div>

            {/* Column B: Example / Updated Plan */}
            <div className="min-w-0 rounded-xl border border-line-strong/80 bg-paper p-4">
              <div className="mb-3.5 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="inline-flex h-6 w-6 items-center justify-center rounded-md bg-lime text-[11px] font-bold text-ink font-mono-label">
                    B
                  </span>
                  <h3 className="font-display text-[15px] font-bold text-ink">
                    {plan.isBaseline ? 'Current plan' : 'Updated plan'}
                  </h3>
                </div>
                <span className="text-[12px] text-muted font-mono-label tabular-nums">
                  {formatHours(plan.scheduledHours)} · ~{plan.estimatedDays}d
                </span>
              </div>

              {isUpdating ? (
                <div
                  className="space-y-3"
                  role="status"
                  aria-label="Updating recommended learning steps"
                >
                  {[0, 1, 2].map((i) => (
                    <div
                      key={i}
                      className="rounded-xl border border-line p-4 space-y-2.5"
                    >
                      <div className="flex gap-2">
                        <div className="skeleton-shimmer h-5 w-8 rounded-md" />
                        <div className="skeleton-shimmer h-5 w-16 rounded-full" />
                      </div>
                      <div className="skeleton-shimmer h-5 w-3/4 rounded-md" />
                      <div className="skeleton-shimmer h-3.5 w-1/3 rounded-md" />
                      <div className="skeleton-shimmer h-3.5 w-full rounded-md" />
                    </div>
                  ))}
                </div>
              ) : plan.updatedSteps.length === 0 ? (
                <div
                  role="status"
                  className="rounded-xl border border-dashed border-line bg-field/50 px-4 py-10 text-center"
                >
                  <p className="font-display text-[15px] font-bold text-ink">
                    No steps scheduled yet
                  </p>
                  <p className="mt-1 text-[13px] text-muted">
                    Restore a skipped step below, raise your daily pace, or add your own step.
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  {plan.updatedSteps.map((step, i) => (
                    <StepCard
                      key={step.id}
                      step={step}
                      index={i}
                      variant="updated"
                      schedule={plan.scheduleByStepId[step.id]}
                      isExpanded={expandedSet.has(step.id)}
                      isDone={doneStepSet.has(step.id)}
                      completedTopicIds={completedTopicIds}
                      resources={resourcesByStepId[step.id] ?? step.resources ?? []}
                      disabled={isUpdating}
                      onToggleExpand={onToggleExpand}
                      onToggleDone={onToggleDoneStep}
                      onToggleDoneTopic={onToggleDoneTopic}
                      onAddResource={onAddResource}
                      onRemoveResource={onRemoveResource}
                      onTogglePin={onTogglePin}
                      onSkip={onSkip}
                    />
                  ))}
                </div>
              )}
            </div>
          </div>
        ) : (
          <div
            id="plan-panel-timeline"
            role="tabpanel"
            aria-labelledby="plan-tab-timeline"
          >
            <RoadmapView
              plan={plan}
              profile={profile}
              completedStepIds={completedStepIds}
              completedTopicIds={completedTopicIds}
              resourcesByStepId={resourcesByStepId}
              disabled={isUpdating}
              onToggleDoneStep={onToggleDoneStep}
              onToggleDoneTopic={onToggleDoneTopic}
              onAddResource={onAddResource}
              onRemoveResource={onRemoveResource}
              onTogglePin={onTogglePin}
              onSkip={onSkip}
              onRestore={onRestore}
            />
          </div>
        )}
      </div>

      {/* Skipped Steps Restore Row */}
      {plan.skippedSteps.length > 0 && (
        <div className="mt-4 flex flex-wrap items-center gap-2 rounded-xl border border-amber-border bg-amber-bg/60 px-3.5 py-2.5 text-[13px]">
          <span className="font-medium text-amber-ink">Skipped:</span>
          {plan.skippedSteps.map((step) => (
            <button
              key={step.id}
              type="button"
              disabled={isUpdating}
              onClick={() => onRestore(step.id)}
              className="inline-flex items-center gap-1 font-medium text-ink underline decoration-ink/40 underline-offset-2 transition hover:decoration-ink"
            >
              Restore {step.title}
            </button>
          ))}
        </div>
      )}

      {/* Footer Hint */}
      <p className="mt-4 flex items-center gap-2 border-t border-line pt-3.5 text-[13px] text-muted">
        <PinIcon className="h-3.5 w-3.5 shrink-0 text-ink" />
        <span>
          Pin a step to lock it on your route — or switch to Timeline to inspect unlocked milestones.
        </span>
      </p>
    </section>
  );
}
