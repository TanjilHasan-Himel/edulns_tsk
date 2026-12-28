import { parseNote } from './parseNote.ts';
import {
  clampDailyHours,
  dailyToWeeklyHours,
  evaluateMilestone,
  formatHours,
  scheduleSubtree,
} from './scheduleSubtree.ts';
import type {
  BranchKind,
  LearningStep,
  LifeUpdateInput,
  PlanResult,
  PlannedStep,
  SubtreeSchedule,
  TrackConfig,
  UserChoices,
} from '../types/plan';

function resolveActiveBranch(
  track: TrackConfig,
  input: LifeUpdateInput
): { branch: BranchKind; topics: string[] } {
  const noteIntent = parseNote(input.note);
  if (noteIntent.branch) {
    return { branch: noteIntent.branch, topics: noteIntent.topics };
  }

  const preset = track.scenarios.find((s) => s.id === input.scenarioId);
  if (preset && preset.branchHint !== 'core') {
    const label = preset.label.replace(/^Discovered\s+/i, '');
    return { branch: preset.branchHint, topics: [label] };
  }

  return { branch: 'core', topics: [] };
}

function getBranchAdditions(
  track: TrackConfig,
  branch: BranchKind
): LearningStep[] {
  if (branch === 'core' || branch === 'custom') return [];
  return track.branchCatalog[branch] ?? [];
}

function buildHeadline(
  track: TrackConfig,
  input: LifeUpdateInput,
  dailyHours: number,
  weeklyHours: number,
  topics: string[],
  isBaseline: boolean
): string {
  const paceLabel = `${formatHours(dailyHours)}/day · ${formatHours(weeklyHours)}/wk`;
  if (isBaseline) {
    return `Original ${track.shortLabel} route · ${paceLabel}`;
  }

  const prefix = input.isExample ? 'Example update' : 'Updated route';
  const focus = topics[0] ?? track.shortLabel;
  return `${prefix} · ${focus} at ${paceLabel}`;
}

