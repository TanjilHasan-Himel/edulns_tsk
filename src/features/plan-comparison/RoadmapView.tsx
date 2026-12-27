import { useEffect, useState } from 'react';
import {
  CloseIcon,
  ExternalLinkIcon,
  PinIcon,
  RotateCcwIcon,
} from '../../components/Icons';
import type { PlanResult, PlannedStep, StudentProfile } from '../../types/plan';

interface RoadmapViewProps {
  plan: PlanResult;
  profile: StudentProfile;
  disabled?: boolean;
  onTogglePin: (id: string) => void;
  onSkip: (id: string) => void;
  onRestore: (id: string) => void;
}

interface NodeBadgeStyle {
  card: string;
  dot: string;
  tag: string;
  tagText: string;
}

function getNodeStyle(step: PlannedStep): NodeBadgeStyle {
  if (step.status === 'added' || step.status === 'custom') {
    return {
      card: 'border-line-strong bg-sage-bg shadow-[0_2px_10px_rgba(57,75,28,0.08)]',
      dot: 'bg-lime border-ink',
      tag: 'bg-sage-badge text-sage-ink',
      tagText: step.status === 'custom' ? 'Your step' : 'New route',
    };
  }
  if (step.status === 'deferred' || step.status === 'skipped') {
    return {
      card: 'border-dashed border-amber-border bg-amber-bg/55 opacity-85',
      dot: 'bg-amber-bg border-amber-bar',
      tag: 'bg-amber-bg text-amber-ink',
      tagText: step.status === 'skipped' ? 'Skipped' : 'Deferred',
    };
  }
  return {
    card: 'border-line bg-paper',
    dot: 'bg-ink border-ink',
    tag: 'bg-field text-ink',
    tagText: 'Retained',
  };
}

