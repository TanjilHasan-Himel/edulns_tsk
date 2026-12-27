import {
  ChevronDownIcon,
  CloseIcon,
  ExternalLinkIcon,
  LayersIcon,
  PinIcon,
} from '../../components/Icons';
import { formatHours } from '../../engine/scheduleSubtree';
import type { PlannedStep, StepStatus, SubtreeSchedule } from '../../types/plan';
import { SubtreeDrawer } from './SubtreeDrawer';

interface StepCardProps {
  step: PlannedStep;
  index: number;
  variant: 'baseline' | 'updated';
  schedule?: SubtreeSchedule;
  isExpanded?: boolean;
  disabled?: boolean;
  onToggleExpand?: (id: string) => void;
  onTogglePin?: (id: string) => void;
  onSkip?: (id: string) => void;
}

const STATUS_META: Record<StepStatus, { label: string; className: string }> = {
  retained: {
    label: 'Retained',
    className: 'bg-field text-ink border-line',
  },
  added: {
    label: 'Added',
    className: 'bg-sage-badge text-sage-ink border-line-strong',
  },
  custom: {
    label: 'Your step',
    className: 'bg-lime/65 text-ink border-line-strong',
  },
  deferred: {
    label: 'Deferred',
    className: 'bg-amber-bg text-amber-ink border-amber-border',
  },
  skipped: {
    label: 'Skipped',
    className: 'bg-amber-bg text-amber-ink border-amber-border',
  },
};

