import type {
  LearningStep,
  MilestoneSpec,
  MilestoneState,
  ScheduledDay,
  SubtreeSchedule,
} from '../types/plan';

export const STUDY_DAYS_PER_WEEK = 6;
export const MIN_DAILY_HOURS = 0.5;
export const MAX_DAILY_HOURS = 6;

export function roundHalf(value: number): number {
  return Math.round(value * 2) / 2;
}

export function clampDailyHours(hours: number): number {
  if (!Number.isFinite(hours)) return 2;
  return Math.max(MIN_DAILY_HOURS, Math.min(MAX_DAILY_HOURS, roundHalf(hours)));
}

export function dailyToWeeklyHours(dailyHours: number): number {
  return roundHalf(clampDailyHours(dailyHours) * STUDY_DAYS_PER_WEEK);
}

export function formatHours(hours: number): string {
  return Number.isInteger(hours) ? `${hours}h` : `${hours.toFixed(1)}h`;
}

/**
 * Splits a learning step's sub-topics sequentially into Day 1..N chunks
 * capped by the student's daily study pace.
 */
export function scheduleSubtree(
  step: LearningStep,
  dailyHours: number
): SubtreeSchedule {
  const safeDaily = clampDailyHours(dailyHours);
  const topics =
    step.subTopics && step.subTopics.length > 0
      ? step.subTopics
      : [{ id: `${step.id}-focus`, title: step.title, hours: step.hours, outcome: 'Complete this focused step.' }];

  const days: ScheduledDay[] = [];
  let currentDay = 1;
  let dayRemaining = safeDaily;
  let currentBucket: ScheduledDay = { day: currentDay, hours: 0, topics: [] };

  for (const topic of topics) {
    let topicRemaining = Math.max(0.5, topic.hours);
    let part = 1;
    const willSplit = topicRemaining > safeDaily;

    while (topicRemaining > 0.001) {
      if (dayRemaining <= 0.001) {
        days.push(currentBucket);
        currentDay += 1;
        dayRemaining = safeDaily;
        currentBucket = { day: currentDay, hours: 0, topics: [] };
      }

      const take = roundHalf(Math.min(topicRemaining, dayRemaining));
      const chunkHours = take > 0 ? take : Math.min(topicRemaining, dayRemaining);
      const isPartial = willSplit || chunkHours < topic.hours - 0.001;

      currentBucket.topics.push({
        id: `${topic.id}-d${currentDay}-p${part}`,
        title: topic.title,
        hours: chunkHours,
        outcome: topic.outcome,
        partLabel: isPartial ? `Part ${part}` : undefined,
      });

      currentBucket.hours = roundHalf(currentBucket.hours + chunkHours);
      topicRemaining = roundHalf(topicRemaining - chunkHours);
      dayRemaining = roundHalf(dayRemaining - chunkHours);
      part += 1;
    }
  }

  if (currentBucket.topics.length > 0) {
    days.push(currentBucket);
  }

  const totalHours = roundHalf(
    topics.reduce((sum, topic) => sum + Math.max(0.5, topic.hours), 0)
  );

  return {
    stepId: step.id,
    totalHours,
    dailyHours: safeDaily,
    totalDays: days.length,
    days,
  };
}

export function evaluateMilestone(
  spec: MilestoneSpec,
  activeSteps: LearningStep[],
  allKnownSteps: LearningStep[],
  completedStepIds: string[] = []
): MilestoneState {
  const doneSet = new Set(completedStepIds);
  const readyIds = new Set([...activeSteps.map((s) => s.id), ...completedStepIds]);
  const titleById = new Map(allKnownSteps.map((s) => [s.id, s.title]));

  const seenReqIds = new Set<string>();
  const reqSteps: LearningStep[] = [];
  for (const step of allKnownSteps) {
    if (spec.requiresStepIds.includes(step.id) && !seenReqIds.has(step.id)) {
      seenReqIds.add(step.id);
      reqSteps.push(step);
    }
  }
  const missingIds = spec.requiresStepIds.filter((id) => !readyIds.has(id));
  const matchedHours = reqSteps
    .filter((s) => readyIds.has(s.id))
    .reduce((sum, s) => sum + s.hours, 0);
  const doneHours = reqSteps
    .filter((s) => doneSet.has(s.id))
    .reduce((sum, s) => sum + s.hours, 0);

  const requiredHours =
    spec.minHours ?? reqSteps.reduce((sum, s) => sum + s.hours, 0);

  const unlocked = missingIds.length === 0 && matchedHours >= requiredHours;
  const achieved =
    spec.requiresStepIds.every((id) => doneSet.has(id)) &&
    doneHours >= requiredHours;

  const missingNames = missingIds
    .map((id) => titleById.get(id) ?? id)
    .join(' & ');

  const reason = achieved
    ? `Completed ${formatHours(doneHours)} of prerequisites — ready to begin.`
    : unlocked
      ? `All prerequisite steps are on your route (${formatHours(doneHours)}/${formatHours(requiredHours)} finished).`
      : missingNames
        ? `Keep or finish ${missingNames} (${formatHours(matchedHours)}/${formatHours(requiredHours)}) to prepare this gate.`
        : `Needs ${formatHours(requiredHours)} prerequisite hours (${formatHours(matchedHours)} counted).`;

  return {
    ...spec,
    unlocked,
    achieved,
    reason,
    completedHours: matchedHours,
    doneHours,
    requiredHours,
  };
}