export function RoadmapView({
  plan,
  profile,
  disabled = false,
  onTogglePin,
  onSkip,
  onRestore,
}: RoadmapViewProps) {
  // Combine updated active steps + deferred/skipped baseline steps without duplicates.
  const activeById = new Map(plan.updatedSteps.map((s) => [s.id, s]));
  const combinedMap = new Map<string, PlannedStep>();

  for (const step of plan.updatedSteps) {
    combinedMap.set(step.id, step);
  }
  for (const step of plan.originalSteps) {
    if (!combinedMap.has(step.id)) {
      combinedMap.set(step.id, step);
    }
  }

  const allNodes = Array.from(combinedMap.values());
  const coreNodes = allNodes.filter((s) => s.track === 'frontend' && !s.isCustom);
  const branchNodes = allNodes.filter((s) => s.track !== 'frontend' || s.isCustom);

  const [selectedId, setSelectedId] = useState<string | null>(
    plan.updatedSteps[0]?.id ?? null
  );

  useEffect(() => {
    if (selectedId && combinedMap.has(selectedId)) return;
    setSelectedId(plan.updatedSteps[0]?.id ?? allNodes[0]?.id ?? null);
  }, [plan, selectedId]);

  const selectedNode = selectedId ? combinedMap.get(selectedId) ?? null : null;
  const selectedIsActive = selectedNode ? activeById.has(selectedNode.id) : false;

  const renderNodeButton = (step: PlannedStep, index: number) => {
    const style = getNodeStyle(step);
    const isSelected = selectedId === step.id;

    return (
      <button
        key={step.id}
        type="button"
        onClick={() => setSelectedId(step.id)}
        className={`animate-arrive relative flex w-full flex-col rounded-xl border px-3.5 py-3 text-left transition-all duration-150 hover:-translate-y-0.5 hover:shadow-[0_6px_16px_rgba(34,41,32,0.08)] active:scale-[0.99] ${style.card} ${
          isSelected ? 'ring-2 ring-ink ring-offset-2 ring-offset-paper' : ''
        }`}
        style={{ animationDelay: `${index * 55}ms` }}
      >
        <div className="flex items-center justify-between gap-2">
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
            {step.hours}h
          </span>
        </div>

        <span className="mt-2 font-display text-[14px] font-bold leading-snug text-ink">
          {step.title}
        </span>
        <span className="mt-0.5 text-[11px] text-muted font-mono-label">
          {step.category}
        </span>
      </button>
    );
  };

  return (
    <div className="space-y-4">
      {/* Legend */}
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 rounded-xl border border-line bg-field/60 px-3 py-2 text-[11px] text-muted font-mono-label">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full border-2 border-ink bg-ink" />
          Retained
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full border-2 border-ink bg-lime" />
          Added
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full border-2 border-amber-bar bg-amber-bg" />
          Deferred / Skipped
        </span>
        <span className="w-full text-[10px] text-muted/90 sm:ml-auto sm:w-auto sm:text-[11px]">
          <span className="sm:hidden">Tap any node to inspect</span>
          <span className="hidden sm:inline">Click any node to inspect</span>
        </span>
      </div>

      {/* Connected roadmap.sh-style node map */}
      <div className="relative rounded-2xl border border-line bg-field/40 p-4 sm:p-5">
        {/* Start Node */}
        <div className="mx-auto flex max-w-sm flex-col items-center rounded-xl border-2 border-ink bg-ink px-4 py-3 text-center text-paper shadow-sm">
          <span className="text-[10px] font-medium uppercase tracking-[0.14em] text-lime font-mono-label">
            Starting point
          </span>
          <span className="mt-0.5 font-display text-[15px] font-bold">
            Current skills
          </span>
          <span className="mt-1 text-[12px] text-[#cfd6c9]">
            {profile.skills.join(' · ')}
          </span>
        </div>

        {/* Connector down to branches */}
        <div className="mx-auto flex flex-col items-center" aria-hidden="true">
          <div className="h-5 w-0.5 bg-ink/60" />
          <div className="hidden h-0.5 w-1/2 rounded-full bg-line-strong sm:block" />
        </div>

        {/* Branches Grid */}
        <div
          className={`grid grid-cols-1 gap-5 ${
            branchNodes.length > 0 ? 'md:grid-cols-2' : 'mx-auto max-w-md'
          }`}
        >
          {/* Core / Frontend Spine */}
          <div className="space-y-0">
            <div className="mb-2.5 flex items-center justify-between px-1">
              <span className="text-[11px] font-medium uppercase tracking-[0.1em] text-muted font-mono-label">
                Core Frontend Track
              </span>
              <span className="text-[11px] text-muted font-mono-label">
                {coreNodes.filter((n) => activeById.has(n.id)).length}/{coreNodes.length} active
              </span>
            </div>

            {coreNodes.map((node, i) => (
              <div key={node.id} className="flex flex-col items-center">
                {i > 0 && (
                  <div
                    className={`h-4 w-0.5 ${
                      activeById.has(node.id)
                        ? 'bg-ink/55'
                        : 'border-l-2 border-dashed border-amber-bar/70'
                    }`}
                    aria-hidden="true"
                  />
                )}
                {renderNodeButton(node, i)}
              </div>
            ))}
          </div>

          {/* Adaptive / New Interest / Custom Branch */}
          {branchNodes.length > 0 && (
            <div className="space-y-0">
              <div className="mb-2.5 flex items-center justify-between px-1">
                <span className="text-[11px] font-medium uppercase tracking-[0.1em] text-sage-ink font-mono-label">
                  Adapted &amp; Custom Branch
                </span>
                <span className="rounded-full bg-sage-badge px-2 py-0.5 text-[10px] font-medium text-sage-ink font-mono-label">
                  {plan.detectedTopics[0] ?? 'Custom'}
                </span>
              </div>

              {branchNodes.map((node, i) => (
                <div key={node.id} className="flex flex-col items-center">
                  {i > 0 && (
                    <div
                      className="h-4 w-0.5 bg-line-strong"
                      aria-hidden="true"
                    />
                  )}
                  {renderNodeButton(node, coreNodes.length + i)}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Connector down to Career Goal */}
        <div className="mx-auto flex flex-col items-center" aria-hidden="true">
          <div className="hidden h-0.5 w-1/2 rounded-full bg-line-strong sm:block" />
          <div className="h-5 w-0.5 bg-ink/60" />
        </div>

        {/* Goal Node */}
        <div className="mx-auto flex max-w-sm flex-col items-center rounded-xl border-2 border-ink bg-lime px-4 py-3 text-center text-ink shadow-sm">
          <span className="text-[10px] font-medium uppercase tracking-[0.14em] text-sage-ink font-mono-label">
            Target goal
          </span>
          <span className="mt-0.5 font-display text-[15px] font-bold">
            {profile.goal}
            {!plan.isBaseline && plan.activeTrack === 'robotics' ? ' + Robotics' : ''}
          </span>
          <span className="mt-0.5 text-[12px] text-ink/75 font-mono-label">
            {plan.scheduledHours} / {plan.weeklyHours}h scheduled weekly
          </span>
        </div>
      </div>

      {/* Selected Node Inspector */}
      {selectedNode && (
        <div
          key={selectedNode.id}
          className="animate-arrive rounded-xl border border-line bg-paper p-4 shadow-[0_2px_10px_rgba(34,41,32,0.04)]"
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
                  {selectedNode.category} · {selectedNode.hours}h / week
                </span>
              </div>

              <h4 className="mt-2 font-display text-[16px] font-bold text-ink">
                {selectedNode.title}
              </h4>
              <p className="mt-1 text-[13px] text-muted">{selectedNode.reason}</p>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              {selectedNode.url && !selectedNode.isCustom && (
                <a
                  href={selectedNode.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-field px-3 py-1.5 text-[12px] font-semibold text-ink transition hover:border-line-strong"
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
                    aria-pressed={selectedNode.pinned}
                    onClick={() => onTogglePin(selectedNode.id)}
                    className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-[12px] font-semibold transition active:scale-95 ${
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
                    className="inline-flex items-center gap-1 rounded-lg border border-line bg-paper px-3 py-1.5 text-[12px] font-medium text-muted transition hover:bg-field hover:text-ink active:scale-95"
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
                  className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-paper px-3 py-1.5 text-[12px] font-semibold text-ink transition hover:border-line-strong hover:bg-field"
                >
                  <RotateCcwIcon className="h-3.5 w-3.5" />
                  Restore step
                </button>
              ) : null}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
