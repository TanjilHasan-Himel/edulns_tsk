import { useCallback, useEffect, useRef, useState } from 'react';
import {
  CheckIcon,
  ChevronDownIcon,
  CloseIcon,
  ExternalLinkIcon,
  PlusIcon,
  RouteIcon,
} from '../../components/Icons';
import {
  createStepResource,
  enrichCustomStep,
  matchSafeGuide,
  parseStepHours,
} from '../../engine/enrichCustomStep';
import { formatHours } from '../../engine/scheduleSubtree';
import type { LearningStep, StepCategory, StepResource } from '../../types/plan';

interface AddStepModalProps {
  isOpen: boolean;
  weeklyHours: number;
  currentPinnedHours: number;
  catalogSteps: LearningStep[];
  activeStepIds: string[];
  pinnedIds: string[];
  skippedIds: string[];
  onClose: () => void;
  onAdd: (step: LearningStep) => void;
  onToggleCatalogStep: (id: string) => void;
}

const CUSTOM_CATEGORIES: Extract<StepCategory, 'Practice' | 'Project' | 'New skill'>[] = [
  'Practice',
  'Project',
  'New skill',
];

const FOCUSABLE_SELECTOR =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

export function AddStepModal({
  isOpen,
  weeklyHours,
  currentPinnedHours,
  catalogSteps,
  activeStepIds,
  pinnedIds,
  skippedIds,
  onClose,
  onAdd,
  onToggleCatalogStep,
}: AddStepModalProps) {
  const [tab, setTab] = useState<'custom' | 'list'>('custom');
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<'Practice' | 'Project' | 'New skill'>('Practice');
  const [hoursInput, setHoursInput] = useState('4');
  const [subTopicsText, setSubTopicsText] = useState('');
  const [resourceLabel, setResourceLabel] = useState('');
  const [resourceUrl, setResourceUrl] = useState('');
  const [error, setError] = useState('');

  const dialogRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);

  const resetDraft = useCallback(() => {
    setTab('custom');
    setTitle('');
    setCategory('Practice');
    setHoursInput('4');
    setSubTopicsText('');
    setResourceLabel('');
    setResourceUrl('');
    setError('');
  }, []);

  const handleClose = useCallback(() => {
    resetDraft();
    onClose();
  }, [onClose, resetDraft]);

  useEffect(() => {
    if (!isOpen) return;
    previousFocusRef.current =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;

    const timer = window.setTimeout(() => {
      if (tab === 'custom' && inputRef.current) {
        inputRef.current.focus();
      } else {
        closeButtonRef.current?.focus();
      }
    }, 40);

    return () => {
      window.clearTimeout(timer);
      const prev = previousFocusRef.current;
      if (prev && prev.isConnected) {
        window.setTimeout(() => prev.focus(), 0);
      }
    };
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        handleClose();
        return;
      }

      if (event.key === 'Tab' && dialogRef.current) {
        const focusables = Array.from(
          dialogRef.current.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)
        ).filter((el) => el.offsetParent !== null || el === document.activeElement);

        if (focusables.length === 0) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];

        if (event.shiftKey) {
          if (
            document.activeElement === first ||
            !dialogRef.current.contains(document.activeElement)
          ) {
            event.preventDefault();
            last.focus();
          }
        } else if (
          document.activeElement === last ||
          !dialogRef.current.contains(document.activeElement)
        ) {
          event.preventDefault();
          first.focus();
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, handleClose]);

  if (!isOpen) return null;

  const parsedHours = parseStepHours(hoursInput);
  const enrichedPreview = enrichCustomStep(
    'preview',
    title.trim() || 'Custom step',
    parsedHours,
    subTopicsText
  );
  const effectiveHours = enrichedPreview.effectiveHours;
  const matchedGuide = matchSafeGuide(title);
  const projectedPinned = currentPinnedHours + effectiveHours;
  const overBy = Math.max(0, projectedPinned - weeklyHours);
  const activeSet = new Set(activeStepIds);
  const pinnedSet = new Set(pinnedIds);
  const skippedSet = new Set(skippedIds);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = title.trim();
    if (!cleaned) {
      setError('Please give your step a short name.');
      inputRef.current?.focus();
      return;
    }

    let resources: StepResource[] | undefined;
    let firstResourceUrl: string | undefined;
    if (resourceUrl.trim()) {
      const { resource, error: resError } = createStepResource(
        resourceUrl,
        resourceLabel
      );
      if (!resource) {
        setError(resError ?? 'Resource link must start with https:// or http://');
        return;
      }
      resources = [resource];
      firstResourceUrl = resource.url;
    }

    const stepId = `custom-${Date.now()}`;
    const enriched = enrichCustomStep(stepId, cleaned, parsedHours, subTopicsText);

    onAdd({
      id: stepId,
      title: cleaned,
      category,
      hours: enriched.effectiveHours,
      branch: 'custom',
      isCustom: true,
      url: firstResourceUrl ?? enriched.url,
      resources,
      subTopics: enriched.subTopics,
      isTemplate: enriched.isTemplate,
    });

    handleClose();
  };

  return (
    <div
      className="animate-backdrop-fade fixed inset-0 z-50 flex items-center justify-center bg-dark/55 p-4 backdrop-blur-[3px]"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) handleClose();
      }}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="add-step-title"
        className="glass-modal animate-modal-pop w-full max-w-[460px] max-h-[90vh] overflow-y-auto rounded-2xl p-6"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-lime text-ink">
              <RouteIcon className="h-5 w-5" />
            </span>
            <div>
              <h3
                id="add-step-title"
                className="font-display text-[19px] font-bold tracking-[-0.025em] text-ink"
              >
                Make it your route.
              </h3>
              <p className="text-[12px] text-muted">
                Add any custom skill or pick steps from this track.
              </p>
            </div>
          </div>

          <button
            ref={closeButtonRef}
            type="button"
            onClick={handleClose}
            aria-label="Close dialog"
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-transparent text-muted transition hover:border-line hover:bg-field hover:text-ink"
          >
            <CloseIcon className="h-4 w-4" />
          </button>
        </div>

        {/* Mode toggle: Custom | From list */}
        <div
          role="tablist"
          aria-label="Add step method"
          className="mt-4 grid grid-cols-2 rounded-xl border border-line bg-field p-1"
        >
          <button
            type="button"
            id="modal-tab-custom"
            role="tab"
            aria-selected={tab === 'custom'}
            aria-controls="modal-panel-custom"
            onClick={() => setTab('custom')}
            className={`rounded-lg py-1.5 text-[13px] font-semibold transition ${
              tab === 'custom'
                ? 'bg-paper text-ink shadow-[0_1px_3px_rgba(34,41,32,0.1)]'
                : 'text-muted hover:text-ink'
            }`}
          >
            Custom skill
          </button>
          <button
            type="button"
            id="modal-tab-list"
            role="tab"
            aria-selected={tab === 'list'}
            aria-controls="modal-panel-list"
            onClick={() => setTab('list')}
            className={`rounded-lg py-1.5 text-[13px] font-semibold transition ${
              tab === 'list'
                ? 'bg-paper text-ink shadow-[0_1px_3px_rgba(34,41,32,0.1)]'
                : 'text-muted hover:text-ink'
            }`}
          >
            From list ({catalogSteps.length})
          </button>
        </div>

        {tab === 'custom' ? (
          <form
            id="modal-panel-custom"
            role="tabpanel"
            aria-labelledby="modal-tab-custom"
            onSubmit={handleSubmit}
            className="mt-4 space-y-4"
          >
            <div>
              <label
                htmlFor="custom-step-name"
                className="block text-[12px] font-medium uppercase tracking-[0.06em] text-muted font-mono-label"
              >
                Step name
              </label>
              <input
                ref={inputRef}
                id="custom-step-name"
                type="text"
                maxLength={60}
                value={title}
                onChange={(e) => {
                  setTitle(e.target.value);
                  if (error) setError('');
                }}
                placeholder="e.g. Learn Java OOP, Docker, or Physics"
                className="mt-1.5 w-full rounded-xl border border-line bg-paper/80 px-3.5 py-2.5 text-[14px] text-ink placeholder:text-muted transition focus:border-ink focus:bg-paper focus:outline-none"
              />
              {matchedGuide && (
                <p className="mt-1.5 inline-flex items-center gap-1 text-[11px] font-medium text-sage-ink font-mono-label">
                  <ExternalLinkIcon className="h-3 w-3" />
                  Auto-matched guide: {matchedGuide.label}
                </p>
              )}
              {error && (
                <p role="alert" className="mt-1.5 text-[12px] font-medium text-amber-ink">
                  {error}
                </p>
              )}
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="custom-step-type"
                  className="block text-[12px] font-medium uppercase tracking-[0.06em] text-muted font-mono-label"
                >
                  Type
                </label>
                <div className="relative mt-1.5">
                  <select
                    id="custom-step-type"
                    value={category}
                    onChange={(e) =>
                      setCategory(e.target.value as 'Practice' | 'Project' | 'New skill')
                    }
                    className="w-full appearance-none rounded-xl border border-line bg-paper/80 py-2.5 pl-3 pr-9 text-[14px] text-ink transition focus:border-ink focus:bg-paper focus:outline-none"
                  >
                    {CUSTOM_CATEGORIES.map((item) => (
                      <option key={item} value={item}>
                        {item}
                      </option>
                    ))}
                  </select>
                  <ChevronDownIcon className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
                </div>
              </div>

              <div>
                <label
                  htmlFor="custom-step-hours"
                  className="block text-[12px] font-medium uppercase tracking-[0.06em] text-muted font-mono-label"
                >
                  Total hours
                </label>
                <input
                  id="custom-step-hours"
                  type="number"
                  min={1}
                  max={20}
                  required
                  value={hoursInput}
                  onChange={(e) => setHoursInput(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-line bg-paper/80 px-3 py-2.5 text-[14px] text-ink font-mono-label tabular-nums transition focus:border-ink focus:bg-paper focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="custom-subtopics"
                className="block text-[12px] font-medium uppercase tracking-[0.06em] text-muted font-mono-label"
              >
                Sub-topics (optional)
              </label>
              <input
                id="custom-subtopics"
                type="text"
                maxLength={240}
                value={subTopicsText}
                onChange={(e) => setSubTopicsText(e.target.value)}
                placeholder="e.g. Syntax, OOP, Mini app"
                className="mt-1.5 w-full rounded-xl border border-line bg-paper/80 px-3.5 py-2 text-[13px] text-ink placeholder:text-muted transition focus:border-ink focus:bg-paper focus:outline-none"
              />
              <p className="mt-1 text-[11px] text-muted">
                Comma-separated (max 6). Leave blank for a 3-part custom template (no live AI yet).
              </p>
            </div>

            <div>
              <span className="block text-[12px] font-medium uppercase tracking-[0.06em] text-muted font-mono-label">
                Resource link (optional)
              </span>
              <div className="mt-1.5 grid grid-cols-1 gap-2 sm:grid-cols-2">
                <div>
                  <label htmlFor="custom-resource-label" className="sr-only">
                    Resource label
                  </label>
                  <input
                    id="custom-resource-label"
                    type="text"
                    maxLength={40}
                    value={resourceLabel}
                    onChange={(e) => setResourceLabel(e.target.value)}
                    placeholder="Label (e.g. Official docs)"
                    className="w-full rounded-xl border border-line bg-paper/80 px-3 py-2 text-[13px] text-ink placeholder:text-muted transition focus:border-ink focus:bg-paper focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="custom-resource-url" className="sr-only">
                    Resource URL
                  </label>
                  <input
                    id="custom-resource-url"
                    type="url"
                    value={resourceUrl}
                    onChange={(e) => {
                      setResourceUrl(e.target.value);
                      if (error) setError('');
                    }}
                    placeholder="https://..."
                    className="w-full rounded-xl border border-line bg-paper/80 px-3 py-2 text-[13px] text-ink placeholder:text-muted transition focus:border-ink focus:bg-paper focus:outline-none"
                  />
                </div>
              </div>
            </div>

            <div
              className={`rounded-xl border px-3.5 py-2.5 text-[13px] leading-snug transition-colors ${
                overBy > 0
                  ? 'border-amber-border bg-amber-bg text-amber-ink'
                  : 'border-line bg-field/85 text-muted'
              }`}
            >
              {overBy > 0 ? (
                <>
                  This will reserve <strong>{formatHours(projectedPinned)}</strong> of pinned steps —{' '}
                  <strong>{formatHours(overBy)} over</strong> your current {formatHours(weeklyHours)} weekly budget.
                </>
              ) : (
                <>
                  Reserves <strong>{formatHours(effectiveHours)}</strong> in your current{' '}
                  <strong>{formatHours(weeklyHours)}</strong> weekly budget.
                </>
              )}
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-1">
              <button
                type="button"
                onClick={handleClose}
                className="rounded-xl border border-line bg-paper px-4 py-2.5 text-[13px] font-semibold text-ink transition hover:bg-field"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 rounded-xl bg-lime px-4 py-2.5 font-display text-[13px] font-bold text-ink transition hover:bg-lime-hover active:scale-[0.98]"
              >
                <PlusIcon className="h-4 w-4" />
                Add to plan
              </button>
            </div>
          </form>
        ) : (
          <div
            id="modal-panel-list"
            role="tabpanel"
            aria-labelledby="modal-tab-list"
            className="mt-4 space-y-2"
          >
            <p className="text-[12px] text-muted">
              Check steps to pin onto your route. Uncheck to remove or skip.
            </p>
            <ul className="space-y-2 max-h-[300px] overflow-y-auto pr-0.5">
              {catalogSteps.map((step) => {
                const isPinned = pinnedSet.has(step.id);
                const isActive = activeSet.has(step.id);
                const isSkipped = skippedSet.has(step.id);
                const checked = isActive && !isSkipped;

                return (
                  <li key={step.id}>
                    <button
                      type="button"
                      aria-pressed={checked}
                      onClick={() => onToggleCatalogStep(step.id)}
                      className={`flex w-full items-center gap-3 rounded-xl border px-3.5 py-2.5 text-left transition ${
                        checked
                          ? 'border-line-strong bg-sage-bg'
                          : 'border-line bg-paper hover:bg-field/70'
                      }`}
                    >
                      <span
                        aria-hidden="true"
                        className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition ${
                          checked
                            ? 'border-ink bg-ink text-lime'
                            : 'border-line-strong bg-paper'
                        }`}
                      >
                        {checked && <CheckIcon className="h-3.5 w-3.5" />}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block text-[13px] font-semibold leading-tight text-ink">
                          {step.title}
                        </span>
                        <span className="mt-0.5 block text-[11px] text-muted font-mono-label">
                          {step.category} · {formatHours(step.hours)}
                          {isPinned ? ' · Pinned' : isSkipped ? ' · Skipped' : checked ? ' · On route' : ''}
                        </span>
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>

            <div className="flex justify-end pt-2">
              <button
                type="button"
                onClick={handleClose}
                className="rounded-xl bg-lime px-4 py-2 font-display text-[13px] font-bold text-ink transition hover:bg-lime-hover"
              >
                Done
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
