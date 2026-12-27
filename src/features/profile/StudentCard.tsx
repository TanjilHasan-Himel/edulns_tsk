import { ClockIcon } from '../../components/Icons';
import { formatHours } from '../../engine/scheduleSubtree';
import type { StudentProfile } from '../../types/plan';

interface StudentCardProps {
  profile: StudentProfile;
}

export function StudentCard({ profile }: StudentCardProps) {
  return (
    <section
      aria-label="Student profile"
      className="animate-arrive rounded-2xl border border-line bg-paper p-5 shadow-[0_1px_2px_rgba(34,41,32,0.03)] transition-shadow duration-200 hover:shadow-[0_6px_18px_rgba(34,41,32,0.05)]"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3.5 min-w-0">
          <div
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-line-strong bg-sage-badge font-display text-sm font-bold text-sage-ink"
            aria-hidden="true"
          >
            {profile.initials}
          </div>
          <div className="min-w-0">
            <h2 className="font-display text-[17px] font-bold tracking-[-0.02em] text-ink">
              {profile.name}
            </h2>
            <p className="text-[13px] leading-snug text-muted">{profile.role}</p>
          </div>
        </div>

        <span
          className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-line bg-field px-2.5 py-1 text-[11px] font-medium text-ink font-mono-label"
          title="Original daily study pace"
        >
          <ClockIcon className="h-3.5 w-3.5 text-muted" />
          <span>{formatHours(profile.originalDailyHours)}/d</span>
          <span className="sr-only">
            per day ({profile.originalHours} hours per week) originally
          </span>
        </span>
      </div>

      <div className="mt-4">
        <p className="text-[11px] font-medium uppercase tracking-[0.08em] text-muted font-mono-label">
          Current skills
        </p>
        <div className="mt-2 flex flex-wrap gap-1.5">
          {profile.skills.map((skill) => (
            <span
              key={skill}
              className="rounded-md border border-line bg-field px-2.5 py-1 text-[12px] font-medium text-ink"
            >
              {skill}
            </span>
          ))}
        </div>
      </div>

      <dl className="mt-4 divide-y divide-line border-t border-line text-[13px]">
        <div className="flex items-center justify-between gap-3 py-2.5">
          <dt className="text-muted">Focus</dt>
          <dd className="font-medium text-ink text-right">{profile.interest}</dd>
        </div>
        <div className="flex items-center justify-between gap-3 pt-2.5">
          <dt className="text-muted">Career goal</dt>
          <dd className="font-medium text-ink text-right">{profile.goal}</dd>
        </div>
      </dl>
    </section>
  );
}
