import {
  CodeIcon,
  FilmIcon,
  FlaskIcon,
  GlobeIcon,
} from '../../components/Icons';
import { TRACKS } from '../../data/tracks';
import type { DomainTrackId } from '../../types/plan';

interface TrackSwitcherProps {
  activeTrackId: DomainTrackId;
  disabled?: boolean;
  onSelectTrack: (trackId: DomainTrackId) => void;
}

function DomainIcon({
  id,
  active,
}: {
  id: DomainTrackId;
  active: boolean;
}) {
  if (id === 'python-backend') {
    return <CodeIcon className="h-4 w-4 shrink-0" filled={active} />;
  }
  if (id === 'hsc-chemistry') {
    return <FlaskIcon className="h-4 w-4 shrink-0" filled={active} />;
  }
  if (id === 'video-editing') {
    return <FilmIcon className="h-4 w-4 shrink-0" filled={active} />;
  }
  return <GlobeIcon className="h-4 w-4 shrink-0" filled={active} />;
}

export function TrackSwitcher({
  activeTrackId,
  disabled = false,
  onSelectTrack,
}: TrackSwitcherProps) {
  return (
    <div
      role="group"
      aria-label="Choose a student learning track"
      className="grid grid-cols-2 gap-2"
    >
      {TRACKS.map((track) => {
        const active = track.id === activeTrackId;
        return (
          <button
            key={track.id}
            type="button"
            disabled={disabled}
            aria-pressed={active}
            onClick={() => onSelectTrack(track.id)}
            className={`group flex min-w-0 items-center gap-2 rounded-xl border px-3 py-2.5 text-left transition-all duration-150 active:scale-[0.98] disabled:opacity-55 ${
              active
                ? 'border-ink bg-ink text-lime shadow-[0_6px_18px_rgba(34,41,32,0.16)]'
                : 'border-line bg-paper text-ink hover:border-line-strong hover:bg-sage-bg/70'
            }`}
          >
            <span
              className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg transition-colors ${
                active ? 'bg-lime/15 text-lime' : 'bg-field text-muted group-hover:text-ink'
              }`}
            >
              <DomainIcon id={track.id} active={active} />
            </span>
            <span className="min-w-0">
              <span className="block text-[13px] font-semibold leading-tight">
                {track.shortLabel}
              </span>
              <span
                className={`block text-[10px] font-mono-label truncate ${
                  active ? 'text-[#cfd6c9]' : 'text-muted'
                }`}
              >
                {track.accentLabel}
              </span>
            </span>
          </button>
        );
      })}
    </div>
  );
}