export function adaptPlan(
  track: TrackConfig,
  input: LifeUpdateInput,
  choices: UserChoices
): PlanResult {
  const dailyHours = clampDailyHours(input.dailyHours);
  const weeklyHours = dailyToWeeklyHours(dailyHours);
  const pinnedSet = new Set(choices.pinnedIds);
  const skippedSet = new Set(choices.skippedIds);
  const { branch: activeBranch, topics } = resolveActiveBranch(track, input);

  const isBaseline =
    (Boolean(input.isReset) || input.scenarioId === null) &&
    choices.customSteps.length === 0 &&
    choices.pinnedIds.length === 0 &&
    choices.skippedIds.length === 0 &&
    !input.note.trim();

  const additions = isBaseline ? [] : getBranchAdditions(track, activeBranch);
  const allBranchCatalog = Object.values(track.branchCatalog).flatMap(
    (items) => items ?? []
  );

  const allKnownSteps: LearningStep[] = [
    ...track.baselineSteps,
    ...allBranchCatalog,
    track.fallbackStep,
    ...choices.customSteps,
  ];
  const catalogById = new Map<string, LearningStep>(
    allKnownSteps.map((s) => [s.id, s])
  );
  const baselineIds = new Set(track.baselineSteps.map((s) => s.id));

  // 1. Pinned steps always stay (never silently drop user choices).
  const updatedSteps: PlannedStep[] = [];
  const usedIds = new Set<string>();
  let remainingBudget = weeklyHours;

  for (const id of choices.pinnedIds) {
    if (usedIds.has(id) || skippedSet.has(id)) continue;
    const step = catalogById.get(id);
    if (!step) continue;

    updatedSteps.push({
      ...step,
      status: step.isCustom
        ? 'custom'
        : baselineIds.has(step.id)
          ? 'retained'
          : 'added',
      pinned: true,
      reason: step.isCustom
        ? 'Your own step. It stays on your route while pinned.'
        : 'You pinned this step, so it stays on your route.',
    });
    usedIds.add(id);
    remainingBudget -= step.hours;
  }

  const pushIfFits = (
    step: LearningStep,
    status: PlannedStep['status'],
    reason: string
  ): boolean => {
    if (usedIds.has(step.id) || skippedSet.has(step.id)) return false;
    if (step.hours > remainingBudget + 0.001) return false;

    updatedSteps.push({
      ...step,
      status,
      pinned: false,
      reason,
    });
    usedIds.add(step.id);
    remainingBudget -= step.hours;
    return true;
  };

  // 2. When shifting to a new branch (e.g. robotics), keep the first core foundation then add branch steps.
  if (activeBranch !== 'core' && additions.length > 0 && !isBaseline) {
    if (activeBranch === 'robotics' && track.baselineSteps[0]) {
      pushIfFits(
        track.baselineSteps[0],
        'retained',
        'Core foundation kept alongside your new interest.'
      );
      for (const addStep of additions) {
        pushIfFits(
          addStep,
          'added',
          `Added for your ${topics[0] ?? 'new'} focus within ${formatHours(weeklyHours)}/wk.`
        );
      }
      for (const baseStep of track.baselineSteps.slice(1)) {
        pushIfFits(
          baseStep,
          'retained',
          'Fits inside your remaining weekly study budget.'
        );
      }
    } else {
      for (const baseStep of track.baselineSteps) {
        pushIfFits(
          baseStep,
          'retained',
          'Still aligns with your track goal and fits this week.'
        );
      }
      for (const addStep of additions) {
        pushIfFits(
          addStep,
          'added',
          `Added for your ${topics[0] ?? 'new'} focus using your available hours.`
        );
      }
    }
  } else {
    for (const baseStep of track.baselineSteps) {
      pushIfFits(
        baseStep,
        'retained',
        isBaseline
          ? `Part of your original ${track.shortLabel} route.`
          : 'Still aligns with your goal and fits your current pace.'
      );
    }
  }

  // 2b. Unpinned, non-skipped custom steps fit into remaining budget or defer cleanly.
  const deferredCustomSteps: PlannedStep[] = [];
  for (const step of choices.customSteps) {
    if (usedIds.has(step.id) || skippedSet.has(step.id)) continue;
    const fitted = pushIfFits(
      step,
      'custom',
      'Your own step fitted into your weekly study budget.'
    );
    if (!fitted) {
      deferredCustomSteps.push({
        ...step,
        status: 'deferred',
        pinned: false,
        reason: 'Paused — exceeds your remaining weekly budget unless pinned.',
      });
    }
  }

  // 3. Bite-sized fallback when tight budget leaves room only for a short step.
  const hasRecommended = updatedSteps.some((s) => !s.isCustom);
  if (
    !hasRecommended &&
    remainingBudget >= track.fallbackStep.hours - 0.001 &&
    !skippedSet.has(track.fallbackStep.id)
  ) {
    pushIfFits(
      track.fallbackStep,
      'added',
      `A bite-sized ${formatHours(track.fallbackStep.hours)} step tailored to your tighter pace.`
    );
  } else if (
    !isBaseline &&
    remainingBudget >= track.fallbackStep.hours - 0.001 &&
    updatedSteps.length <= 1 &&
    weeklyHours <= 7 &&
    !skippedSet.has(track.fallbackStep.id)
  ) {
    pushIfFits(
      track.fallbackStep,
      'added',
      'Keeps momentum steady without overloading your week.'
    );
  }

  // 4. Column A (Original plan) statuses + clear 1-line reasons.
  const originalSteps: PlannedStep[] = track.baselineSteps.map((step) => {
    if (skippedSet.has(step.id)) {
      return {
        ...step,
        status: 'skipped',
        pinned: false,
        reason: 'You chose to skip this step.',
      };
    }

    if (usedIds.has(step.id)) {
      return {
        ...step,
        status: 'retained',
        pinned: pinnedSet.has(step.id),
        reason: pinnedSet.has(step.id)
          ? 'Pinned by you on your updated route.'
          : 'Carried forward to your updated route.',
      };
    }

    return {
      ...step,
      status: 'deferred',
      pinned: false,
      reason:
        !isBaseline && activeBranch === 'robotics'
          ? 'Paused to make room for your robotics shift this week.'
          : 'Does not fit your current weekly time budget.',
    };
  });

  // 5. Skipped restore links.
  const skippedSteps: LearningStep[] = [];
  for (const id of choices.skippedIds) {
    const step = catalogById.get(id);
    if (step) skippedSteps.push(step);
  }

  // 6. Compute Day 1..N sub-tree schedules for every visible step + prerequisite unlock gate.
  const scheduleByStepId: Record<string, SubtreeSchedule> = {};
  for (const step of [
    ...updatedSteps,
    ...originalSteps,
    ...skippedSteps,
    ...deferredCustomSteps,
  ]) {
    if (!scheduleByStepId[step.id]) {
      scheduleByStepId[step.id] = scheduleSubtree(step, dailyHours);
    }
  }

  const scheduledHours = updatedSteps.reduce((sum, step) => sum + step.hours, 0);
  const pinnedHours = updatedSteps
    .filter((step) => step.pinned)
    .reduce((sum, step) => sum + step.hours, 0);
  const overBudgetHours = Math.max(0, pinnedHours - weeklyHours);
  const estimatedDays = updatedSteps.reduce(
    (sum, step) => sum + (scheduleByStepId[step.id]?.totalDays ?? 0),
    0
  );

  const milestone = evaluateMilestone(
    track.milestone,
    updatedSteps,
    allKnownSteps,
    choices.completedStepIds
  );

  const completedSet = new Set(choices.completedStepIds);
  const doneSteps = updatedSteps.filter((s) => completedSet.has(s.id)).length;
  const totalSteps = updatedSteps.length;

  const counts = {
    added: updatedSteps.filter((s) => s.status === 'added' || s.status === 'custom').length,
    deferred:
      originalSteps.filter((s) => s.status === 'deferred').length +
      deferredCustomSteps.length,
    skipped: skippedSteps.length,
    retained: updatedSteps.filter(
      (s) => s.status === 'retained' && baselineIds.has(s.id)
    ).length,
  };

  let subline: string;
  if (isBaseline) {
    subline =
      'Starting clean with 0 changes. Pick a scenario on the left or check steps done.';
  } else if (overBudgetHours > 0) {
    subline = `Pinned steps keep ${formatHours(pinnedHours)} on your route, ${formatHours(overBudgetHours)} over budget.`;
  } else {
    const parts = [`${counts.added} added`, `${counts.deferred} deferred`];
    if (counts.skipped > 0) parts.push(`${counts.skipped} skipped`);
    parts.push(`${formatHours(scheduledHours)} of ${formatHours(weeklyHours)} scheduled`);
    if (estimatedDays > 0) parts.push(`~${estimatedDays} study days`);
    subline = parts.join(' · ');
  }

  return {
    trackId: track.id,
    headline: buildHeadline(
      track,
      input,
      dailyHours,
      weeklyHours,
      topics,
      isBaseline
    ),
    subline,
    dailyHours,
    weeklyHours,
    scheduledHours,
    estimatedDays,
    overBudgetHours,
    activeBranch,
    detectedTopics: topics,
    isBaseline,
    originalSteps,
    updatedSteps,
    skippedSteps,
    deferredCustomSteps,
    scheduleByStepId,
    milestone,
    counts,
    doneSteps,
    totalSteps,
  };
}
