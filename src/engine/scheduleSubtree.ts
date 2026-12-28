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

function roundHalf(value: number): number {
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
  const readyIds = new Set([
    ...activeSteps.map((s) => s.id),
    ...completedStepIds,
  ]);
  const titleById = new Map(allKnownSteps.map((s) => [s.id, s.title]));

  const missingIds = spec.requiresStepIds.filter((id) => !readyIds.has(id));
  const matchedHours = allKnownSteps
    .filter((s) => spec.requiresStepIds.includes(s.id) && readyIds.has(s.id))
    .reduce((sum, s) => sum + s.hours, 0);

  const requiredHours =
    spec.minHours ??
    allKnownSteps
      .filter((s) => spec.requiresStepIds.includes(s.id))
      .reduce((sum, s) => sum + s.hours, 0);

  const meetsHours = matchedHours >= requiredHours;
  const unlocked = missingIds.length === 0 && meetsHours;

  const missingNames = missingIds
    .map((id) => titleById.get(id) ?? id)
    .join(' & ');

  const reason = unlocked
    ? `Unlocked — ${formatHours(matchedHours)} prerequisite route is active or done.`
    : missingNames
      ? `Complete or keep ${missingNames} (${formatHours(matchedHours)}/${formatHours(requiredHours)}) to unlock.`
      : `Needs ${formatHours(requiredHours)} active or completed hours (${formatHours(matchedHours)} counted).`;

  return {
    ...spec,
    unlocked,
    reason,
    completedHours: matchedHours,
    requiredHours,
  };
}
