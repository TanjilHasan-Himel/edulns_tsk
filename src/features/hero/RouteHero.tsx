import { formatHours } from '../../engine/scheduleSubtree';
import type { PlanResult, TrackConfig } from '../../types/plan';

interface RouteHeroProps {
  track: TrackConfig;
  plan: PlanResult;
  routeVersion: number;
}

function getHeroBadge(track: TrackConfig, plan: PlanResult): string {
  const label = plan.detectedTopics[0] ?? track.shortLabel;
  return `${label.toUpperCase()} · ${formatHours(plan.dailyHours)}/DAY`;
}

export function RouteHero({ track, plan, routeVersion }: RouteHeroProps) {
  const badgeText = getHeroBadge(track, plan);

  return (
    <section
      aria-labelledby="hero-title"
      className="relative overflow-hidden bg-dark text-paper"
    >
      {/* Subtle blueprint grid */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-[0.07]"
        style={{
          backgroundImage:
            'linear-gradient(to right, #d9fa79 1px, transparent 1px), linear-gradient(to bottom, #d9fa79 1px, transparent 1px)',
          backgroundSize: '36px 36px',
        }}
      />

      {/* Ambient radial lime aura behind the glass diagram */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-lime/12 blur-3xl"
      />

      <div className="relative mx-auto grid max-w-[1328px] grid-cols-1 items-center gap-8 px-5 py-9 sm:px-8 lg:grid-cols-12 lg:py-11">
        <div className="animate-arrive lg:col-span-7 min-w-0">
          <p className="inline-flex items-center gap-2 text-[11px] font-medium uppercase tracking-[0.16em] text-lime font-mono-label">
            <span className="h-px w-6 bg-lime" aria-hidden="true" />
            The adaptive student planner
          </p>

          <h1
            id="hero-title"
            className="mt-3 font-display text-[36px] font-extrabold leading-[1.02] tracking-[-0.045em] text-paper sm:text-[48px] lg:text-[54px]"
          >
            Your learning route<span className="text-lime">.</span>
          </h1>

          <p className="mt-3.5 max-w-[50ch] text-[15px] leading-relaxed text-[#cfd6c9] sm:text-[16px]">
            Branching timelines with day-by-day sub-trees. Switch tracks, tune
            your daily pace, and see what stays, what pauses, and what unlocks next.
          </p>

          <div className="mt-5 flex flex-wrap items-center gap-2.5 text-[12px] font-mono-label">
            <span className="glass-dark inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-lime">
              <span className="h-2 w-2 rounded-full bg-lime animate-soft-pulse" />
              {badgeText}
            </span>
            <span className="inline-flex items-center rounded-full border border-white/15 px-3 py-1.5 text-[#cfd6c9]">
              {plan.counts.added} added · {plan.counts.deferred} paused · ~
              {plan.estimatedDays}d
            </span>
          </div>
        </div>

        {/* Liquid Glass Live Branching Route Card */}
        <div className="glass-dark relative rounded-2xl p-3 sm:p-4 lg:col-span-5 min-w-0">
          <svg
            key={`${track.id}-${routeVersion}`}
            viewBox="0 0 460 190"
            className="h-[155px] w-full sm:h-[180px]"
            role="img"
            aria-label={`Sacred timeline diagram for ${track.label} branching at ${plan.headline}`}
          >
            {/* Grid dots */}
            <g fill="#d9fa79" fillOpacity="0.16">
              {[40, 110, 180, 250, 320, 390].map((x) =>
                [35, 95, 155].map((y) => (
                  <circle key={`${x}-${y}`} cx={x} cy={y} r="1.4" />
                ))
              )}
            </g>

            {/* Start → Nexus spine */}
            <path
              d="M 42 104 L 166 104"
              stroke="#97a393"
              strokeWidth="2.5"
              fill="none"
              strokeLinecap="round"
            />

            {/* Dashed paused/original branch */}
            <path
              d="M 166 104 C 228 104, 240 146, 305 146 L 414 146"
              stroke={plan.isBaseline ? '#d9fa79' : '#6c7768'}
              strokeWidth="2.2"
              strokeDasharray={plan.isBaseline ? 'none' : '6 6'}
              fill="none"
              strokeLinecap="round"
            />

            {/* Glowing animated lime active branch */}
            <path
              d={
                plan.isBaseline
                  ? 'M 166 104 C 228 104, 240 146, 305 146 L 414 146'
                  : 'M 166 104 C 228 104, 242 52, 312 52 L 408 52'
              }
              stroke="#d9fa79"
              strokeWidth="3.2"
              fill="none"
              strokeLinecap="round"
              className="animate-route-draw"
            />

            {!plan.isBaseline && (
              <path
                d="M 166 104 C 228 104, 242 52, 312 52 L 408 52"
                stroke="#f7f8f0"
                strokeOpacity="0.65"
                strokeWidth="2"
                strokeDasharray="4 10"
                fill="none"
                strokeLinecap="round"
                className="animate-route-flow"
              />
            )}

            {!plan.isBaseline && (
              <path
                d="M 401 44 L 413 52 L 401 60"
                stroke="#d9fa79"
                strokeWidth="2.8"
                strokeLinecap="round"
                strokeLinejoin="round"
                fill="none"
              />
            )}

            {/* Origin Node */}
            <circle cx="42" cy="104" r="7" fill="#fdfdf8" stroke="#222920" strokeWidth="2.5" />
            <text
              x="42"
              y="129"
              textAnchor="middle"
              fill="#cfd6c9"
              fontSize="10"
              fontFamily="DM Mono, monospace"
              letterSpacing="0.08em"
            >
              ORIGIN
            </text>

            {/* Nexus Event Halo Node */}
            <circle cx="166" cy="104" r="15" fill="#d9fa79" className="animate-nexus-halo" />
            <circle cx="166" cy="104" r="7.5" fill="#d9fa79" />
            <text
              x="166"
              y="76"
              textAnchor="middle"
              fill="#f7f8f0"
              fontSize="10"
              fontFamily="DM Mono, monospace"
              letterSpacing="0.08em"
            >
              NEXUS
            </text>

            {/* Baseline label */}
            <circle cx="414" cy="146" r="5" fill={plan.isBaseline ? '#d9fa79' : '#6c7768'} />
            <text
              x="402"
              y="170"
              textAnchor="end"
              fill={plan.isBaseline ? '#d9fa79' : '#97a393'}
              fontSize="10"
              fontFamily="DM Mono, monospace"
              letterSpacing="0.06em"
            >
              ORIGINAL · {formatHours(track.profile.originalHours)}/WK
            </text>

            {/* Active branch pill */}
            {!plan.isBaseline && (
              <>
                <rect
                  x="234"
                  y="18"
                  width="206"
                  height="22"
                  rx="11"
                  fill="#d9fa79"
                  fillOpacity="0.14"
                  stroke="#d9fa79"
                  strokeOpacity="0.45"
                />
                <text
                  x="337"
                  y="33"
                  textAnchor="middle"
                  fill="#d9fa79"
                  fontSize="10"
                  fontFamily="DM Mono, monospace"
                  fontWeight="500"
                  letterSpacing="0.05em"
                >
                  {badgeText}
                </text>
              </>
            )}
          </svg>
        </div>
      </div>
    </section>
  );
}
