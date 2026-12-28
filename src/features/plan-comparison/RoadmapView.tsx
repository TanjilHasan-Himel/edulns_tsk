import { useEffect, useState } from 'react';
import {
  CheckIcon,
  CloseIcon,
  ExternalLinkIcon,
  FlameIcon,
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

  const allNodes = Array.from(combinedMap.values());
  const activeTrunkNodes = allNodes.filter((s) => activeById.has(s.id));
  const prunedNodes = allNodes.filter((s) => !activeById.has(s.id));

  const [selectedId, setSelectedId] = useState<string | null>(
    plan.updatedSteps[0]?.id ?? null
  );

  useEffect(() => {
    if (selectedId && combinedMap.has(selectedId)) return;
    setSelectedId(plan.updatedSteps[0]?.id ?? allNodes[0]?.id ?? null);
  }, [plan, selectedId]);

  const selectedNode = selectedId ? combinedMap.get(selectedId) ?? null : null;
  const selectedIsActive = selectedNode ? activeById.has(selectedNode.id) : false;
  const selectedSchedule = selectedNode
    ? plan.scheduleByStepId[selectedNode.id]
    : undefined;

  const getBranchChips = (step: PlannedStep) => {
    const sched = plan.scheduleByStepId[step.id];
    if (!sched) return [];
    return sched.days.flatMap((d) =>
      d.topics.map((t) => ({
        ...t,
        day: d.day,
      }))
    );
  };

  return (
    <div className="space-y-4">
      {/* Legend */}
      <div className="flex flex-wrap items-center gap-x-3.5 gap-y-1.5 rounded-xl border border-line bg-field/65 px-3 py-2 text-[11px] text-muted font-mono-label">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-sm border-2 border-ink bg-lime" />
          Core / New milestone
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-sm border border-dashed border-[#c7b382] bg-[#f8f1df]" />
          Paused / Pruned
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-ink" />
          Sub-topic done
        </span>
        <span className="w-full text-[10px] text-muted/90 sm:ml-auto sm:w-auto sm:text-[11px]">
          roadmap.sh × Sacred Timeline · select any node
        </span>
      </div>

      {/* roadmap.sh-style center spine + Loki branching timeline */}
      <div className="relative overflow-hidden rounded-2xl border border-line bg-dark p-4 text-paper sm:p-6">
        {/* Subtle blueprint dot grid */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-[0.06]"
          style={{
            backgroundImage:
              'linear-gradient(to right, #d9fa79 1px, transparent 1px), linear-gradient(to bottom, #d9fa79 1px, transparent 1px)',
            backgroundSize: '32px 32px',
          }}
        />

        <div className="relative">
          {/* Origin Node */}
          <div className="glass-dark mx-auto flex max-w-xl flex-col items-center rounded-2xl px-4 py-3 text-center">
            <span className="inline-flex flex-wrap items-center justify-center gap-x-1.5 gap-y-0.5 text-[10px] font-medium uppercase tracking-[0.14em] text-lime font-mono-label">
              <FlameIcon className="h-3.5 w-3.5 shrink-0" filled />
              <span className="whitespace-nowrap">Timeline origin</span>
              <span aria-hidden="true">·</span>
              <span className="whitespace-nowrap">{formatHours(plan.dailyHours)} / day</span>
            </span>
            <span className="mt-1 font-display text-[15px] font-bold leading-snug text-paper sm:text-[16px]">
              {profile.name} — {profile.skills.join(' · ')}
            </span>
          </div>

          {/* Center Spine Stem */}
          <div className="mx-auto h-6 w-0.5 bg-lime" aria-hidden="true" />

          {/* Milestones stacked along center spine with left/right dotted sub-topic branches */}
          <div className="space-y-0">
            {activeTrunkNodes.map((step, idx) => {
              const isSelected = selectedId === step.id;
              const isDone = doneSet.has(step.id);
              const isNew = step.status === 'added' || step.status === 'custom';
              const sched = plan.scheduleByStepId[step.id];
              const chips = getBranchChips(step);
              const leftChips = chips.filter((_, i) => i % 2 === 0);
              const rightChips = chips.filter((_, i) => i % 2 === 1);

              return (
                <div key={step.id} className="flex flex-col items-center">
                  {idx > 0 && (
                    <div className="h-6 w-0.5 bg-lime/80" aria-hidden="true" />
                  )}

                  {/* Desktop 3-col roadmap.sh row: [Left sub-topics] -··- [CENTER MILESTONE] -··- [Right sub-topics] */}
                  <div className="grid w-full grid-cols-1 items-center gap-2.5 md:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] md:gap-0">
                    {/* Left dotted sub-topics (Desktop) */}
                    <div className="hidden flex-col items-end gap-1.5 md:flex">
                      {leftChips.map((chip) => {
                        const chipDone = doneTopicSet.has(chip.id);
                        return (
                          <div key={chip.id} className="flex items-center">
                            <button
                              type="button"
                              onClick={() => onToggleDoneTopic(chip.id)}
                              className={`spring-btn flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-left text-[11.5px] font-medium ${
                                chipDone
                                  ? 'border-lime/70 bg-lime/20 text-lime line-through opacity-85'
                                  : 'border-white/18 bg-[#2a3327] text-paper hover:border-lime/60'
                              }`}
                            >
                              <span
                                className={`flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded-full border ${
                                  chipDone
                                    ? 'border-lime bg-lime text-ink'
                                    : 'border-white/40'
                                }`}
                              >
                                {chipDone && <CheckIcon className="h-2.5 w-2.5" />}
                              </span>
                              <span className="truncate max-w-[165px]">
                                D{chip.day}: {chip.title}
                              </span>
                            </button>
                            <span
                              aria-hidden="true"
                              className="h-0 w-7 border-t-2 border-dotted border-lime/55"
                            />
                          </div>
                        );
                      })}
                    </div>

                    {/* Center Spine Milestone Node (roadmap.sh yellow-lime / crisp box) */}
                    <div className="relative flex flex-col items-center">
                      <button
                        type="button"
                        onClick={() => setSelectedId(step.id)}
                        className={`spring-btn relative w-full rounded-xl border-2 px-4 py-3 text-center md:w-[238px] ${
                          isDone
                            ? 'border-lime/70 bg-[#2c3828] text-paper'
                            : isNew
                              ? 'border-lime bg-lime text-ink shadow-[0_0_24px_rgba(217,250,121,0.2)]'
                              : 'border-[#d9fa79]/85 bg-paper text-ink shadow-[0_6px_18px_rgba(0,0,0,0.25)]'
                        } ${isSelected ? 'ring-2 ring-white/90 ring-offset-2 ring-offset-dark' : ''}`}
                      >
                        <div className="flex items-center justify-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.08em] font-mono-label">
                          {isDone ? (
                            <span className="inline-flex items-center gap-0.5 text-lime">
                              <CheckIcon className="h-3 w-3" />
                              Done
                            </span>
                          ) : (
                            <span className={isNew ? 'text-ink/80' : 'text-sage-ink'}>
                              {step.status === 'custom'
                                ? 'Your step'
                                : step.status === 'added'
                                  ? 'New branch'
                                  : 'Core step'}
                            </span>
                          )}
                          {step.pinned && (
                            <PinIcon
                              className={`h-3 w-3 ${isDone ? 'text-lime' : 'text-ink'}`}
                              filled
                            />
                          )}
                        </div>

                        <span
                          className={`mt-1 block font-display text-[14px] font-extrabold leading-snug ${
                            isDone ? 'line-through text-paper/85' : ''
                          }`}
                        >
                          {step.title}
                        </span>

                        <span
                          className={`mt-0.5 block text-[11px] font-mono-label tabular-nums ${
                            isDone
                              ? 'text-[#cfd6c9]'
                              : isNew
                                ? 'text-ink/75'
                                : 'text-muted'
                          }`}
                        >
                          {formatHours(step.hours)} · {sched ? `${sched.totalDays}d` : ''}
                        </span>
                      </button>

                      {/* Inline roadmap.sh-style quick action bar on selected node */}
                      {isSelected && (
                        <div className="animate-pop-in mt-2 inline-flex items-center gap-1 rounded-full border border-white/20 bg-[#1a2019]/95 px-2 py-1 shadow-xl">
                          <button
                            type="button"
                            disabled={disabled}
                            onClick={() => onToggleDoneStep(step.id)}
                            className={`spring-btn inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                              isDone ? 'bg-lime text-ink' : 'text-paper hover:bg-white/10'
                            }`}
                          >
                            <CheckIcon className="h-3 w-3" />
                            Done
                          </button>
                          <button
                            type="button"
                            disabled={disabled}
                            onClick={() => onTogglePin(step.id)}
                            className={`spring-btn inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                              step.pinned ? 'bg-lime text-ink' : 'text-paper hover:bg-white/10'
                            }`}
                          >
                            <PinIcon className="h-3 w-3" filled={step.pinned} />
                            {step.pinned ? 'Pinned' : 'Pin'}
                          </button>
                          <button
                            type="button"
                            disabled={disabled}
                            onClick={() => onSkip(step.id)}
                            className="spring-btn inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium text-[#e5c07b] hover:bg-white/10"
                          >
                            <CloseIcon className="h-3 w-3" />
                            Skip
                          </button>
                        </div>
                      )}
                    </div>

                    {/* Right dotted sub-topics (Desktop) */}
                    <div className="hidden flex-col items-start gap-1.5 md:flex">
                      {rightChips.map((chip) => {
                        const chipDone = doneTopicSet.has(chip.id);
                        return (
                          <div key={chip.id} className="flex items-center">
                            <span
                              aria-hidden="true"
                              className="h-0 w-7 border-t-2 border-dotted border-lime/55"
                            />
                            <button
                              type="button"
                              onClick={() => onToggleDoneTopic(chip.id)}
                              className={`spring-btn flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-left text-[11.5px] font-medium ${
                                chipDone
                                  ? 'border-lime/70 bg-lime/20 text-lime line-through opacity-85'
                                  : 'border-white/18 bg-[#2a3327] text-paper hover:border-lime/60'
                              }`}
                            >
                              <span
                                className={`flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded-full border ${
                                  chipDone
                                    ? 'border-lime bg-lime text-ink'
                                    : 'border-white/40'
                                }`}
                              >
                                {chipDone && <CheckIcon className="h-2.5 w-2.5" />}
                              </span>
                              <span className="truncate max-w-[165px]">
                                D{chip.day}: {chip.title}
                              </span>
                            </button>
                          </div>
                        );
                      })}
                    </div>

                    {/* Mobile compact sub-topic dotted list */}
                    {chips.length > 0 && (
                      <div className="ml-4 space-y-1.5 border-l-2 border-dotted border-lime/50 pl-3 md:hidden">
                        {chips.map((chip) => {
                          const chipDone = doneTopicSet.has(chip.id);
                          return (
                            <button
                              key={chip.id}
                              type="button"
                              onClick={() => onToggleDoneTopic(chip.id)}
                              className={`flex w-full items-center gap-2 rounded-lg border px-2.5 py-1.5 text-left text-[11.5px] font-medium ${
                                chipDone
                                  ? 'border-lime/65 bg-lime/15 text-lime line-through'
                                  : 'border-white/18 bg-[#2a3327] text-paper'
                              }`}
                            >
                              <span
                                className={`flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded-full border ${
                                  chipDone ? 'border-lime bg-lime text-ink' : 'border-white/40'
                                }`}
                              >
                                {chipDone && <CheckIcon className="h-2.5 w-2.5" />}
                              </span>
                              <span>
                                D{chip.day}: {chip.title}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Paused / Pruned Timeline Branch */}
          {prunedNodes.length > 0 && (
            <div className="mt-6 rounded-xl border border-dashed border-[#d9a648]/60 bg-[#1a2019]/75 p-3.5">
              <div className="mb-2.5 flex items-center justify-between gap-2 text-[11px] font-mono-label">
                <span className="uppercase tracking-[0.1em] text-[#e5c07b]">
                  Paused / Pruned Branch
                </span>
                <span className="text-[#cfd6c9]">{prunedNodes.length} saved</span>
              </div>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {prunedNodes.map((step) => (
                  <button
                    key={step.id}
                    type="button"
                    onClick={() => setSelectedId(step.id)}
                    className={`spring-btn rounded-xl border border-dashed border-[#d9a648] bg-[#f8f1df] px-3 py-2.5 text-left ${
                      selectedId === step.id ? 'ring-2 ring-lime' : ''
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 text-[10px] font-mono-label">
                      <span className="rounded bg-[#efe1bc] px-1.5 py-0.5 uppercase text-[#6d490d]">
                        {step.status === 'skipped' ? 'Pruned · Skipped' : 'Paused · Deferred'}
                      </span>
                      <span className="text-[#6d490d]">{formatHours(step.hours)}</span>
                    </div>
                    <span className="mt-1.5 block font-display text-[13.5px] font-bold text-ink">
                      {step.title}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Final Destination / Milestone Unlock Gate */}
          <div className="mx-auto h-6 w-0.5 border-l-2 border-dashed border-lime/70" aria-hidden="true" />
          <div
            className={`mx-auto max-w-lg rounded-2xl border-2 p-4 text-center transition-all duration-300 ${
              plan.milestone.unlocked
                ? 'border-lime bg-lime text-ink shadow-[0_0_28px_rgba(217,250,121,0.24)]'
                : 'glass-dark border-dashed border-white/25 text-paper'
            }`}
          >
            <div className="flex items-center justify-center gap-2 text-[10px] font-semibold uppercase tracking-[0.14em] font-mono-label">
              {plan.milestone.unlocked ? (
                <>
                  <UnlockIcon className="h-3.5 w-3.5" />
                  <span>Final destination unlocked</span>
                </>
              ) : (
                <>
                  <LockIcon className="h-3.5 w-3.5 text-[#e5c07b]" />
                  <span className="text-[#e5c07b]">Destination locked</span>
                </>
              )}
            </div>

            <h4 className="mt-1.5 font-display text-[18px] font-extrabold tracking-[-0.025em]">
              {profile.goal}
            </h4>
            <p
              className={`mt-1 text-[12px] font-medium ${
                plan.milestone.unlocked ? 'text-ink/85' : 'text-lime/90'
              }`}
            >
              Next gate: {plan.milestone.title}
            </p>
            <p
              className={`mt-0.5 text-[11px] font-mono-label tabular-nums ${
                plan.milestone.unlocked ? 'text-ink/75' : 'text-[#cfd6c9]'
              }`}
            >
              {plan.milestone.completedHours} / {plan.milestone.requiredHours}h prerequisite ·{' '}
              {plan.milestone.reason}
            </p>
          </div>
        </div>
      </div>

      {/* Liquid Glass Node Inspector + Resources + Day 1..N Sub-Tree */}
      {selectedNode && (
        <div
          key={selectedNode.id}
          className="glass-bar animate-arrive rounded-2xl border p-4 sm:p-5"
        >
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
            <div className="min-w-0">
              <h4
                className={`font-display text-[17px] font-bold ${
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
                  Guide
                  <ExternalLinkIcon className="h-3.5 w-3.5" />
                </a>
              )}

              {selectedIsActive ? (
                <>
                  <button
                    type="button"
                    disabled={disabled}
                    aria-pressed={doneSet.has(selectedNode.id)}
                    onClick={() => onToggleDoneStep(selectedNode.id)}
                    className={`spring-btn inline-flex min-h-[34px] items-center gap-1 rounded-lg border px-3 py-1.5 text-[12px] font-semibold ${
                      doneSet.has(selectedNode.id)
                        ? 'border-ink bg-ink text-lime'
                        : 'border-line bg-paper text-ink hover:border-line-strong hover:bg-field'
                    }`}
                  >
                    <CheckIcon className="h-3.5 w-3.5" />
                    {doneSet.has(selectedNode.id) ? 'Done' : 'Mark done'}
                  </button>
                  <button
                    type="button"
                    disabled={disabled}
                    onClick={() => onTogglePin(selectedNode.id)}
                    className={`spring-btn inline-flex min-h-[34px] items-center gap-1 rounded-lg border px-3 py-1.5 text-[12px] font-semibold ${
                      selectedNode.pinned
                        ? 'border-ink bg-lime text-ink'
                        : 'border-line bg-paper text-ink hover:border-line-strong hover:bg-field'
                    }`}
                  >
                    <PinIcon className="h-3.5 w-3.5" filled={selectedNode.pinned} />
                    {selectedNode.pinned ? 'Pinned' : 'Pin'}
                  </button>
                </>
              ) : selectedNode.status === 'skipped' ? (
                <button
                  type="button"
                  disabled={disabled}
                  onClick={() => onRestore(selectedNode.id)}
                  className="spring-btn inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-line bg-paper px-3 py-1.5 text-[12px] font-semibold text-ink hover:border-line-strong hover:bg-field"
                >
                  <RotateCcwIcon className="h-3.5 w-3.5" />
                  Restore step
                </button>
              ) : null}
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
