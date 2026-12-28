import { useState } from 'react';
import {
  CheckIcon,
  CloseIcon,
  ExternalLinkIcon,
  FlagIconFallback,
  LockIcon,
  PinIcon,
  RotateCcwIcon,
  UnlockIcon,
} from '../../components/Icons';
import { formatHours } from '../../engine/scheduleSubtree';
import type {
  PlanResult,
  PlannedStep,
  StepResource,
  StudentProfile,
} from '../../types/plan';
import { SubtreeDrawer } from './SubtreeDrawer';

interface RoadmapViewProps {
  plan: PlanResult;
  profile: StudentProfile;
  completedStepIds: string[];
  completedTopicIds: string[];
  resourcesByStepId: Record<string, StepResource[]>;
  disabled?: boolean;
  onToggleDoneStep: (id: string) => void;
  onToggleDoneTopic: (topicId: string) => void;
  onAddResource: (stepId: string, resource: StepResource) => void;
  onRemoveResource: (stepId: string, resourceId: string) => void;
  onTogglePin: (id: string) => void;
  onSkip: (id: string) => void;
  onRestore: (id: string) => void;
}

export function RoadmapView({
  plan,
  profile,
  completedStepIds,
  completedTopicIds,
  resourcesByStepId,
  disabled = false,
  onToggleDoneStep,
  onToggleDoneTopic,
  onAddResource,
  onRemoveResource,
  onTogglePin,
  onSkip,
  onRestore,
}: RoadmapViewProps) {
  const doneSet = new Set(completedStepIds);
  const doneTopicSet = new Set(completedTopicIds);
  const activeById = new Map(plan.updatedSteps.map((s) => [s.id, s]));
  const combinedMap = new Map<string, PlannedStep>();

  for (const step of plan.updatedSteps) combinedMap.set(step.id, step);
  for (const step of plan.originalSteps) {
    if (!combinedMap.has(step.id)) combinedMap.set(step.id, step);
  }
  for (const step of plan.skippedSteps) {
    if (!combinedMap.has(step.id)) {
      combinedMap.set(step.id, {
        ...step,
        status: 'skipped',
        pinned: false,
        reason: 'You chose to skip this step.',
      });
    }
  }
  for (const step of plan.deferredCustomSteps) {
    if (!combinedMap.has(step.id)) combinedMap.set(step.id, step);
  }

  const allNodes = Array.from(combinedMap.values());
  const activeTrunkNodes = allNodes.filter((s) => activeById.has(s.id));
  const prunedNodes = allNodes.filter((s) => !activeById.has(s.id));

  const [selectedId, setSelectedId] = useState<string | null>(
    plan.updatedSteps[0]?.id ?? null
  );

  const effectiveSelectedId =
    selectedId && combinedMap.has(selectedId)
      ? selectedId
      : (plan.updatedSteps[0]?.id ?? allNodes[0]?.id ?? null);

  const selectedNode = effectiveSelectedId
    ? combinedMap.get(effectiveSelectedId) ?? null
    : null;
  const selectedIsActive = selectedNode ? activeById.has(selectedNode.id) : false;
  const selectedSchedule = selectedNode
    ? plan.scheduleByStepId[selectedNode.id]
    : undefined;

  const progressPercent =
    plan.totalSteps > 0 ? Math.round((plan.doneSteps / plan.totalSteps) * 100) : 0;

  return (
    <div className="space-y-4">
      {/* Calm, scannable legend — color never carries meaning alone */}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 rounded-xl border border-line bg-field/70 px-3.5 py-2 text-[11.5px] text-muted font-mono-label">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-ink" />
          Trunk step
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full border border-ink bg-lime" />
          Added / Done
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-sm border border-dashed border-amber-bar bg-amber-bg" />
          Paused / Skipped
        </span>
        <span className="w-full text-[11px] text-muted sm:ml-auto sm:w-auto">
          Check sub-topics in order (Day 1 → N)
        </span>
      </div>

      {/* Connected Trunk-to-Subtopic Journey Map (high readability, WCAG AA+) */}
      <div className="rounded-2xl border border-line bg-dark p-4 text-paper sm:p-6">
        {/* Origin Header */}
        <div className="flex flex-col gap-3 rounded-xl border border-white/15 bg-[#1b221a] p-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-[10.5px] font-medium uppercase tracking-[0.14em] text-lime font-mono-label">
              Start · {formatHours(plan.dailyHours)}/day pace
            </p>
            <h3 className="mt-1 font-display text-[17px] font-bold text-paper">
              {profile.name}
              <span className="ml-2 font-sans text-[13px] font-normal text-[#cfd6c9]">
                {profile.skills.join(' · ')}
              </span>
            </h3>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <div className="text-right font-mono-label">
              <span className="block text-[12px] font-semibold text-lime tabular-nums">
                {plan.doneSteps}/{plan.totalSteps} done
              </span>
              <span className="block text-[10.5px] text-[#cfd6c9] tabular-nums">
                ~{plan.estimatedDays} study {plan.estimatedDays === 1 ? 'day' : 'days'}
              </span>
            </div>
            <div
              className="h-2 w-20 overflow-hidden rounded-full bg-white/15"
              role="progressbar"
              aria-valuenow={progressPercent}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label="Timeline step completion"
            >
              <div
                className="h-full rounded-full bg-lime transition-all duration-300"
                style={{ width: `${progressPercent}%` }}
              />
            </div>
          </div>
        </div>

        {/* Active Ordered Trunk → Sequential Day Branches */}
        <div className="mt-5">
          {activeTrunkNodes.length === 0 ? (
            <div className="rounded-xl border border-dashed border-white/25 bg-white/5 px-4 py-8 text-center text-[13px] text-[#cfd6c9]">
              No active steps on your timeline. Restore a skipped step below or add one with{' '}
              <strong className="text-paper">+ Add my step</strong>.
            </div>
          ) : (
            <ol className="relative space-y-5">
              {/* Continuous vertical spine connecting every milestone node */}
              <span
                aria-hidden="true"
                className="pointer-events-none absolute left-[17px] top-4 bottom-4 w-0.5 bg-lime/45"
              />

              {activeTrunkNodes.map((step, idx) => {
                const isSelected = effectiveSelectedId === step.id;
                const isDone = doneSet.has(step.id);
                const isNew = step.status === 'added' || step.status === 'custom';
                const sched = plan.scheduleByStepId[step.id];
                const stepResources =
                  resourcesByStepId[step.id] ?? step.resources ?? [];
                const dayTopics = sched
                  ? sched.days.flatMap((d) =>
                      d.topics.map((t) => ({ ...t, day: d.day }))
                    )
                  : [];

                return (
                  <li key={step.id} className="relative flex gap-3.5 sm:gap-4">
                    {/* Spine milestone index marker */}
                    <span
                      aria-hidden="true"
                      className={`relative z-10 mt-3 flex h-9 w-9 shrink-0 items-center justify-center rounded-full border-2 font-mono-label text-[12px] font-bold transition ${
                        isDone
                          ? 'border-lime bg-lime text-ink'
                          : isNew
                            ? 'border-lime bg-[#253220] text-lime'
                            : 'border-white/70 bg-paper text-ink'
                      }`}
                    >
                      {isDone ? <CheckIcon className="h-4 w-4" /> : String(idx + 1).padStart(2, '0')}
                    </span>

                    {/* Right connected milestone + sequential sub-topic branch tree */}
                    <div className="min-w-0 flex-1 grid grid-cols-1 gap-3 lg:grid-cols-[minmax(0,1fr)_auto_minmax(0,1.15fr)] lg:items-start lg:gap-0">
                      {/* Milestone Card */}
                      <div
                        className={`rounded-xl border p-3.5 transition ${
                          isDone
                            ? 'border-lime/55 bg-[#293426] text-paper'
                            : isNew
                              ? 'border-lime/80 bg-[#f1fbcf] text-ink'
                              : 'border-line bg-paper text-ink'
                        } ${isSelected ? 'ring-2 ring-lime ring-offset-2 ring-offset-dark' : ''}`}
                      >
                        <button
                          type="button"
                          onClick={() => setSelectedId(step.id)}
                          aria-pressed={isSelected}
                          className="w-full text-left"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span
                              className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.06em] font-mono-label ${
                                isDone
                                  ? 'bg-lime/20 text-lime'
                                  : isNew
                                    ? 'bg-ink/10 text-ink'
                                    : 'bg-field text-sage-ink'
                              }`}
                            >
                              {isDone
                                ? 'Done'
                                : step.status === 'custom'
                                  ? 'Your step'
                                  : step.status === 'added'
                                    ? 'Added'
                                    : 'Core'}
                            </span>

                            <span
                              className={`inline-flex items-center gap-1 text-[11px] font-mono-label tabular-nums ${
                                isDone ? 'text-[#cfd6c9]' : 'text-muted'
                              }`}
                            >
                              {step.pinned && (
                                <PinIcon
                                  className={`h-3 w-3 ${isDone ? 'text-lime' : 'text-ink'}`}
                                  filled
                                />
                              )}
                              {formatHours(step.hours)}
                              {sched ? ` · ${sched.totalDays}d` : ''}
                            </span>
                          </div>

                          <span
                            className={`mt-2 block font-display text-[15px] font-bold leading-snug ${
                              isDone ? 'line-through text-paper/85' : ''
                            }`}
                          >
                            {step.title}
                          </span>

                          <p
                            className={`mt-1 text-[12px] leading-snug ${
                              isDone ? 'text-[#cfd6c9]' : 'text-muted'
                            }`}
                          >
                            {step.reason}
                          </p>
                        </button>

                        {/* Clean inline card footer — never overlaps spine */}
                        <div
                          className={`mt-3 flex flex-wrap items-center justify-between gap-2 border-t pt-2.5 ${
                            isDone ? 'border-white/15' : 'border-line'
                          }`}
                        >
                          <div className="flex flex-wrap items-center gap-1.5">
                            <button
                              type="button"
                              disabled={disabled}
                              aria-pressed={isDone}
                              onClick={() => onToggleDoneStep(step.id)}
                              className={`spring-btn inline-flex h-7 items-center gap-1 rounded-md border px-2 text-[11px] font-semibold ${
                                isDone
                                  ? 'border-lime bg-lime text-ink'
                                  : 'border-line bg-paper text-ink hover:border-ink'
                              }`}
                            >
                              <CheckIcon className="h-3 w-3" />
                              Done
                            </button>
                            <button
                              type="button"
                              disabled={disabled}
                              aria-pressed={step.pinned}
                              onClick={() => onTogglePin(step.id)}
                              className={`spring-btn inline-flex h-7 items-center gap-1 rounded-md border px-2 text-[11px] font-semibold ${
                                step.pinned
                                  ? 'border-ink bg-lime text-ink'
                                  : isDone
                                    ? 'border-white/25 bg-transparent text-paper hover:bg-white/10'
                                    : 'border-line bg-paper text-ink hover:border-ink'
                              }`}
                            >
                              <PinIcon className="h-3 w-3" filled={step.pinned} />
                              {step.pinned ? 'Pinned' : 'Pin'}
                            </button>
                            <button
                              type="button"
                              disabled={disabled}
                              onClick={() => onSkip(step.id)}
                              className={`spring-btn inline-flex h-7 items-center gap-1 rounded-md px-2 text-[11px] font-medium ${
                                isDone
                                  ? 'text-[#e5c07b] hover:bg-white/10'
                                  : 'text-muted hover:bg-field hover:text-ink'
                              }`}
                            >
                              <CloseIcon className="h-3 w-3" />
                              Skip
                            </button>
                          </div>

                          {(step.url || stepResources.length > 0) && (
                            <span
                              className={`inline-flex items-center gap-1 text-[11px] font-mono-label ${
                                isDone ? 'text-lime' : 'text-sage-ink'
                              }`}
                            >
                              <ExternalLinkIcon className="h-3 w-3" />
                              {stepResources.length > 0
                                ? `${stepResources.length} ${stepResources.length === 1 ? 'link' : 'links'}`
                                : 'Guide'}
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Real crisp SVG curved branch connector (Desktop) */}
                      {dayTopics.length > 0 && (
                        <div className="hidden items-center justify-center lg:flex" aria-hidden="true">
                          <svg width="36" height="44" viewBox="0 0 36 44" fill="none">
                            <path
                              d="M 0 22 C 16 22, 18 22, 36 22"
                              stroke="#d9fa79"
                              strokeOpacity="0.65"
                              strokeWidth="2"
                              strokeDasharray="4 4"
                            />
                            <circle cx="2" cy="22" r="3" fill="#d9fa79" />
                            <circle cx="34" cy="22" r="2.5" fill="#d9fa79" fillOpacity="0.8" />
                          </svg>
                        </div>
                      )}

                      {/* Sequential Day 1 → N Sub-topic Branch List (NO truncation!) */}
                      {dayTopics.length > 0 && (
                        <div className="ml-2 space-y-1.5 border-l-2 border-dotted border-lime/55 pl-3 lg:ml-0 lg:border-l-2 lg:pl-3">
                          {dayTopics.map((topic) => {
                            const checked = doneTopicSet.has(topic.id);
                            return (
                              <button
                                key={topic.id}
                                type="button"
                                aria-pressed={checked}
                                onClick={() => onToggleDoneTopic(topic.id)}
                                className={`spring-btn flex w-full items-start gap-2 rounded-lg border px-2.5 py-2 text-left ${
                                  checked
                                    ? 'border-lime/55 bg-lime/15 text-lime'
                                    : 'border-white/15 bg-[#283125] text-paper hover:border-lime/55 hover:bg-[#303b2c]'
                                }`}
                              >
                                <span
                                  aria-hidden="true"
                                  className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded border ${
                                    checked
                                      ? 'border-lime bg-lime text-ink'
                                      : 'border-white/40 bg-transparent'
                                  }`}
                                >
                                  {checked && <CheckIcon className="h-2.5 w-2.5" />}
                                </span>
                                <span className="min-w-0 flex-1">
                                  <span
                                    className={`block text-[12.5px] font-medium leading-snug ${
                                      checked ? 'line-through text-lime/90' : 'text-paper'
                                    }`}
                                  >
                                    <span className="mr-1.5 rounded bg-white/10 px-1.5 py-0.5 text-[10px] font-semibold text-lime no-underline font-mono-label">
                                      Day {topic.day}
                                    </span>
                                    {topic.title}
                                    {topic.partLabel && (
                                      <span className="ml-1.5 text-[10.5px] text-[#cfd6c9] font-mono-label">
                                        ({topic.partLabel})
                                      </span>
                                    )}
                                  </span>
                                </span>
                                <span className="shrink-0 pt-0.5 text-[10.5px] text-[#cfd6c9] font-mono-label tabular-nums">
                                  {formatHours(topic.hours)}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  </li>
                );
              })}
            </ol>
          )}
        </div>

        {/* Paused / Pruned Timeline Branch */}
        {prunedNodes.length > 0 && (
          <div className="mt-6 rounded-xl border border-dashed border-[#d9a648]/65 bg-[#1b221a] p-4">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono-label">
              <span className="uppercase tracking-[0.1em] text-[#f0cb84]">
                Paused / Skipped Branch ({prunedNodes.length} saved)
              </span>
              <span className="text-[#cfd6c9]">Saved so nothing is lost</span>
            </div>

            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {prunedNodes.map((step) => {
                const isSelected = effectiveSelectedId === step.id;
                return (
                  <div
                    key={step.id}
                    className={`flex flex-col justify-between gap-2 rounded-xl border border-dashed border-[#d9a648] bg-[#f8f1df] p-3 text-ink transition ${
                      isSelected ? 'ring-2 ring-lime ring-offset-2 ring-offset-dark' : ''
                    }`}
                  >
                    <button
                      type="button"
                      aria-pressed={isSelected}
                      onClick={() => setSelectedId(step.id)}
                      className="w-full text-left"
                    >
                      <div className="flex items-center justify-between gap-2 text-[10px] font-semibold font-mono-label">
                        <span className="rounded bg-[#efe1bc] px-1.5 py-0.5 uppercase text-[#6d490d]">
                          {step.status === 'skipped' ? 'Skipped' : 'Deferred'}
                        </span>
                        <span className="text-[#6d490d]">{formatHours(step.hours)}</span>
                      </div>
                      <span className="mt-1.5 block font-display text-[14px] font-bold text-ink">
                        {step.title}
                      </span>
                      <p className="mt-0.5 text-[12px] leading-snug text-[#5e471a]">
                        {step.reason}
                      </p>
                    </button>

                    {step.status === 'skipped' && (
                      <button
                        type="button"
                        disabled={disabled}
                        onClick={() => onRestore(step.id)}
                        className="spring-btn inline-flex w-fit items-center gap-1 rounded-md border border-[#c8ab6f] bg-paper px-2.5 py-1 text-[11.5px] font-semibold text-ink hover:bg-white"
                      >
                        <RotateCcwIcon className="h-3 w-3" />
                        Restore step
                      </button>
                    )}

                    {step.status === 'deferred' && step.isCustom && (
                      <button
                        type="button"
                        disabled={disabled}
                        onClick={() => onTogglePin(step.id)}
                        className="spring-btn inline-flex w-fit items-center gap-1 rounded-md border border-[#c8ab6f] bg-paper px-2.5 py-1 text-[11.5px] font-semibold text-ink hover:bg-white"
                      >
                        <PinIcon className="h-3 w-3" />
                        Pin to route
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Honest 3-State Final Destination Gate */}
        <div className="mx-auto h-6 w-0.5 bg-lime/55" aria-hidden="true" />
        <div
          className={`rounded-2xl border-2 p-4 sm:p-5 transition-all duration-300 ${
            plan.milestone.achieved
              ? 'border-lime bg-lime text-ink'
              : plan.milestone.unlocked
                ? 'border-lime/55 bg-[#232e1f] text-paper'
                : 'border-dashed border-[#d9a648]/80 bg-[#25221b] text-paper'
          }`}
        >
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <div className="inline-flex items-center gap-1.5 text-[10.5px] font-semibold uppercase tracking-[0.12em] font-mono-label">
                {plan.milestone.achieved ? (
                  <>
                    <UnlockIcon className="h-3.5 w-3.5" />
                    <span>Next gate unlocked</span>
                  </>
                ) : plan.milestone.unlocked ? (
                  <>
                    <FlagIconFallback className="h-3.5 w-3.5 text-lime" />
                    <span className="text-lime">Route ready · Finish prerequisites</span>
                  </>
                ) : (
                  <>
                    <LockIcon className="h-3.5 w-3.5 text-[#f0cb84]" />
                    <span className="text-[#f0cb84]">Next gate needs prerequisites</span>
                  </>
                )}
              </div>

              <h4 className="mt-1 font-display text-[19px] font-extrabold tracking-[-0.025em]">
                {profile.goal}
              </h4>
              <p
                className={`mt-1 text-[12.5px] ${
                  plan.milestone.achieved ? 'text-ink/85' : 'text-[#cfd6c9]'
                }`}
              >
                Next milestone: <strong>{plan.milestone.title}</strong> — {plan.milestone.reason}
              </p>
            </div>

            {plan.milestone.url && (
              <a
                href={plan.milestone.url}
                target="_blank"
                rel="noopener noreferrer"
                className={`spring-btn inline-flex shrink-0 items-center gap-1.5 rounded-lg border px-3 py-2 text-[12px] font-semibold ${
                  plan.milestone.achieved
                    ? 'border-ink/25 bg-ink text-lime'
                    : 'border-white/25 bg-white/10 text-paper hover:bg-white/20'
                }`}
              >
                Explore roadmap
                <ExternalLinkIcon className="h-3.5 w-3.5" />
              </a>
            )}
          </div>
        </div>
      </div>

      {/* Selected Step Detail Inspector (Resources + Full Day Outcomes) */}
      {selectedNode && (
        <div
          key={selectedNode.id}
          className="glass-bar animate-arrive rounded-2xl border p-4 sm:p-5"
        >
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
            <div className="min-w-0">
              <p className="text-[10.5px] font-medium uppercase tracking-[0.1em] text-muted font-mono-label">
                Selected step details &amp; resources
              </p>
              <h4
                className={`mt-1 font-display text-[17px] font-bold ${
                  doneSet.has(selectedNode.id) ? 'line-through text-muted' : 'text-ink'
                }`}
              >
                {selectedNode.title}
              </h4>
              <p className="mt-1 text-[13px] text-muted">{selectedNode.reason}</p>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              {selectedNode.url && (
                <a
                  href={selectedNode.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="spring-btn inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-line bg-paper px-3 py-1.5 text-[12px] font-semibold text-ink hover:border-line-strong"
                >
                  Open guide
                  <ExternalLinkIcon className="h-3.5 w-3.5" />
                </a>
              )}

              {!selectedIsActive && selectedNode.status === 'skipped' && (
                <button
                  type="button"
                  disabled={disabled}
                  onClick={() => onRestore(selectedNode.id)}
                  className="spring-btn inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-line bg-paper px-3 py-1.5 text-[12px] font-semibold text-ink hover:border-line-strong"
                >
                  <RotateCcwIcon className="h-3.5 w-3.5" />
                  Restore step
                </button>
              )}

              {!selectedIsActive &&
                selectedNode.status === 'deferred' &&
                selectedNode.isCustom && (
                  <button
                    type="button"
                    disabled={disabled}
                    onClick={() => onTogglePin(selectedNode.id)}
                    className="spring-btn inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-line bg-paper px-3 py-1.5 text-[12px] font-semibold text-ink hover:border-line-strong"
                  >
                    <PinIcon className="h-3.5 w-3.5" />
                    Pin to route
                  </button>
                )}
            </div>
          </div>

          {selectedSchedule && (
            <SubtreeDrawer
              schedule={selectedSchedule}
              isOpen={true}
              accent="default"
              completedTopicIds={completedTopicIds}
              resources={resourcesByStepId[selectedNode.id] ?? selectedNode.resources ?? []}
              onToggleDoneTopic={onToggleDoneTopic}
              onAddResource={onAddResource}
              onRemoveResource={onRemoveResource}
            />
          )}
        </div>
      )}
    </div>
  );
}
