interface IconProps {
  className?: string;
}

interface ToggleIconProps extends IconProps {
  filled?: boolean;
}

const BASE = {
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.85,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
  'aria-hidden': true as const,
};

export function RouteIcon({ className = 'w-5 h-5' }: IconProps) {
  return (
    <svg className={className} {...BASE}>
      <circle cx="6" cy="18" r="2.5" />
      <circle cx="18" cy="6" r="2.5" />
      <path d="M8.5 18H12a3 3 0 0 0 3-3V9a3 3 0 0 1 3-3" />
    </svg>
  );
}

export function ClockIcon({ className = 'w-4 h-4' }: IconProps) {
  return (
    <svg className={className} {...BASE}>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3 2" />
    </svg>
  );
}

export function CalendarIcon({ className = 'w-4 h-4' }: IconProps) {
  return (
    <svg className={className} {...BASE}>
      <rect x="3" y="5" width="18" height="16" rx="3" />
      <path d="M16 3v4M8 3v4M3 10h18" />
    </svg>
  );
}

export function CpuIcon({ className = 'w-4 h-4' }: IconProps) {
  return (
    <svg className={className} {...BASE}>
      <rect x="6" y="6" width="12" height="12" rx="2.5" />
      <path d="M9 2v4M15 2v4M9 18v4M15 18v4M18 9h4M18 15h4M2 9h4M2 15h4" />
    </svg>
  );
}

export function GlobeIcon({ className = 'w-4 h-4', filled = false }: ToggleIconProps) {
  return (
    <svg className={className} {...BASE}>
      <circle cx="12" cy="12" r="9" fill={filled ? 'currentColor' : 'none'} fillOpacity={filled ? 0.16 : 0} />
      <path d="M3 12h18M12 3a13.5 13.5 0 0 1 0 18M12 3a13.5 13.5 0 0 0 0 18" />
    </svg>
  );
}

export function CodeIcon({ className = 'w-4 h-4', filled = false }: ToggleIconProps) {
  return (
    <svg className={className} {...BASE}>
      <rect x="3" y="4" width="18" height="16" rx="3" fill={filled ? 'currentColor' : 'none'} fillOpacity={filled ? 0.14 : 0} />
      <path d="m9.5 9.5-2.5 2.5 2.5 2.5M14.5 9.5 17 12l-2.5 2.5M12.8 8.5l-1.6 7" />
    </svg>
  );
}

export function FlaskIcon({ className = 'w-4 h-4', filled = false }: ToggleIconProps) {
  return (
    <svg className={className} {...BASE}>
      <path d="M9 3h6M10 3v5.5L5.2 17a2.5 2.5 0 0 0 2.2 3.7h9.2a2.5 2.5 0 0 0 2.2-3.7L14 8.5V3" />
      {filled && <path d="M7.6 15h8.8l2 3.2a1 1 0 0 1-.8 1.5H6.4a1 1 0 0 1-.8-1.5L7.6 15Z" fill="currentColor" stroke="none" opacity="0.28" />}
      <path d="M7.8 14.5h8.4" />
    </svg>
  );
}

export function FilmIcon({ className = 'w-4 h-4', filled = false }: ToggleIconProps) {
  return (
    <svg className={className} {...BASE}>
      <rect x="3" y="5" width="18" height="14" rx="2.5" fill={filled ? 'currentColor' : 'none'} fillOpacity={filled ? 0.14 : 0} />
      <path d="m10 9.5 5 2.5-5 2.5v-5Z" fill={filled ? 'currentColor' : 'none'} />
    </svg>
  );
}

export function FlameIcon({ className = 'w-4 h-4', filled = false }: ToggleIconProps) {
  return (
    <svg className={className} {...BASE}>
      <path
        d="M12 3c1.8 3.1 5 4.8 5 9.2a5 5 0 1 1-10 0c0-2 .8-3.6 2-5 .2 1.6 1 2.4 2.2 2.4-.2-2.2.2-4.6.8-6.6Z"
        fill={filled ? 'currentColor' : 'none'}
        fillOpacity={filled ? 0.22 : 0}
      />
    </svg>
  );
}

export function TrendingUpIcon({ className = 'w-4 h-4' }: IconProps) {
  return (
    <svg className={className} {...BASE}>
      <path d="m21 7-7.5 7.5-4-4L3 17" />
      <path d="M15.5 7H21v5.5" />
    </svg>
  );
}

export function MinusClockIcon({ className = 'w-4 h-4' }: IconProps) {
  return (
    <svg className={className} {...BASE}>
      <circle cx="12" cy="12" r="9" />
      <path d="M8.5 12h7" />
    </svg>
  );
}

