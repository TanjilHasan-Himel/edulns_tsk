import { useEffect, useState } from 'react';
import {
  BranchIcon,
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
import type { PlanResult, PlannedStep, StudentProfile } from '../../types/plan';
import { SubtreeDrawer } from './SubtreeDrawer';

interface RoadmapViewProps {
  plan: PlanResult;
  profile: StudentProfile;
  completedStepIds: string[];
  completedTopicIds: string[];
  disabled?: boolean;
  onToggleDoneStep: (id: string) => void;
  onToggleDoneTopic: (topicId: string) => void;
  onTogglePin: (id: string) => void;
  onSkip: (id: string) => void;
  onRestore: (id: string) => void;
}

interface NodeStyle {
  card: string;
  dot: string;
  tag: string;
  tagText: string;
}

function getNodeStyle(step: PlannedStep): NodeStyle {
  if (step.status === 'added' || step.status === 'custom') {
    return {
      card: 'border-line-strong bg-sage-bg shadow-[0_2px_12px_rgba(57,75,28,0.08)]',
      dot: 'bg-lime border-ink',
      tag: 'bg-sage-badge text-sage-ink',
      tagText: step.status === 'custom' ? 'Your step' : 'New branch',
    };
  }
  if (step.status === 'deferred' || step.status === 'skipped') {
    return {
      card: 'border-dashed border-[#d9a648] bg-[#f8f1df] shadow-none',
      dot: 'bg-[#fbf5e8] border-amber-bar',
      tag: 'bg-[#efe1bc] text-[#6d490d]',
      tagText: step.status === 'skipped' ? 'Pruned · Skipped' : 'Paused · Deferred',
    };
  }
  return {
    card: 'border-line bg-paper',
    dot: 'bg-ink border-ink',
    tag: 'bg-field text-ink',
    tagText: 'Sacred trunk',
  };
}

export function RoadmapView({
  plan,
  profile,
  completedStepIds,
  completedTopicIds,
  disabled = false,
  onToggleDoneStep,
  onToggleDoneTopic,
  onTogglePin,
  onSkip,
  onRestore,
}: RoadmapViewProps) {
  const doneSet = new Set(completedStepIds);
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

  const renderNodeCard = (step: PlannedStep, index: number) => {
    const style = getNodeStyle(step);
    const isSelected = selectedId === step.id;
    const sched = plan.scheduleByStepId[step.id];

    return (
      <button
        key={step.id}
        type="button"
        onClick={() => setSelectedId(step.id)}
        className={`animate-arrive relative flex w-full flex-col rounded-xl border px-3.5 py-3 text-left transition-all duration-150 hover:-translate-y-0.5 hover:shadow-[0_6px_18px_rgba(34,41,32,0.09)] active:scale-[0.99] ${style.card} ${
          isSelected ? 'ring-2 ring-ink ring-offset-2 ring-offset-paper' : ''
        }`}
        style={{ animationDelay: `${index * 55}ms` }}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5">
            <span
              className={`h-2.5 w-2.5 shrink-0 rounded-full border-2 ${style.dot}`}
              aria-hidden="true"
            />
            <span
              className={`rounded-full px-2 py-0.5 text-[10px] font-medium uppercase tracking-[0.04em] font-mono-label ${style.tag}`}
            >
              {style.tagText}
            </span>
          </span>

          <span className="inline-flex items-center gap-1 text-[11px] text-muted font-mono-label tabular-nums">
            {step.pinned && <PinIcon className="h-3 w-3 text-ink" filled />}
            {formatHours(step.hours)}
            {sched ? ` · ${sched.totalDays}d` : ''}
          </span>
        </div>

        <span
          className={`mt-2 font-display text-[14px] font-bold leading-snug ${
            doneSet.has(step.id) ? 'line-through text-muted' : 'text-ink'
          }`}
        >
          {step.title}
        </span>

        <span className="mt-0.5 text-[11px] text-muted">
          {step.subTopics && step.subTopics.length > 0
            ? `${step.subTopics.length} sub-topics · select for daily plan`
            : step.category}
        </span>
      </button>
    );
  };

  return (
    <div className="space-y-4">
      {/* Legend */}
      <div className="flex flex-wrap items-center gap-x-3.5 gap-y-1.5 rounded-xl border border-line bg-field/65 px-3 py-2 text-[11px] text-muted font-mono-label">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full border-2 border-ink bg-ink" />
          Active trunk
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full border-2 border-ink bg-lime" />
          New branch
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full border-2 border-amber-bar bg-amber-bg" />
          Paused / Pruned
        </span>
        <span className="w-full text-[10px] text-muted/90 sm:ml-auto sm:w-auto sm:text-[11px]">
          <span className="sm:hidden">Tap any node for Day 1–N tree</span>
          <span className="hidden sm:inline">Click any node for Day 1–N tree</span>
        </span>
      </div>

      {/* Loki-inspired Sacred Timeline Tree */}
      <div className="relative overflow-hidden rounded-2xl border border-line bg-dark p-4 text-paper sm:p-6">
        {/* Blueprint micro-grid */}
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
          {/* Origin Trunk Node */}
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

          {/* Nexus Event SVG Branch Fork (Desktop curved bezier threads) */}
          <div className="relative mx-auto my-1 max-w-3xl" aria-hidden="true">
            <svg
              viewBox="0 0 600 68"
              className="hidden h-[68px] w-full md:block"
              preserveAspectRatio="none"
            >
              {/* Stem down into Nexus Event */}
              <path
                d="M 300 0 L 300 24"
                stroke="#d9fa79"
                strokeWidth="2.5"
                strokeLinecap="round"
              />
              {/* Active Sacred Branch sweeping left */}
              <path
                d={
                  prunedNodes.length > 0
                    ? 'M 300 24 C 225 24, 180 42, 150 68'
                    : 'M 300 24 L 300 68'
                }
                stroke="#d9fa79"
                strokeWidth="3"
                fill="none"
                strokeLinecap="round"
              />
              {prunedNodes.length > 0 && (
                <path
                  d="M 300 24 C 225 24, 180 42, 150 68"
                  stroke="#fdfdf8"
                  strokeOpacity="0.6"
                  strokeWidth="1.8"
                  strokeDasharray="4 10"
                  fill="none"
                  className="animate-route-flow"
                />
              )}
              {/* Pruned / Deferred dashed branch sweeping right */}
              {prunedNodes.length > 0 && (
                <path
                  d="M 300 24 C 375 24, 420 42, 450 68"
                  stroke="#b87b14"
                  strokeWidth="2.2"
                  strokeDasharray="6 6"
                  fill="none"
                  strokeLinecap="round"
                />
              )}
              {/* Nexus Event glowing node */}
              <circle
                cx="300"
                cy="24"
                r="14"
                fill="#d9fa79"
                className="animate-nexus-halo"
              />
              <circle cx="300" cy="24" r="6" fill="#d9fa79" />
            </svg>

            {/* Mobile vertical connector */}
            <div className="flex flex-col items-center py-1.5 md:hidden">
              <div className="h-3 w-0.5 bg-lime" />
              <span className="glass-dark inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[10px] font-medium uppercase tracking-[0.1em] text-lime font-mono-label">
                <BranchIcon className="h-3 w-3" />
                Nexus · {plan.detectedTopics[0] ?? 'Life Update'}
              </span>
              <div className="h-3 w-0.5 bg-lime" />
            </div>
          </div>

          {/* Desktop Nexus label */}
          <div className="mb-3 hidden justify-center md:flex">
            <span className="glass-dark inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[10px] font-medium uppercase tracking-[0.12em] text-lime font-mono-label">
              <BranchIcon className="h-3 w-3" />
              Nexus Event · {plan.isBaseline ? 'Baseline route' : plan.detectedTopics[0] ?? 'Pace shift'}
            </span>
          </div>

          {/* Timeline Branches */}
          <div
            className={`grid grid-cols-1 gap-5 ${
              prunedNodes.length > 0 ? 'md:grid-cols-2' : 'mx-auto max-w-lg'
            }`}
          >
            {/* Active Sacred Timeline */}
            <div className="space-y-0">
              <div className="mb-2.5 flex items-center justify-between px-1">
                <span className="text-[11px] font-medium uppercase tracking-[0.1em] text-lime font-mono-label">
                  Active Timeline
                </span>
                <span className="text-[11px] text-[#cfd6c9] font-mono-label tabular-nums">
                  {activeTrunkNodes.length} {activeTrunkNodes.length === 1 ? 'step' : 'steps'} · ~{plan.estimatedDays}d
                </span>
              </div>

              {activeTrunkNodes.length === 0 ? (
                <div className="rounded-xl border border-dashed border-white/20 bg-white/5 p-5 text-center text-[13px] text-[#cfd6c9]">
                  No active steps — restore a pruned step to light up your route.
                </div>
              ) : (
                activeTrunkNodes.map((node, i) => (
                  <div key={node.id} className="flex flex-col items-center">
                    {i > 0 && (
                      <div
                        className="h-4 w-0.5 bg-lime/70"
                        aria-hidden="true"
                      />
                    )}
                    {renderNodeCard(node, i)}
                  </div>
                ))
              )}
            </div>

            {/* Pruned / Deferred Timeline Branch */}
            {prunedNodes.length > 0 && (
              <div className="space-y-0">
                <div className="mb-2.5 flex items-center justify-between px-1">
                  <span className="text-[11px] font-medium uppercase tracking-[0.1em] text-[#e5c07b] font-mono-label">
                    Paused / Pruned Branch
                  </span>
                  <span className="text-[11px] text-[#cfd6c9] font-mono-label tabular-nums">
                    {prunedNodes.length} saved
                  </span>
                </div>

                {prunedNodes.map((node, i) => (
                  <div key={node.id} className="flex flex-col items-center">
                    {i > 0 && (
                      <div
                        className="h-4 w-0 border-l-2 border-dashed border-amber-bar/60"
                        aria-hidden="true"
                      />
                    )}
                    {renderNodeCard(node, activeTrunkNodes.length + i)}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Connector down to Milestone Unlock Gate */}
          <div className="mx-auto flex flex-col items-center py-2" aria-hidden="true">
            <div
              className={`h-6 w-0.5 ${
                plan.milestone.unlocked
                  ? 'bg-lime'
                  : 'border-l-2 border-dashed border-white/30'
              }`}
            />
          </div>

          {/* Prerequisite Milestone Unlock Gate */}
          <div
            className={`mx-auto max-w-lg rounded-2xl border p-4 text-center transition-all duration-300 ${
              plan.milestone.unlocked
                ? 'border-lime bg-lime text-ink shadow-[0_0_28px_rgba(217,250,121,0.22)]'
                : 'glass-dark border-dashed border-white/25 text-paper'
            }`}
          >
            <div className="flex items-center justify-center gap-2 text-[10px] font-semibold uppercase tracking-[0.14em] font-mono-label">
              {plan.milestone.unlocked ? (
                <>
                  <UnlockIcon className="h-3.5 w-3.5" />
                  <span>Milestone unlocked · Ready next</span>
                </>
              ) : (
                <>
                  <LockIcon className="h-3.5 w-3.5 text-[#e5c07b]" />
                  <span className="text-[#e5c07b]">Milestone locked</span>
                </>
              )}
            </div>

            <h4 className="mt-1.5 font-display text-[17px] font-extrabold tracking-[-0.02em]">
              {plan.milestone.title}
            </h4>
            <p
              className={`mt-1 text-[12px] leading-snug ${
                plan.milestone.unlocked ? 'text-ink/80' : 'text-[#cfd6c9]'
              }`}
            >
              {plan.milestone.reason}
            </p>
            <p
              className={`mt-1.5 text-[11px] font-mono-label tabular-nums ${
                plan.milestone.unlocked ? 'text-ink/75' : 'text-lime/80'
              }`}
            >
              {plan.milestone.completedHours} / {plan.milestone.requiredHours}h prerequisite ·{' '}
              {formatHours(plan.milestone.hours)} next
            </p>
          </div>
        </div>
      </div>

      {/* Liquid Glass Node Inspector + Live Day 1..N Sub-Tree */}
      {selectedNode && (
        <div
          key={selectedNode.id}
          className="glass-bar animate-arrive rounded-2xl border p-4 sm:p-5"
        >
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className={`rounded-full px-2 py-0.5 text-[11px] font-medium font-mono-label ${getNodeStyle(selectedNode).tag}`}
                >
                  {getNodeStyle(selectedNode).tagText}
                </span>
                <span className="text-[12px] text-muted font-mono-label">
                  {selectedNode.category} · {formatHours(selectedNode.hours)}
                </span>
              </div>

              <h4
                className={`mt-2 font-display text-[17px] font-bold ${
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
                  className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-line bg-paper px-3 py-1.5 text-[12px] font-semibold text-ink transition hover:border-line-strong"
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
                    className={`inline-flex min-h-[34px] items-center gap-1 rounded-lg border px-3 py-1.5 text-[12px] font-semibold transition active:scale-95 ${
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
                    aria-pressed={selectedNode.pinned}
                    onClick={() => onTogglePin(selectedNode.id)}
                    className={`inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border px-3 py-1.5 text-[12px] font-semibold transition active:scale-95 ${
                      selectedNode.pinned
                        ? 'border-ink bg-lime text-ink'
                        : 'border-line bg-paper text-ink hover:border-line-strong hover:bg-field'
                    }`}
                  >
                    <PinIcon className="h-3.5 w-3.5" filled={selectedNode.pinned} />
                    {selectedNode.pinned ? 'Pinned' : 'Pin'}
                  </button>
                  <button
                    type="button"
                    disabled={disabled}
                    onClick={() => onSkip(selectedNode.id)}
                    className="inline-flex min-h-[34px] items-center gap-1 rounded-lg border border-line bg-paper px-3 py-1.5 text-[12px] font-medium text-muted transition hover:bg-field hover:text-ink active:scale-95"
                  >
                    <CloseIcon className="h-3.5 w-3.5" />
                    Skip
                  </button>
                </>
              ) : selectedNode.status === 'skipped' ? (
                <button
                  type="button"
                  disabled={disabled}
                  onClick={() => onRestore(selectedNode.id)}
                  className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-line bg-paper px-3 py-1.5 text-[12px] font-semibold text-ink transition hover:border-line-strong hover:bg-field"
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
              onToggleDoneTopic={onToggleDoneTopic}
            />
          )}
        </div>
      )}
    </div>
  );
}
