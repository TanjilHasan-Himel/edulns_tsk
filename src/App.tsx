import { useEffect, useMemo, useRef, useState } from 'react';
import { RouteIcon } from './components/Icons';
import { SectionLabel } from './components/SectionLabel';
import { TRACK_BY_ID } from './data/tracks';
import { adaptPlan } from './engine/adaptPlan';
import { formatHours } from './engine/scheduleSubtree';
import { RouteHero } from './features/hero/RouteHero';
import { LifeUpdateForm } from './features/life-update/LifeUpdateForm';
import { AddStepModal } from './features/plan-comparison/AddStepModal';
import { PlanPanel } from './features/plan-comparison/PlanPanel';
import { StudentCard } from './features/profile/StudentCard';
import { TrackSwitcher } from './features/profile/TrackSwitcher';
import type {
  DomainTrackId,
  LearningStep,
  LifeUpdateInput,
  StepResource,
  UserChoices,
  ViewMode,
} from './types/plan';

function createEmptyChoices(): UserChoices {
  return {
    pinnedIds: [],
    skippedIds: [],
    customSteps: [],
    completedStepIds: [],
    completedTopicIds: [],
    resourcesByStepId: {},
  };
}

const INITIAL_CHOICES_BY_TRACK: Record<DomainTrackId, UserChoices> = {
  frontend: createEmptyChoices(),
  'python-backend': createEmptyChoices(),
  'hsc-chemistry': createEmptyChoices(),
  'video-editing': createEmptyChoices(),
};

function getInitialUpdate(trackId: DomainTrackId): LifeUpdateInput {
  const track = TRACK_BY_ID[trackId];
  const examplePreset = track.scenarios.find(
    (s) => s.id === track.defaultExampleScenarioId
  );

  if (examplePreset) {
    return {
      scenarioId: examplePreset.id,
      dailyHours: examplePreset.dailyHours,
      note: '',
      isExample: true,
      isReset: false,
    };
  }

  return {
    scenarioId: null,
    dailyHours: track.profile.originalDailyHours,
    note: '',
    isExample: false,
    isReset: true,
  };
}

