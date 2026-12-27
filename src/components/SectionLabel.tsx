interface SectionLabelProps {
  index: string;
  label: string;
}

export function SectionLabel({ index, label }: SectionLabelProps) {
  return (
    <div className="mb-3.5 flex items-center gap-2.5 text-[11px] font-medium uppercase tracking-[0.14em] text-muted font-mono-label">
      <span>{index}</span>
      <span className="h-px w-6 bg-line-strong" aria-hidden="true" />
      <span>{label}</span>
    </div>
  );
}
