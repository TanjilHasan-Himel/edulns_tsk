import { useState } from 'react';
import { CheckIcon, ClockIcon, CloseIcon } from '../../components/Icons';
import { formatHours } from '../../engine/scheduleSubtree';
import type { StudentProfile } from '../../types/plan';

interface StudentCardProps {
  profile: StudentProfile;
  onUpdateProfile: (name: string, goal: string) => void;
}

function getInitials(name: string, fallback: string): string {
  const parts = name
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return fallback;
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function StudentCard({ profile, onUpdateProfile }: StudentCardProps) {
  const [editing, setEditing] = useState(false);
  const [nameDraft, setNameDraft] = useState(profile.name);
  const [goalDraft, setGoalDraft] = useState(profile.goal);

  const openEditor = () => {
    setNameDraft(profile.name);
    setGoalDraft(profile.goal);
    setEditing(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateProfile(nameDraft.trim(), goalDraft.trim());
    setEditing(false);
  };

  const initials = getInitials(profile.name, profile.initials);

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
            {initials}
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

      {editing ? (
        <form onSubmit={handleSave} className="animate-pop-in mt-4 space-y-2.5 rounded-xl border border-line-strong bg-sage-bg p-3">
          <div>
            <label
              htmlFor="edit-student-name"
              className="block text-[10px] font-medium uppercase tracking-[0.1em] text-muted font-mono-label"
            >
              Your name
            </label>
            <input
              id="edit-student-name"
              type="text"
              maxLength={40}
              value={nameDraft}
              onChange={(e) => setNameDraft(e.target.value)}
              placeholder="Enter your name"
              className="mt-1 w-full rounded-lg border border-line bg-paper px-2.5 py-1.5 text-[13px] text-ink focus:border-ink focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="edit-final-goal"
              className="block text-[10px] font-medium uppercase tracking-[0.1em] text-muted font-mono-label"
            >
              Final destination
            </label>
            <input
              id="edit-final-goal"
              type="text"
              maxLength={60}
              value={goalDraft}
              onChange={(e) => setGoalDraft(e.target.value)}
              placeholder="e.g. Fullstack Engineer at a startup"
              className="mt-1 w-full rounded-lg border border-line bg-paper px-2.5 py-1.5 text-[13px] text-ink focus:border-ink focus:outline-none"
            />
          </div>

          <div className="flex items-center justify-end gap-1.5 pt-1">
            <button
              type="button"
              onClick={() => setEditing(false)}
              className="spring-btn inline-flex items-center gap-1 rounded-lg border border-line bg-paper px-2.5 py-1 text-[11px] font-medium text-muted hover:text-ink"
            >
              <CloseIcon className="h-3 w-3" />
              Cancel
            </button>
            <button
              type="submit"
              className="spring-btn inline-flex items-center gap-1 rounded-lg bg-lime px-2.5 py-1 font-display text-[11px] font-bold text-ink hover:bg-lime-hover"
            >
              <CheckIcon className="h-3 w-3" />
              Save
            </button>
          </div>
        </form>
      ) : (
        <>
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
            <div className="flex items-center justify-between gap-3 py-2.5">
              <dt className="text-muted">Final destination</dt>
              <dd className="font-semibold text-ink text-right">{profile.goal}</dd>
            </div>
          </dl>

          <button
            type="button"
            onClick={openEditor}
            className="spring-btn mt-1 w-full rounded-lg border border-line bg-field/70 px-3 py-1.5 text-[12px] font-semibold text-ink hover:border-line-strong hover:bg-sage-bg"
          >
            Edit name &amp; destination
          </button>
        </>
      )}
    </section>
  );
}