export default function App() {
  const [activeTrackId, setActiveTrackId] = useState<DomainTrackId>('frontend');
  const activeTrack = TRACK_BY_ID[activeTrackId];

  const [draftScenarioId, setDraftScenarioId] = useState<string | null>(
    () => getInitialUpdate('frontend').scenarioId
  );
  const [draftDailyHours, setDraftDailyHours] = useState<number>(
    () => getInitialUpdate('frontend').dailyHours
  );
  const [draftNote, setDraftNote] = useState<string>('');
  const [noteOpen, setNoteOpen] = useState<boolean>(false);

  const [appliedByTrack, setAppliedByTrack] = useState<
    Record<DomainTrackId, LifeUpdateInput>
  >({
    frontend: getInitialUpdate('frontend'),
    'python-backend': getInitialUpdate('python-backend'),
    'hsc-chemistry': getInitialUpdate('hsc-chemistry'),
    'video-editing': getInitialUpdate('video-editing'),
  });

  const [choicesByTrack, setChoicesByTrack] = useState<
    Record<DomainTrackId, UserChoices>
  >(INITIAL_CHOICES_BY_TRACK);

  const [viewMode, setViewMode] = useState<ViewMode>('compare');
  const [expandedIds, setExpandedIds] = useState<string[]>([]);
  const [isUpdating, setIsUpdating] = useState(false);
  const [noChangeMessage, setNoChangeMessage] = useState('');
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [routeVersion, setRouteVersion] = useState(1);
  const [announcement, setAnnouncement] = useState('');

  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    };
  }, []);

  const appliedUpdate = appliedByTrack[activeTrackId];
  const activeChoices = choicesByTrack[activeTrackId];
  const hasPendingChanges =
    draftScenarioId !== appliedUpdate.scenarioId ||
    draftDailyHours !== appliedUpdate.dailyHours ||
    draftNote.trim() !== appliedUpdate.note.trim();
  const effectiveProfile = useMemo(
    () => ({
      ...activeTrack.profile,
      name: activeChoices.customName || activeTrack.profile.name,
      goal: activeChoices.customGoal || activeTrack.profile.goal,
    }),
    [activeTrack.profile, activeChoices.customName, activeChoices.customGoal]
  );

  const plan = useMemo(
    () => adaptPlan(activeTrack, appliedUpdate, activeChoices),
    [activeTrack, appliedUpdate, activeChoices]
  );

  const currentPinnedHours = useMemo(
    () =>
      plan.updatedSteps
        .filter((step) => step.pinned)
        .reduce((sum, step) => sum + step.hours, 0),
    [plan.updatedSteps]
  );

  const catalogSteps = useMemo(() => {
    const branchItems = Object.values(activeTrack.branchCatalog).flatMap(
      (items) => items ?? []
    );
    return [...activeTrack.baselineSteps, ...branchItems, activeTrack.fallbackStep];
  }, [activeTrack]);

  const updateCurrentChoices = (
    updater: (prev: UserChoices) => UserChoices
  ) => {
    setChoicesByTrack((prev) => ({
      ...prev,
      [activeTrackId]: updater(prev[activeTrackId]),
    }));
  };

  const handleSelectTrack = (trackId: DomainTrackId) => {
    if (trackId === activeTrackId || isUpdating) return;
    const savedApplied = appliedByTrack[trackId];
    setActiveTrackId(trackId);
    setDraftScenarioId(savedApplied.scenarioId);
    setDraftDailyHours(savedApplied.dailyHours);
    setDraftNote(savedApplied.note);
    setNoteOpen(Boolean(savedApplied.note.trim()));
    setNoChangeMessage('');
    setExpandedIds([]);
    setRouteVersion((v) => v + 1);
    setAnnouncement(`Switched to ${TRACK_BY_ID[trackId].label} track.`);
  };

  const handleSelectScenario = (id: string, defaultDailyHours: number) => {
    setDraftScenarioId(id);
    setDraftDailyHours(defaultDailyHours);
    setNoChangeMessage('');
  };

  const handleApplyUpdate = () => {
    if (isUpdating) return;
    if (!hasPendingChanges) {
      setNoChangeMessage(
        'Already up to date — pick a scenario, adjust daily pace, or add a note.'
      );
      setAnnouncement('No changes to apply.');
      return;
    }

    setNoChangeMessage('');

    const nextUpdate: LifeUpdateInput = {
      scenarioId: draftScenarioId,
      dailyHours: draftDailyHours,
      note: draftNote,
      isExample: false,
      isReset: false,
    };

    const trackSnapshot = activeTrack;
    const choicesSnapshot = activeChoices;
    const trackIdSnapshot = activeTrackId;

    setIsUpdating(true);
    setAnnouncement('Re-routing your timeline.');

    if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => {
      setAppliedByTrack((prev) => ({ ...prev, [trackIdSnapshot]: nextUpdate }));
      setRouteVersion((v) => v + 1);
      setIsUpdating(false);

      const preview = adaptPlan(trackSnapshot, nextUpdate, choicesSnapshot);
      setAnnouncement(
        `Plan updated to ${formatHours(preview.dailyHours)} per day. ${preview.updatedSteps.length} ${preview.updatedSteps.length === 1 ? 'step' : 'steps'} across ${preview.estimatedDays} ${preview.estimatedDays === 1 ? 'study day' : 'study days'}.`
      );
    }, 420);
  };

  const handleTogglePin = (id: string) => {
    updateCurrentChoices((prev) => {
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
    updateCurrentChoices((prev) => ({
      ...prev,
      pinnedIds: prev.pinnedIds.filter((item) => item !== id),
      skippedIds: prev.skippedIds.includes(id)
        ? prev.skippedIds
        : [...prev.skippedIds, id],
    }));
    setExpandedIds((prev) => prev.filter((item) => item !== id));
    if (target) {
      setAnnouncement(`${target.title} pruned. You can restore it below the plan.`);
    }
  };

  const handleRestore = (id: string) => {
    updateCurrentChoices((prev) => ({
      ...prev,
      skippedIds: prev.skippedIds.filter((item) => item !== id),
    }));
    setAnnouncement('Step restored to your active timeline.');
  };

  const handleToggleExpand = (id: string) => {
    setExpandedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleToggleDoneStep = (id: string) => {
    updateCurrentChoices((prev) => {
      const exists = prev.completedStepIds.includes(id);
      const completedStepIds = exists
        ? prev.completedStepIds.filter((item) => item !== id)
        : [...prev.completedStepIds, id];
      setAnnouncement(exists ? 'Step marked incomplete.' : 'Step marked done.');
      return { ...prev, completedStepIds };
    });
  };

  const handleToggleDoneTopic = (topicId: string) => {
    updateCurrentChoices((prev) => {
      const exists = prev.completedTopicIds.includes(topicId);
      const completedTopicIds = exists
        ? prev.completedTopicIds.filter((item) => item !== topicId)
        : [...prev.completedTopicIds, topicId];
      return { ...prev, completedTopicIds };
    });
  };

  const handleToggleCatalogStep = (id: string) => {
    const isCurrentlyActive = plan.updatedSteps.some((s) => s.id === id);
    updateCurrentChoices((prev) => {
      if (isCurrentlyActive) {
        return {
          ...prev,
          pinnedIds: prev.pinnedIds.filter((item) => item !== id),
          skippedIds: prev.skippedIds.includes(id)
            ? prev.skippedIds
            : [...prev.skippedIds, id],
        };
      }
      return {
        ...prev,
        pinnedIds: prev.pinnedIds.includes(id) ? prev.pinnedIds : [id, ...prev.pinnedIds],
        skippedIds: prev.skippedIds.filter((item) => item !== id),
      };
    });
    setAppliedByTrack((prev) => ({
      ...prev,
      [activeTrackId]: {
        ...prev[activeTrackId],
        isExample: false,
        isReset: false,
      },
    }));
  };

  const handleUpdateProfile = (name: string, goal: string) => {
    updateCurrentChoices((prev) => ({
      ...prev,
      customName: name || undefined,
      customGoal: goal || undefined,
    }));
    setAnnouncement('Profile name and final destination updated.');
  };

  const handleAddResource = (stepId: string, resource: StepResource) => {
    updateCurrentChoices((prev) => ({
      ...prev,
      resourcesByStepId: {
        ...prev.resourcesByStepId,
        [stepId]: [...(prev.resourcesByStepId[stepId] ?? []), resource],
      },
    }));
    setAnnouncement(`Added resource ${resource.label}.`);
  };

  const handleRemoveResource = (stepId: string, resourceId: string) => {
    updateCurrentChoices((prev) => ({
      ...prev,
      resourcesByStepId: {
        ...prev.resourcesByStepId,
        [stepId]: (prev.resourcesByStepId[stepId] ?? []).filter(
          (r) => r.id !== resourceId
        ),
      },
    }));
  };

  const handleAddCustomStep = (step: LearningStep) => {
    updateCurrentChoices((prev) => ({
      ...prev,
      customSteps: [...prev.customSteps, step],
      pinnedIds: [step.id, ...prev.pinnedIds],
      skippedIds: prev.skippedIds.filter((id) => id !== step.id),
      resourcesByStepId: step.resources?.length
        ? { ...prev.resourcesByStepId, [step.id]: step.resources }
        : prev.resourcesByStepId,
    }));
    setAppliedByTrack((prev) => ({
      ...prev,
      [activeTrackId]: {
        ...prev[activeTrackId],
        isExample: false,
        isReset: false,
      },
    }));
    setRouteVersion((v) => v + 1);
    setAnnouncement(`${step.title} added and pinned to your route.`);
  };

  const handleReset = () => {
    if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    setIsUpdating(false);
    setDraftScenarioId(null);
    setDraftDailyHours(activeTrack.profile.originalDailyHours);
    setDraftNote('');
    setNoteOpen(false);
    setExpandedIds([]);
    updateCurrentChoices(() => createEmptyChoices());
    setAppliedByTrack((prev) => ({
      ...prev,
      [activeTrackId]: {
        scenarioId: null,
        dailyHours: activeTrack.profile.originalDailyHours,
        note: '',
        isExample: false,
        isReset: true,
      },
    }));
    setRouteVersion((v) => v + 1);
    setAnnouncement(`Original ${activeTrack.label} plan restored.`);
  };

  return (
    <div id="top" className="min-h-screen bg-canvas text-ink flex flex-col">
      <a
        href="#workspace"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-ink focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-lime"
      >
        Skip to planner
      </a>

      {/* Liquid Glass Sticky Header */}
      <header className="glass-bar sticky top-0 z-30 border-b">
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

          <span className="glass-pill inline-flex items-center gap-2 rounded-full px-3 py-1 text-[11px] font-medium uppercase tracking-[0.12em] text-ink font-mono-label">
            <span className="h-2 w-2 rounded-full bg-[#4b7d14]" aria-hidden="true" />
            Planner Demo
          </span>
        </div>
      </header>

      {/* Hero Banner */}
      <RouteHero
        track={activeTrack}
        plan={plan}
        routeVersion={routeVersion}
      />

      {/* Main Workspace — Proportional 4 : 8 Ratio Grid */}
      <main
        id="workspace"
        className="mx-auto w-full max-w-[1328px] flex-1 px-5 py-8 sm:px-8 lg:py-10"
      >
        <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12 xl:gap-8">
          <aside className="min-w-0 space-y-4 lg:col-span-4">
            <SectionLabel index="01" label="Student setup" />
            <TrackSwitcher
              activeTrackId={activeTrackId}
              disabled={isUpdating}
              onSelectTrack={handleSelectTrack}
            />
            <StudentCard
              key={activeTrackId}
              profile={effectiveProfile}
              onUpdateProfile={handleUpdateProfile}
            />
            <LifeUpdateForm
              track={activeTrack}
              scenarioId={draftScenarioId}
              dailyHours={draftDailyHours}
              note={draftNote}
              noteOpen={noteOpen}
              hasPendingChanges={hasPendingChanges}
              noChangeMessage={noChangeMessage}
              isUpdating={isUpdating}
              onSelectScenario={handleSelectScenario}
              onChangeDailyHours={(hours) => {
                setDraftDailyHours(hours);
                setNoChangeMessage('');
              }}
              onChangeNote={(value) => {
                setDraftNote(value);
                setNoChangeMessage('');
              }}
              onToggleNote={() => setNoteOpen((open) => !open)}
              onSubmit={handleApplyUpdate}
            />
          </aside>

          <div className="min-w-0 lg:col-span-8">
            <SectionLabel index="02" label="Route & timeline" />
            <PlanPanel
              plan={plan}
              profile={effectiveProfile}
              viewMode={viewMode}
              expandedIds={expandedIds}
              completedStepIds={activeChoices.completedStepIds}
              completedTopicIds={activeChoices.completedTopicIds}
              resourcesByStepId={activeChoices.resourcesByStepId}
              isUpdating={isUpdating}
              onChangeView={setViewMode}
              onToggleExpand={handleToggleExpand}
              onToggleDoneStep={handleToggleDoneStep}
              onToggleDoneTopic={handleToggleDoneTopic}
              onAddResource={handleAddResource}
              onRemoveResource={handleRemoveResource}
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
        key={activeTrackId}
        isOpen={isAddModalOpen}
        weeklyHours={plan.weeklyHours}
        currentPinnedHours={currentPinnedHours}
        catalogSteps={catalogSteps}
        activeStepIds={plan.updatedSteps.map((s) => s.id)}
        pinnedIds={activeChoices.pinnedIds}
        skippedIds={activeChoices.skippedIds}
        onClose={() => setIsAddModalOpen(false)}
        onAdd={handleAddCustomStep}
        onToggleCatalogStep={handleToggleCatalogStep}
      />

      {/* Screen-reader live region */}
      <div className="sr-only" aria-live="polite" aria-atomic="true">
        {announcement}
      </div>
    </div>
  );
}
