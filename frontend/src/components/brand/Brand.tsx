// Finshala brand marks: the logo and one mark per tool.
// Drawn on a 32px grid: square forms, one accent, 1.75px strokes with square caps,
// so every mark reads as part of the same system.
import type { ComponentType, SVGProps } from "react";

type MarkProps = SVGProps<SVGSVGElement> & { title?: string };

const ACCENT = "hsl(var(--primary))";
const ON_ACCENT = "hsl(var(--primary-foreground))";

/** Logo mark: an "F" whose arms step upward like a growing bar chart, cut out of the accent square. */
export function LogoMark({ title, ...props }: MarkProps) {
  return (
    <svg viewBox="0 0 32 32" role={title ? "img" : undefined} aria-hidden={title ? undefined : true} {...props}>
      {title && <title>{title}</title>}
      <rect width="32" height="32" fill={ACCENT} />
      {/* stem */}
      <rect x="8" y="7" width="4.5" height="18" fill={ON_ACCENT} />
      {/* upper arm: the tallest step */}
      <rect x="12.5" y="7" width="12" height="4.5" fill={ON_ACCENT} />
      {/* middle arm: a shorter step */}
      <rect x="12.5" y="14.5" width="7.5" height="4.5" fill={ON_ACCENT} />
      {/* rising tick at the end of the upper arm */}
      <rect x="20" y="3.5" width="4.5" height="3.5" fill={ON_ACCENT} />
    </svg>
  );
}

/** Full lockup: mark + wordmark. */
export function Logo({ className = "" }: { className?: string }) {
  return (
    <span className={`inline-flex items-center gap-3 ${className}`}>
      <LogoMark className="h-8 w-8 shrink-0" />
      <span className="flex flex-col leading-none">
        <span className="font-display text-[22px] font-extrabold uppercase tracking-[-0.01em]">Finshala</span>
        <span className="mt-1 font-mono text-[9px] uppercase tracking-[0.14em] text-muted-foreground">Money, planned</span>
      </span>
    </span>
  );
}

const stroke = {
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.75,
  strokeLinecap: "square" as const,
  strokeLinejoin: "miter" as const,
};

/** FIRE Path Planner: a trajectory crossing the target line. */
export function FireMark(props: MarkProps) {
  return (
    <svg viewBox="0 0 32 32" aria-hidden="true" {...props}>
      <path d="M5 5v22h22" {...stroke} />
      <path d="M9 14h18" {...stroke} strokeDasharray="2.5 2.5" strokeWidth={1.25} />
      <path d="M9 24c5 0 8-2 11-6s4-9 6-11" {...stroke} />
      <rect x="17" y="12" width="4" height="4" fill="currentColor" />
    </svg>
  );
}

/** Money Health Score: a gauge with its needle. */
export function HealthMark(props: MarkProps) {
  return (
    <svg viewBox="0 0 32 32" aria-hidden="true" {...props}>
      <path d="M5 22a11 11 0 0 1 22 0" {...stroke} />
      <path d="M8 22a8 8 0 0 1 3-6.2" {...stroke} strokeWidth={3} />
      <path d="M16 22l6-8" {...stroke} />
      <rect x="14" y="20" width="4" height="4" fill="currentColor" />
      <path d="M5 27h22" {...stroke} strokeWidth={1.25} />
    </svg>
  );
}

/** Tax Wizard: two regimes compared, the cheaper one filled. */
export function TaxMark(props: MarkProps) {
  return (
    <svg viewBox="0 0 32 32" aria-hidden="true" {...props}>
      <rect x="7" y="7" width="7" height="19" {...stroke} />
      <rect x="18" y="14" width="7" height="12" fill="currentColor" />
      <path d="M4 26h24" {...stroke} />
      <path d="M18 9l3 3 5-6" {...stroke} strokeWidth={1.5} />
    </svg>
  );
}

/** AI Shala: one profile hub branching to agents. */
export function AiMark(props: MarkProps) {
  return (
    <svg viewBox="0 0 32 32" aria-hidden="true" {...props}>
      <rect x="4" y="12.5" width="7" height="7" fill="currentColor" />
      <path d="M11 16h5M16 7v18M16 7h5M16 16h5M16 25h5" {...stroke} />
      <rect x="21" y="4.5" width="6" height="5" {...stroke} />
      <rect x="21" y="13.5" width="6" height="5" {...stroke} />
      <rect x="21" y="22.5" width="6" height="5" {...stroke} />
    </svg>
  );
}

/** A tool mark set in its square tile, as used in headers and cards. */
export function MarkTile({ Mark, className = "h-12 w-12" }: { Mark: ComponentType<SVGProps<SVGSVGElement>>; className?: string }) {
  return (
    <span className={`inline-flex shrink-0 items-center justify-center border border-border text-accent-text ${className}`}>
      <Mark className="h-[60%] w-[60%]" />
    </span>
  );
}
