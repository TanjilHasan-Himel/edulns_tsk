import { BASELINE_STEPS, STEP_CATALOG } from '../data/mockPlan';
import { parseNote } from '../features/life-update/parseNote';
import type {
  LearningStep,
  LifeUpdateInput,
  PlanResult,
  PlannedStep,
  TrackId,
  UserChoices,
} from '../types/plan';

function clampHours(hours: number): number {
  return Math.max(2, Math.min(20, Math.round(hours)));
}

function resolveActiveTrack(input: LifeUpdateInput): {
  track: TrackId;
  topics: string[];
} {
  const noteIntent = parseNote(input.note);

  if (noteIntent.track) {
    return { track: noteIntent.track, topics: noteIntent.topics };
  }

  if (input.scenarioId === 'robotics') {
    return { track: 'robotics', topics: ['Robotics'] };
  }

  if (input.scenarioId === 'more-time') {
    return { track: 'practice', topics: ['Testing'] };
  }

  return { track: 'frontend', topics: [] };
}

function getTrackAdditions(track: TrackId, weeklyHours: number): LearningStep[] {
  if (track === 'robotics') {
    return [STEP_CATALOG.pythonFundamentals, STEP_CATALOG.arduinoBasics];
  }

  if (track === 'design') {
    return [STEP_CATALOG.figmaToCode];
  }

  if (track === 'practice' || weeklyHours >= 15) {
    return [STEP_CATALOG.testReactComponent];
  }

  return [];
}

function buildHeadline(
  input: LifeUpdateInput,
  activeTrack: TrackId,
  weeklyHours: number,
  isBaseline: boolean
): string {
  if (isBaseline) {
    return `Original frontend route · ${weeklyHours}h / week`;
  }

  const prefix = input.isExample ? 'Example update' : 'Updated route';
  const trackLabel =
    activeTrack === 'robotics'
      ? 'Robotics'
      : activeTrack === 'design'
        ? 'UI & Design'
        : activeTrack === 'practice'
          ? 'Frontend + Testing'
          : 'Frontend learning';

  return `${prefix} · ${trackLabel} at ${weeklyHours}h / week`;
}

