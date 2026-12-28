export type DomainTrackId =
  | 'frontend'
  | 'python-backend'
  | 'hsc-chemistry'
  | 'video-editing';

export type StepCategory =
  | 'Foundation'
  | 'Project'
  | 'Practice'
  | 'New skill'
  | 'Hands-on'
  | 'Mini project'
  | 'Chapter';

export type StepStatus =
  | 'retained'
  | 'added'
  | 'deferred'
  | 'skipped'
  | 'custom';

export type BranchKind =
  | 'core'
  | 'robotics'
  | 'design'
  | 'practice'
  | 'backend'
  | 'chemistry'
  | 'video'
  | 'custom';

export type ViewMode = 'compare' | 'timeline';

export interface SubTopic {
  id: string;
  title: string;
  hours: number;
  outcome: string;
}

export interface ScheduledTopicChunk {
  id: string;
  title: string;
  hours: number;
  outcome?: string;
  partLabel?: string;
}

export interface ScheduledDay {
  day: number;
  hours: number;
  topics: ScheduledTopicChunk[];
}

export interface SubtreeSchedule {
  stepId: string;
  totalHours: number;
  dailyHours: number;
  totalDays: number;
  days: ScheduledDay[];
}

export interface StudentProfile {
  initials: string;
  name: string;
  role: string;
  skills: string[];
  interest: string;
  goal: string;
  originalDailyHours: number;
  originalHours: number;
}

export interface StepResource {
  id: string;
  label: string;
  url: string;
}

export interface LearningStep {
  id: string;
  title: string;
  category: StepCategory;
  hours: number;
  branch: BranchKind;
  subTopics?: SubTopic[];
  url?: string;
  resources?: StepResource[];
  isCustom?: boolean;
  isTemplate?: boolean;
}

export interface MilestoneSpec {
  id: string;
  title: string;
  category: StepCategory;
  hours: number;
  description: string;
  requiresStepIds: string[];
  minHours?: number;
  url?: string;
}

export interface MilestoneState extends MilestoneSpec {
  unlocked: boolean;
  achieved: boolean;
  reason: string;
  completedHours: number;
  doneHours: number;
  requiredHours: number;
}

export interface ScenarioPreset {
  id: string;
  label: string;
  description: string;
  dailyHours: number;
  branchHint: BranchKind;
}

export interface TrackConfig {
  id: DomainTrackId;
  shortLabel: string;
  label: string;
  accentLabel: string;
  profile: StudentProfile;
  baselineSteps: LearningStep[];
  branchCatalog: Partial<Record<Exclude<BranchKind, 'core' | 'custom'>, LearningStep[]>>;
  fallbackStep: LearningStep;
  scenarios: ScenarioPreset[];
  defaultExampleScenarioId: string | null;
  milestone: MilestoneSpec;
  notePlaceholder: string;
  noteHint: string;
}

export interface LifeUpdateInput {
  scenarioId: string | null;
  dailyHours: number;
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
  trackId: DomainTrackId;
  headline: string;
  subline: string;
  dailyHours: number;
  weeklyHours: number;
  scheduledHours: number;
  estimatedDays: number;
  overBudgetHours: number;
  activeBranch: BranchKind;
  detectedTopics: string[];
  isBaseline: boolean;
  originalSteps: PlannedStep[];
  updatedSteps: PlannedStep[];
  skippedSteps: LearningStep[];
  deferredCustomSteps: PlannedStep[];
  scheduleByStepId: Record<string, SubtreeSchedule>;
  milestone: MilestoneState;
  counts: PlanCounts;
  doneSteps: number;
  totalSteps: number;
}

export interface UserChoices {
  pinnedIds: string[];
  skippedIds: string[];
  customSteps: LearningStep[];
  completedStepIds: string[];
  completedTopicIds: string[];
  resourcesByStepId: Record<string, StepResource[]>;
  customName?: string;
  customGoal?: string;
}
