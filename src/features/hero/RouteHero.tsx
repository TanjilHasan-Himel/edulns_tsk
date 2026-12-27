import type { PlanResult } from '../../types/plan';

interface RouteHeroProps {
  plan: PlanResult;
  routeVersion: number;
}

function getTrackShortLabel(plan: PlanResult): string {
  if (plan.isBaseline) return 'FRONTEND BASE';
  if (plan.activeTrack === 'robotics') return 'ROBOTICS';
  if (plan.activeTrack === 'design') return 'UI / DESIGN';
  if (plan.activeTrack === 'practice') return 'TESTING';
  return 'FOCUSED PACE';
}

export function RouteHero({ plan, routeVersion }: RouteHeroProps) {
  const trackLabel = getTrackShortLabel(plan);
  const newRouteSummary = `${trackLabel} · ${plan.scheduledHours}H`;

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

      <div className="relative mx-auto grid max-w-[1328px] grid-cols-1 items-center gap-8 px-5 py-9 sm:px-8 lg:grid-cols-[1.08fr_0.92fr] lg:py-11">
        <div className="animate-arrive">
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

          <p className="mt-3.5 max-w-[46ch] text-[15px] leading-relaxed text-[#cfd6c9] sm:text-[16px]">
            When life changes, your plan should too. Update your situation and
            see what stays, what moves, and why.
          </p>

          <div className="mt-5 flex flex-wrap items-center gap-2.5 text-[12px] font-mono-label">
            <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3 py-1.5 text-lime">
              <span className="h-2 w-2 rounded-full bg-lime animate-soft-pulse" />
              LIVE: {newRouteSummary}
            </span>
            <span className="inline-flex items-center rounded-full border border-white/12 px-3 py-1.5 text-[#cfd6c9]">
              {plan.counts.added} added · {plan.counts.deferred} deferred
            </span>
          </div>
        </div>

        {/* Live data-driven SVG branching route diagram */}
        <div className="relative rounded-2xl border border-white/10 bg-[#1a2019]/80 p-3 sm:p-4">
          <svg
            key={routeVersion}
            viewBox="0 0 460 190"
            className="h-[155px] w-full sm:h-[180px]"
            role="img"
            aria-label={`Learning route diagram branching from original 12h plan to ${plan.headline}`}
          >
            {/* Grid dots */}
            <g fill="#d9fa79" fillOpacity="0.16">
              {[40, 110, 180, 250, 320, 390].map((x) =>
                [35, 95, 155].map((y) => (
                  <circle key={`${x}-${y}`} cx={x} cy={y} r="1.4" />
                ))
              )}
            </g>

            {/* Start → Junction spine */}
            <path
              d="M 42 104 L 166 104"
              stroke="#97a393"
              strokeWidth="2.5"
              fill="none"
              strokeLinecap="round"
            />

            {/* Dashed original route going down-right */}
            <path
              d="M 166 104 C 228 104, 240 146, 305 146 L 414 146"
              stroke={plan.isBaseline ? '#d9fa79' : '#6c7768'}
              strokeWidth="2.2"
              strokeDasharray={plan.isBaseline ? 'none' : '6 6'}
              fill="none"
              strokeLinecap="round"
              className="transition-colors duration-300"
            />

            {/* Glowing animated lime new route going up-right */}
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

            {/* Flowing dash overlay for living "maps" pulse */}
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

            {/* Arrowhead on new route */}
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

            {/* Start Node */}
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
              START
            </text>

            {/* Life Update Junction Node */}
            <circle
              cx="166"
              cy="104"
              r="14"
              fill="#d9fa79"
              fillOpacity="0.16"
            />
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
              LIFE UPDATE
            </text>

            {/* Original route label */}
            <circle cx="414" cy="146" r="5" fill={plan.isBaseline ? '#d9fa79' : '#6c7768'} />
            <text
              x="400"
              y="170"
              textAnchor="end"
              fill={plan.isBaseline ? '#d9fa79' : '#97a393'}
              fontSize="10"
              fontFamily="DM Mono, monospace"
              letterSpacing="0.06em"
            >
              ORIGINAL · 12H/WK
            </text>

            {/* New route label */}
            {!plan.isBaseline && (
              <>
                <rect
                  x="278"
                  y="18"
                  width="154"
                  height="22"
                  rx="11"
                  fill="#d9fa79"
                  fillOpacity="0.14"
                  stroke="#d9fa79"
                  strokeOpacity="0.45"
                />
                <text
                  x="355"
                  y="33"
                  textAnchor="middle"
                  fill="#d9fa79"
                  fontSize="10"
                  fontFamily="DM Mono, monospace"
                  fontWeight="500"
                  letterSpacing="0.06em"
                >
                  {newRouteSummary}
                </text>
              </>
            )}
          </svg>
        </div>
      </div>
    </section>
  );
}
