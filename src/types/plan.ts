export type ScenarioId = 'robotics' | 'more-time' | 'less-time';

export type StepCategory =
  | 'Foundation'
  | 'Project'
  | 'Practice'
  | 'New skill'
  | 'Hands-on'
  | 'Mini project';

export type StepStatus =
  | 'retained'
  | 'added'
  | 'deferred'
  | 'skipped'
  | 'custom';

export type TrackId = 'frontend' | 'robotics' | 'design' | 'practice' | 'custom';

export type ViewMode = 'compare' | 'roadmap';

export interface StudentProfile {
  initials: string;
  name: string;
  role: string;
  skills: string[];
  interest: string;
  goal: string;
  originalHours: number;
}

export interface LearningStep {
  id: string;
  title: string;
  category: StepCategory;
  hours: number;
  track: TrackId;
  url?: string;
  roadmapLabel?: string;
  dependsOn?: string;
  isCustom?: boolean;
}

export interface ScenarioPreset {
  id: ScenarioId;
  label: string;
  description: string;
  hours: number;
  trackHint?: TrackId;
}

export interface LifeUpdateInput {
  scenarioId: ScenarioId | null;
  weeklyHours: number;
  note: string;
  isExample?: boolean;
  isReset?: boolean;
}

export interface PlannedStep extends LearningStep {
  status: StepStatus;
  reason: string;
  pinned: boolean;
}

export interface PlanCounts {
  added: number;
  deferred: number;
  skipped: number;
  retained: number;
}

export interface PlanResult {
  headline: string;
  subline: string;
  weeklyHours: number;
  scheduledHours: number;
  overBudgetHours: number;
  activeTrack: TrackId;
  detectedTopics: string[];
  isBaseline: boolean;
  originalSteps: PlannedStep[];
  updatedSteps: PlannedStep[];
  skippedSteps: LearningStep[];
  counts: PlanCounts;
}

export interface UserChoices {
  pinnedIds: string[];
  skippedIds: string[];
  customSteps: LearningStep[];
}