export function StepCard({
  step,
  index,
  variant,
  schedule,
  isExpanded = false,
  disabled = false,
  onToggleExpand,
  onTogglePin,
  onSkip,
}: StepCardProps) {
  const statusInfo = STATUS_META[step.status];
  const isMuted =
    variant === 'baseline' &&
    (step.status === 'deferred' || step.status === 'skipped');
  const isHighlighted =
    variant === 'updated' &&
    (step.status === 'added' || step.status === 'custom' || step.pinned);

  const canExpand = Boolean(schedule && onToggleExpand);
  const topicCount = step.subTopics?.length ?? 0;

  return (
    <article
      className={`animate-arrive rounded-xl border p-4 transition-all duration-200 ${
        isHighlighted
          ? 'border-line-strong bg-sage-bg shadow-[0_1px_4px_rgba(57,75,28,0.06)]'
          : isMuted
            ? 'border-dashed border-line bg-paper/70 opacity-85'
            : 'border-line bg-paper'
      } ${
        variant === 'updated'
          ? 'hover:border-line-strong hover:shadow-[0_4px_14px_rgba(34,41,32,0.06)]'
          : ''
      }`}
      style={{ animationDelay: `${index * 55}ms` }}
    >
      <div className="flex items-start justify-between gap-2.5">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="inline-flex h-6 min-w-6 items-center justify-center rounded-md bg-field px-1.5 text-[11px] font-medium text-muted font-mono-label tabular-nums">
            {String(index + 1).padStart(2, '0')}
          </span>
          <span
            className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] font-medium font-mono-label ${statusInfo.className}`}
          >
            {statusInfo.label}
          </span>
          {schedule && variant === 'updated' && (
            <span className="inline-flex items-center rounded-full bg-paper px-2 py-0.5 text-[11px] font-medium text-muted border border-line/90 font-mono-label tabular-nums">
              {schedule.totalDays} {schedule.totalDays === 1 ? 'day' : 'days'}
            </span>
          )}
        </div>

        {step.pinned && (
          <span
            className="inline-flex items-center gap-1 rounded-full bg-ink px-2 py-0.5 text-[11px] font-medium text-lime font-mono-label shrink-0"
            aria-label="Pinned step"
          >
            <PinIcon className="h-3 w-3" filled />
            Pinned
          </span>
        )}
      </div>

      <div className="mt-2.5">
        {step.url && !step.isCustom ? (
          <a
            href={step.url}
            target="_blank"
            rel="noopener noreferrer"
            className={`group inline-flex items-center gap-1.5 font-display text-[15px] font-bold leading-snug tracking-[-0.015em] transition hover:underline ${
              isMuted ? 'text-muted' : 'text-ink'
            }`}
          >
            <span>{step.title}</span>
            <ExternalLinkIcon className="h-3.5 w-3.5 shrink-0 text-muted transition group-hover:text-ink" />
          </a>
        ) : (
          <h4
            className={`font-display text-[15px] font-bold leading-snug tracking-[-0.015em] ${
              isMuted ? 'text-muted' : 'text-ink'
            }`}
          >
            {step.title}
          </h4>
        )}

        <p className="mt-1 text-[12px] text-muted font-mono-label">
          {step.category} · {formatHours(step.hours)} total
          {topicCount > 0 && (
            <>
              {' · '}
              <span className="whitespace-nowrap">{topicCount} sub-topics</span>
            </>
          )}
        </p>
      </div>

      {(variant === 'updated' || isMuted) && (
        <p
          className={`mt-2.5 border-t pt-2.5 text-[13px] leading-snug ${
            isMuted
              ? 'border-line/70 text-amber-ink'
              : 'border-line/80 text-muted'
          }`}
        >
          {step.reason}
        </p>
      )}

      {variant === 'updated' && (onTogglePin || onSkip || canExpand) && (
        <div className="mt-3 flex flex-wrap items-center gap-1.5 sm:gap-2">
          {onTogglePin && (
            <button
              type="button"
              disabled={disabled}
              aria-pressed={step.pinned}
              onClick={() => onTogglePin(step.id)}
              className={`inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-[12px] font-semibold transition active:scale-95 disabled:opacity-50 ${
                step.pinned
                  ? 'border-ink bg-lime text-ink hover:bg-lime-hover'
                  : 'border-line bg-paper text-ink hover:border-line-strong hover:bg-field'
              }`}
            >
              <PinIcon className="h-3.5 w-3.5" filled={step.pinned} />
              {step.pinned ? 'Pinned' : 'Pin'}
            </button>
          )}

          {onSkip && (
            <button
              type="button"
              disabled={disabled}
              onClick={() => onSkip(step.id)}
              className="inline-flex min-h-[34px] items-center gap-1 rounded-lg border border-transparent px-2 py-1.5 text-[12px] font-medium text-muted transition hover:border-line hover:bg-field hover:text-ink active:scale-95 disabled:opacity-50 sm:px-2.5"
            >
              <CloseIcon className="h-3.5 w-3.5" />
              Skip
            </button>
          )}

          {canExpand && schedule && (
            <button
              type="button"
              disabled={disabled}
              aria-expanded={isExpanded}
              onClick={() => onToggleExpand?.(step.id)}
              className={`inline-flex min-h-[34px] items-center gap-1 rounded-lg border px-2.5 py-1.5 text-[12px] font-semibold transition active:scale-95 disabled:opacity-50 sm:ml-auto ${
                isExpanded
                  ? 'border-ink bg-ink text-lime'
                  : 'border-line bg-field/80 text-ink hover:border-line-strong hover:bg-paper'
              }`}
            >
              <LayersIcon className="h-3.5 w-3.5" />
              <span className="whitespace-nowrap">
                {isExpanded ? 'Hide days' : `${schedule.totalDays}d plan`}
              </span>
              <ChevronDownIcon
                className={`h-3.5 w-3.5 transition-transform duration-200 ${
                  isExpanded ? 'rotate-180' : ''
                }`}
              />
            </button>
          )}
        </div>
      )}

      {variant === 'updated' && schedule && (
        <SubtreeDrawer
          schedule={schedule}
          isOpen={isExpanded}
          accent={isHighlighted ? 'sage' : 'default'}
        />
      )}
    </article>
  );
}
