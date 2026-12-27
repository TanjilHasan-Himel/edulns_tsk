import { useEffect, useRef, useState } from 'react';
import { CloseIcon, PlusIcon, RouteIcon } from '../../components/Icons';
import type { LearningStep, StepCategory } from '../../types/plan';

interface AddStepModalProps {
  isOpen: boolean;
  weeklyHours: number;
  currentPinnedHours: number;
  onClose: () => void;
  onAdd: (step: LearningStep) => void;
}

const CUSTOM_CATEGORIES: Extract<StepCategory, 'Practice' | 'Project' | 'New skill'>[] = [
  'Practice',
  'Project',
  'New skill',
];

export function AddStepModal({
  isOpen,
  weeklyHours,
  currentPinnedHours,
  onClose,
  onAdd,
}: AddStepModalProps) {
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<'Practice' | 'Project' | 'New skill'>('Practice');
  const [hours, setHours] = useState(2);
  const [error, setError] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    setError('');
    const timer = window.setTimeout(() => inputRef.current?.focus(), 40);

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const projectedPinned = currentPinnedHours + (Number.isFinite(hours) ? hours : 0);
  const overBy = Math.max(0, projectedPinned - weeklyHours);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = title.trim();
    if (!cleaned) {
      setError('Please give your step a short name.');
      inputRef.current?.focus();
      return;
    }

    const safeHours = Math.max(1, Math.min(20, Math.round(hours || 1)));
    onAdd({
      id: `custom-${Date.now()}`,
      title: cleaned,
      category,
      hours: safeHours,
      track: 'custom',
      roadmapLabel: cleaned.length > 16 ? `${cleaned.slice(0, 15)}…` : cleaned,
      dependsOn: 'skills',
      isCustom: true,
    });

    setTitle('');
    setCategory('Practice');
    setHours(2);
    setError('');
    onClose();
  };

  return (
    <div
      className="animate-backdrop-fade fixed inset-0 z-50 flex items-center justify-center bg-dark/55 p-4 backdrop-blur-[2px]"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="add-step-title"
        className="animate-modal-pop w-full max-w-[440px] rounded-2xl border border-line bg-paper p-6 shadow-2xl"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-lime text-ink">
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
                Pinned automatically so it stays across updates.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-transparent text-muted transition hover:border-line hover:bg-field hover:text-ink"
          >
            <CloseIcon className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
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
              placeholder="e.g. Build a Figma component"
              className="mt-1.5 w-full rounded-xl border border-line bg-field/50 px-3.5 py-2.5 text-[14px] text-ink placeholder:text-muted/70 transition focus:border-ink focus:bg-paper focus:outline-none"
            />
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
                  className="w-full appearance-none rounded-xl border border-line bg-field/50 py-2.5 pl-3 pr-9 text-[14px] text-ink transition focus:border-ink focus:bg-paper focus:outline-none"
                >
                  {CUSTOM_CATEGORIES.map((item) => (
                    <option key={item} value={item}>
                      {item}
                    </option>
                  ))}
                </select>
                <svg
                  className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="m6 9 6 6 6-6" />
                </svg>
              </div>
            </div>

            <div>
              <label
                htmlFor="custom-step-hours"
                className="block text-[12px] font-medium uppercase tracking-[0.06em] text-muted font-mono-label"
              >
                Hours / week
              </label>
              <input
                id="custom-step-hours"
                type="number"
                min={1}
                max={20}
                required
                value={hours}
                onChange={(e) => setHours(Number(e.target.value))}
                className="mt-1.5 w-full rounded-xl border border-line bg-field/50 px-3 py-2.5 text-[14px] text-ink font-mono-label tabular-nums transition focus:border-ink focus:bg-paper focus:outline-none"
              />
            </div>
          </div>

          <div
            className={`rounded-xl border px-3.5 py-2.5 text-[13px] leading-snug transition-colors ${
              overBy > 0
                ? 'border-amber-border bg-amber-bg text-amber-ink'
                : 'border-line bg-field text-muted'
            }`}
          >
            {overBy > 0 ? (
              <>
                This will reserve <strong>{projectedPinned}h</strong> of pinned steps —{' '}
                <strong>{overBy}h over</strong> your current {weeklyHours}h weekly budget.
              </>
            ) : (
              <>
                This will reserve time in your current <strong>{weeklyHours}h</strong> weekly
                budget. Other recommendations may shift.
              </>
            )}
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-1">
            <button
              type="button"
              onClick={onClose}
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
      </div>
    </div>
  );
}