export function PinIcon({ className = 'w-3.5 h-3.5', filled = false }: ToggleIconProps) {
  return (
    <svg className={className} {...BASE} fill={filled ? 'currentColor' : 'none'}>
      <path d="M12 17v5" />
      <path d="M5 17h14v-1.76a2 2 0 0 0-1.11-1.79l-1.78-.9A2 2 0 0 1 15 10.76V6h1a2 2 0 0 0 0-4H8a2 2 0 0 0 0 4h1v4.76a2 2 0 0 1-1.11 1.79l-1.78.9A2 2 0 0 0 5 15.24Z" />
    </svg>
  );
}

export function LockIcon({ className = 'w-3.5 h-3.5' }: IconProps) {
  return (
    <svg className={className} {...BASE}>
      <rect x="5" y="11" width="14" height="10" rx="2.5" />
      <path d="M8 11V8a4 4 0 0 1 8 0v3" />
    </svg>
  );
}

export function UnlockIcon({ className = 'w-3.5 h-3.5' }: IconProps) {
  return (
    <svg className={className} {...BASE}>
      <rect x="5" y="11" width="14" height="10" rx="2.5" />
      <path d="M8 11V8a4 4 0 0 1 7.4-2.1" />
    </svg>
  );
}

export function BranchIcon({ className = 'w-4 h-4' }: IconProps) {
  return (
    <svg className={className} {...BASE}>
      <circle cx="6" cy="18" r="2.2" />
      <circle cx="6" cy="6" r="2.2" />
      <circle cx="18" cy="6" r="2.2" />
      <path d="M6 8.2v7.6M8.2 15.8c4 0 9.8-2 9.8-7.6" />
    </svg>
  );
}

export function LayersIcon({ className = 'w-4 h-4' }: IconProps) {
  return (
    <svg className={className} {...BASE}>
      <path d="m12 3 9 4.5-9 4.5-9-4.5L12 3Z" />
      <path d="m3 12 9 4.5 9-4.5" />
      <path d="m3 16.5 9 4.5 9-4.5" />
    </svg>
  );
}

export function SparkIcon({ className = 'w-4 h-4' }: IconProps) {
  return (
    <svg className={className} {...BASE}>
      <path d="m12 3 1.9 5.8a2 2 0 0 0 1.3 1.3L21 12l-5.8 1.9a2 2 0 0 0-1.3 1.3L12 21l-1.9-5.8a2 2 0 0 0-1.3-1.3L3 12l5.8-1.9a2 2 0 0 0 1.3-1.3Z" />
    </svg>
  );
}

export function AlertIcon({ className = 'w-4 h-4' }: IconProps) {
  return (
    <svg className={className} {...BASE}>
      <path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z" />
      <path d="M12 9v4M12 17h.01" />
    </svg>
  );
}

export function ArrowRightIcon({ className = 'w-4 h-4' }: IconProps) {
  return (
    <svg className={className} {...BASE} strokeWidth={2.1}>
      <path d="M5 12h14M13 6l6 6-6 6" />
    </svg>
  );
}

export function ExternalLinkIcon({ className = 'w-3.5 h-3.5' }: IconProps) {
  return (
    <svg className={className} {...BASE}>
      <path d="M15 3h6v6M10 14 21 3M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
    </svg>
  );
}

export function CloseIcon({ className = 'w-4 h-4' }: IconProps) {
  return (
    <svg className={className} {...BASE} strokeWidth={2.1}>
      <path d="M18 6 6 18M6 6l12 12" />
    </svg>
  );
}

export function PlusIcon({ className = 'w-4 h-4' }: IconProps) {
  return (
    <svg className={className} {...BASE} strokeWidth={2.1}>
      <path d="M12 5v14M5 12h14" />
    </svg>
  );
}

export function RotateCcwIcon({ className = 'w-4 h-4' }: IconProps) {
  return (
    <svg className={className} {...BASE}>
      <path d="M3 12a9 9 0 1 0 3-6.7L3 8" />
      <path d="M3 3v5h5" />
    </svg>
  );
}

export function ColumnsIcon({ className = 'w-4 h-4' }: IconProps) {
  return (
    <svg className={className} {...BASE}>
      <rect x="3" y="4" width="7.5" height="16" rx="2" />
      <rect x="13.5" y="4" width="7.5" height="16" rx="2" />
    </svg>
  );
}

export function ChevronDownIcon({ className = 'w-4 h-4' }: IconProps) {
  return (
    <svg className={className} {...BASE}>
      <path d="m6 9 6 6 6-6" />
    </svg>
  );
}

export function CheckIcon({ className = 'w-3.5 h-3.5' }: IconProps) {
  return (
    <svg className={className} {...BASE} strokeWidth={2.6}>
      <path d="m5 12 5 5L20 7" />
    </svg>
  );
}

export function FlagIconFallback({ className = 'w-3.5 h-3.5' }: IconProps) {
  return (
    <svg className={className} {...BASE}>
      <path d="M5 3v18M5 4h11l-2.5 4.5L16 13H5" />
    </svg>
  );
}
