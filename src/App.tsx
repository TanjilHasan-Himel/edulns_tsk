import { useEffect, useMemo, useRef, useState } from 'react';
import { RouteIcon } from './components/Icons';
import { SectionLabel } from './components/SectionLabel';
import {
  INITIAL_EXAMPLE_SCENARIO,
  SCENARIO_PRESETS,
  STUDENT_PROFILE,
} from './data/mockPlan';
import { adaptPlan } from './engine/adaptPlan';
import { RouteHero } from './features/hero/RouteHero';
import { LifeUpdateForm } from './features/life-update/LifeUpdateForm';
import { AddStepModal } from './features/plan-comparison/AddStepModal';
import { PlanPanel } from './features/plan-comparison/PlanPanel';
import { StudentCard } from './features/profile/StudentCard';
import type {
  LearningStep,
  LifeUpdateInput,
  ScenarioId,
  UserChoices,
  ViewMode,
} from './types/plan';

const INITIAL_PRESET = SCENARIO_PRESETS.find((p) => p.id === INITIAL_EXAMPLE_SCENARIO)!;

const INITIAL_UPDATE: LifeUpdateInput = {
  scenarioId: INITIAL_PRESET.id,
  weeklyHours: INITIAL_PRESET.hours,
  note: '',
  isExample: true,
};

const EMPTY_CHOICES: UserChoices = {
  pinnedIds: [],
  skippedIds: [],
  customSteps: [],
};