export function adaptPlan(
  input: LifeUpdateInput,
  choices: UserChoices
): PlanResult {
  const weeklyHours = clampHours(input.weeklyHours);
  const pinnedSet = new Set(choices.pinnedIds);
  const skippedSet = new Set(choices.skippedIds);
  const { track: activeTrack, topics } = resolveActiveTrack(input);

  const isBaseline =
    Boolean(input.isReset) &&
    choices.customSteps.length === 0 &&
    choices.pinnedIds.length === 0 &&
    choices.skippedIds.length === 0 &&
    !input.note.trim();

  // Build candidate pool: pinned custom steps + pinned baseline + track additions + baseline + extra catalog
  const additions = isBaseline ? [] : getTrackAdditions(activeTrack, weeklyHours);
  const catalogById = new Map<string, LearningStep>();

  for (const step of [...BASELINE_STEPS, ...Object.values(STEP_CATALOG), ...choices.customSteps]) {
    catalogById.set(step.id, step);
  }

  const baselineIds = new Set(BASELINE_STEPS.map((s) => s.id));
  const additionIds = new Set(additions.map((s) => s.id));

  // 1. Pinned steps always stay (never silently drop user choices).
  const updatedSteps: PlannedStep[] = [];
  const usedIds = new Set<string>();
  let remainingBudget = weeklyHours;

  for (const id of choices.pinnedIds) {
    const step = catalogById.get(id);
    if (!step || skippedSet.has(id)) continue;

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

  // Track which unpinned steps we consider after pinned steps.
  const pushIfFits = (step: LearningStep, status: PlannedStep['status'], reason: string): boolean => {
    if (usedIds.has(step.id) || skippedSet.has(step.id)) return false;
    if (step.hours > remainingBudget) return false;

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

  // 2. For robotics focus, keep core React foundation first, then prioritize new robotics steps.
  if (activeTrack === 'robotics' && !isBaseline) {
    pushIfFits(
      BASELINE_STEPS[0],
      'retained',
      'Core frontend foundation kept alongside your new robotics interest.'
    );
    for (const addStep of additions) {
      pushIfFits(
        addStep,
        'added',
        `Added to match your ${topics[0] ?? 'new'} interest within ${weeklyHours}h/week.`
      );
    }
    for (const baseStep of BASELINE_STEPS.slice(1)) {
      pushIfFits(
        baseStep,
        'retained',
        'Fits inside your remaining weekly study budget.'
      );
    }
  } else {
    // 3. Standard & design/testing flows: keep unskipped baseline steps that fit first.
    for (const baseStep of BASELINE_STEPS) {
      pushIfFits(
        baseStep,
        'retained',
        isBaseline
          ? 'Part of your original frontend learning route.'
          : 'Still aligns with your frontend goal and fits this week.'
      );
    }

    // 4. Add track-specific recommendations that fit remaining budget.
    for (const addStep of additions) {
      pushIfFits(
        addStep,
        'added',
        topics.length > 0
          ? `Added for your ${topics[0]} focus using your available hours.`
          : `Added to make good use of your ${weeklyHours}h/week schedule.`
      );
    }
  }

  // 5. Helpful fallback when budget is tight and only a small step fits.
  const hasNonCustomRecommended = updatedSteps.some((s) => !s.isCustom);
  if (
    !hasNonCustomRecommended &&
    remainingBudget >= STEP_CATALOG.miniComponent.hours &&
    !skippedSet.has(STEP_CATALOG.miniComponent.id)
  ) {
    pushIfFits(
      STEP_CATALOG.miniComponent,
      'added',
      `A bite-sized ${STEP_CATALOG.miniComponent.hours}h step that fits your tighter week.`
    );
  } else if (
    remainingBudget >= STEP_CATALOG.miniComponent.hours &&
    updatedSteps.length <= 2 &&
    weeklyHours <= 7 &&
    !isBaseline &&
    !skippedSet.has(STEP_CATALOG.miniComponent.id)
  ) {
    pushIfFits(
      STEP_CATALOG.miniComponent,
      'added',
      'Keeps momentum going in the remaining 2h without overloading you.'
    );
  }

  // 6. Compute Column A (Original Plan) statuses + 1-line reasons.
  const originalSteps: PlannedStep[] = BASELINE_STEPS.map((step) => {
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

    const deferredReason =
      activeTrack === 'robotics' && !isBaseline
        ? 'Paused to make room for your robotics shift this week.'
        : 'Does not fit your current weekly time budget.';

    return {
      ...step,
      status: 'deferred',
      pinned: false,
      reason: deferredReason,
    };
  });

  // 7. Mark any custom-added baseline-untracked skipped steps for restore links.
  const skippedSteps: LearningStep[] = [];
  for (const id of choices.skippedIds) {
    const step = catalogById.get(id);
    if (step) skippedSteps.push(step);
  }

  const scheduledHours = updatedSteps.reduce((sum, step) => sum + step.hours, 0);
  const pinnedHours = updatedSteps
    .filter((step) => step.pinned)
    .reduce((sum, step) => sum + step.hours, 0);
  const overBudgetHours = Math.max(0, pinnedHours - weeklyHours);

  const counts = {
    added: updatedSteps.filter((s) => s.status === 'added' || s.status === 'custom').length,
    deferred: originalSteps.filter((s) => s.status === 'deferred').length,
    skipped: skippedSteps.length,
    retained: updatedSteps.filter(
      (s) => s.status === 'retained' && baselineIds.has(s.id)
    ).length,
  };

  // Ensure added steps from additions/catalog carry accurate status if unpinned.
  for (const step of updatedSteps) {
    if (!step.pinned && !baselineIds.has(step.id) && additionIds.has(step.id)) {
      step.status = 'added';
    }
  }

  let subline: string;
  if (isBaseline) {
    subline = 'The original plan is restored. Try a life update to compare routes.';
  } else if (overBudgetHours > 0) {
    subline = `Pinned steps keep ${pinnedHours}h on your route, ${overBudgetHours}h over budget.`;
  } else {
    const parts = [`${counts.added} added`, `${counts.deferred} deferred`];
    if (counts.skipped > 0) parts.push(`${counts.skipped} skipped`);
    parts.push(`${scheduledHours} of ${weeklyHours}h scheduled`);
    subline = parts.join(' · ');
  }

  return {
    headline: buildHeadline(input, activeTrack, weeklyHours, isBaseline),
    subline,
    weeklyHours,
    scheduledHours,
    overBudgetHours,
    activeTrack,
    detectedTopics: topics,
    isBaseline,
    originalSteps,
    updatedSteps,
    skippedSteps,
    counts,
  };
}