export default function App() {
  // Draft inputs (controlled by Life Update form)
  const [draftScenarioId, setDraftScenarioId] = useState<ScenarioId | null>(
    INITIAL_PRESET.id
  );
  const [draftHours, setDraftHours] = useState<number>(INITIAL_PRESET.hours);
  const [draftNote, setDraftNote] = useState<string>('');
  const [noteOpen, setNoteOpen] = useState<boolean>(false);

  // Committed state driving the plan & hero
  const [appliedUpdate, setAppliedUpdate] = useState<LifeUpdateInput>(INITIAL_UPDATE);
  const [choices, setChoices] = useState<UserChoices>(EMPTY_CHOICES);

  // UI state
  const [viewMode, setViewMode] = useState<ViewMode>('compare');
  const [isUpdating, setIsUpdating] = useState(false);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [routeVersion, setRouteVersion] = useState(1);
  const [announcement, setAnnouncement] = useState('');

  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    };
  }, []);

  const plan = useMemo(
    () => adaptPlan(appliedUpdate, choices),
    [appliedUpdate, choices]
  );

  const currentPinnedHours = useMemo(
    () =>
      plan.updatedSteps
        .filter((step) => step.pinned)
        .reduce((sum, step) => sum + step.hours, 0),
    [plan.updatedSteps]
  );

  const handleSelectScenario = (id: ScenarioId, defaultHours: number) => {
    setDraftScenarioId(id);
    setDraftHours(defaultHours);
  };

  const handleApplyUpdate = () => {
    if (isUpdating) return;

    const nextUpdate: LifeUpdateInput = {
      scenarioId: draftScenarioId,
      weeklyHours: draftHours,
      note: draftNote,
      isExample: false,
      isReset: false,
    };

    setIsUpdating(true);
    setAnnouncement('Adjusting your learning plan.');

    if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => {
      setAppliedUpdate(nextUpdate);
      setRouteVersion((v) => v + 1);
      setIsUpdating(false);

      const preview = adaptPlan(nextUpdate, choices);
      setAnnouncement(
        `Plan updated for ${preview.weeklyHours} hours per week. ${preview.updatedSteps.length} steps recommended.`
      );
    }, 450);
  };

  const handleTogglePin = (id: string) => {
    setChoices((prev) => {
      const exists = prev.pinnedIds.includes(id);
      const pinnedIds = exists
        ? prev.pinnedIds.filter((item) => item !== id)
        : [id, ...prev.pinnedIds];
      setAnnouncement(exists ? 'Step unpinned.' : 'Step pinned to stay on your route.');
      return { ...prev, pinnedIds };
    });
  };

  const handleSkip = (id: string) => {
    const target = plan.updatedSteps.find((s) => s.id === id);
    setChoices((prev) => ({
      ...prev,
      pinnedIds: prev.pinnedIds.filter((item) => item !== id),
      skippedIds: prev.skippedIds.includes(id)
        ? prev.skippedIds
        : [...prev.skippedIds, id],
    }));
    if (target) {
      setAnnouncement(`${target.title} skipped. You can restore it below the plan.`);
    }
  };

  const handleRestore = (id: string) => {
    setChoices((prev) => ({
      ...prev,
      skippedIds: prev.skippedIds.filter((item) => item !== id),
    }));
    setAnnouncement('Step restored to your learning plan.');
  };

  const handleAddCustomStep = (step: LearningStep) => {
    setChoices((prev) => ({
      ...prev,
      customSteps: [...prev.customSteps, step],
      pinnedIds: [step.id, ...prev.pinnedIds],
      skippedIds: prev.skippedIds.filter((id) => id !== step.id),
    }));
    setAppliedUpdate((prev) => ({ ...prev, isExample: false, isReset: false }));
    setRouteVersion((v) => v + 1);
    setAnnouncement(`${step.title} added and pinned to your route.`);
  };

  const handleReset = () => {
    if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    setIsUpdating(false);
    setDraftScenarioId(null);
    setDraftHours(STUDENT_PROFILE.originalHours);
    setDraftNote('');
    setNoteOpen(false);
    setChoices(EMPTY_CHOICES);
    setAppliedUpdate({
      scenarioId: null,
      weeklyHours: STUDENT_PROFILE.originalHours,
      note: '',
      isExample: false,
      isReset: true,
    });
    setRouteVersion((v) => v + 1);
    setAnnouncement('Original 12-hour learning plan restored.');
  };

  return (
    <div id="top" className="min-h-screen bg-canvas text-ink flex flex-col">
      <a
        href="#workspace"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-ink focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-lime"
      >
        Skip to planner
      </a>

      {/* Header */}
      <header className="sticky top-0 z-30 border-b border-line bg-paper/95 backdrop-blur-sm">
        <div className="mx-auto flex min-h-[64px] max-w-[1328px] items-center justify-between gap-4 px-5 sm:px-8">
          <a
            href="#top"
            className="inline-flex items-center gap-2.5 font-display text-[19px] font-extrabold tracking-[-0.03em] text-ink"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-lime text-ink">
              <RouteIcon className="h-[18px] w-[18px]" />
            </span>
            <span>EduLens</span>
          </a>

          <span className="inline-flex items-center gap-2 rounded-full border border-line bg-field px-3 py-1 text-[11px] font-medium uppercase tracking-[0.12em] text-ink font-mono-label">
            <span className="h-2 w-2 rounded-full bg-[#4b7d14]" aria-hidden="true" />
            Planner Demo
          </span>
        </div>
      </header>

      {/* Hero Banner */}
      <RouteHero plan={plan} routeVersion={routeVersion} />

      {/* Main Workspace */}
      <main
        id="workspace"
        className="mx-auto w-full max-w-[1328px] flex-1 px-5 py-8 sm:px-8 lg:py-10"
      >
        <div className="grid grid-cols-1 items-start gap-7 lg:grid-cols-[minmax(300px,0.82fr)_minmax(0,2fr)]">
          <aside className="space-y-4">
            <SectionLabel index="01" label="Student setup" />
            <StudentCard profile={STUDENT_PROFILE} />
            <LifeUpdateForm
              scenarioId={draftScenarioId}
              weeklyHours={draftHours}
              note={draftNote}
              noteOpen={noteOpen}
              isUpdating={isUpdating}
              onSelectScenario={handleSelectScenario}
              onChangeHours={setDraftHours}
              onChangeNote={setDraftNote}
              onToggleNote={() => setNoteOpen((open) => !open)}
              onSubmit={handleApplyUpdate}
            />
          </aside>

          <div>
            <SectionLabel index="02" label="Route comparison" />
            <PlanPanel
              plan={plan}
              profile={STUDENT_PROFILE}
              viewMode={viewMode}
              isUpdating={isUpdating}
              isExample={Boolean(appliedUpdate.isExample)}
              onChangeView={setViewMode}
              onTogglePin={handleTogglePin}
              onSkip={handleSkip}
              onRestore={handleRestore}
              onOpenAddModal={() => setIsAddModalOpen(true)}
              onReset={handleReset}
            />
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t border-line bg-paper">
        <div className="mx-auto flex max-w-[1328px] flex-col items-start justify-between gap-2 px-5 py-5 text-[12px] text-muted sm:flex-row sm:items-center sm:px-8 font-mono-label">
          <span>EduLens / Adaptive learning planner</span>
          <span>Mock data · changes last until you refresh</span>
        </div>
      </footer>

      {/* Custom Step Modal */}
      <AddStepModal
        isOpen={isAddModalOpen}
        weeklyHours={plan.weeklyHours}
        currentPinnedHours={currentPinnedHours}
        onClose={() => setIsAddModalOpen(false)}
        onAdd={handleAddCustomStep}
      />

      {/* Screen-reader live region */}
      <div className="sr-only" aria-live="polite" aria-atomic="true">
        {announcement}
      </div>
    </div>
  );
}
