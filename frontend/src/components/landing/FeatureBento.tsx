// The four tool cards. Every figure is real engine output for one sample profile
// (DEFAULT_FIRE_PROFILE), so the previews agree with each other and with the tour.
import { useMemo, useRef, useState } from "react";
import { useScrollAnimations } from "@/hooks/useScrollAnimations";
import { Link } from "react-router-dom";
import { ArrowUpRight } from "lucide-react";
import { FIREEngine, DEFAULT_FIRE_PROFILE } from "@/services/fire-engine";
import { HealthScoreEngine } from "@/services/health-score-engine";
import { TaxWizardEngine, buildForm16FromProfile } from "@/services/tax-wizard-engine";
import { featureById, type Feature } from "@/lib/features";
import { REGIME_COLORS, inr } from "@/lib/format";

const SAMPLE = DEFAULT_FIRE_PROFILE;
const ACCENT = "#f96835";

function useSampleResults() {
  return useMemo(() => {
    const plan = new FIREEngine({ ...SAMPLE }).generatePlan();
    const health = new HealthScoreEngine(SAMPLE as never).calculate();
    const tax = new TaxWizardEngine(buildForm16FromProfile(SAMPLE as never), SAMPLE as never).analyze();
    return { plan, health, tax };
  }, []);
}

/** Card: preview panel, mono meta row, condensed title, copy, metric footer. */
function ToolCard({ f, tag, preview, metric, metricUnit }: {
  f: Feature; tag: string; preview: React.ReactNode; metric: string; metricUnit?: string;
}) {
  return (
    <article className="group flex flex-col">
      <div className="relative flex h-[244px] flex-col justify-center border border-border bg-card p-5 transition-transform duration-200 group-hover:-translate-y-0.5">
        {preview}
      </div>
      <div className="meta mt-4 flex justify-between gap-4">
        <span>{tag}</span>
        <span>{f.output}</span>
      </div>
      <h3 className="mt-3">
        <Link to={f.path} className="flex items-start justify-between gap-4 font-display text-[34px] font-extrabold uppercase leading-[0.95] tracking-[-0.01em] hover:text-accent-text">
          {f.name}
          <ArrowUpRight className="mt-1 h-6 w-6 shrink-0" aria-hidden="true" />
        </Link>
      </h3>
      <p className="mt-3 text-muted-foreground">{f.description}</p>
      <div className="mt-6 flex items-center justify-between border-t border-border pt-4">
        <span className="meta inline-flex items-center gap-2">
          <span className="h-1.5 w-1.5 rounded-full bg-success" aria-hidden="true" /> Live tool
        </span>
        <span className="font-mono text-lg text-foreground">
          {metric}{metricUnit && <span className="text-xs text-muted-foreground"> {metricUnit}</span>}
        </span>
      </div>
    </article>
  );
}

const W = 560, H = 160, P = { l: 8, r: 8, t: 12, b: 8 };

/** Net-worth line to the FIRE number, with crosshair + tooltip (hover layer) and a hidden data table. */
function FireChart({ points, target, fireAge }: { points: { age: number; nw: number }[]; target: number; fireAge: number }) {
  const [hover, setHover] = useState<number | null>(null);
  const { x, y, d, minA, maxA } = useMemo(() => {
    const maxY = Math.max(target, ...points.map((p) => p.nw)) * 1.08;
    const minA = points[0].age, maxA = points[points.length - 1].age;
    const x = (a: number) => P.l + ((a - minA) / Math.max(maxA - minA, 1)) * (W - P.l - P.r);
    const y = (v: number) => H - P.b - (v / maxY) * (H - P.t - P.b);
    const d = points.map((p, i) => `${i ? "L" : "M"}${x(p.age).toFixed(1)},${y(p.nw).toFixed(1)}`).join(" ");
    return { x, y, d, minA, maxA };
  }, [points, target]);
  const hp = hover !== null ? points[hover] : null;

  // Points are yearly and sorted by age, so the nearest one is a direct index
  const onMove = (e: React.PointerEvent<SVGRectElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    const i = Math.min(points.length - 1, Math.max(0, Math.round(((e.clientX - r.left) / r.width) * (points.length - 1))));
    setHover((h) => (h === i ? h : i));
  };

  return (
    <div>
      <div className="relative h-40">
        <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" className="absolute inset-0 h-full w-full" role="img"
          aria-label={`Projected net worth reaches the FIRE number of ${inr(target)} at age ${fireAge}`}>
          <line x1={P.l} x2={W - P.r} y1={y(target)} y2={y(target)} stroke="hsl(var(--muted-foreground))" strokeDasharray="4 4" strokeWidth={1} vectorEffect="non-scaling-stroke" />
          <path d={d} fill="none" stroke={ACCENT} strokeWidth={2} vectorEffect="non-scaling-stroke" />
          {hp && <line x1={x(hp.age)} x2={x(hp.age)} y1={P.t} y2={H - P.b} stroke="hsl(var(--border))" strokeWidth={1} vectorEffect="non-scaling-stroke" />}
          <rect x={0} y={0} width={W} height={H} fill="transparent" onPointerMove={onMove} onPointerLeave={() => setHover(null)} />
        </svg>
        <span className="meta pointer-events-none absolute left-1 -translate-y-full pb-1" style={{ top: `${(y(target) / H) * 100}%` }}>
          FIRE number {inr(target)}
        </span>
        {hp && (
          <>
            <span className="pointer-events-none absolute h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2" style={{ left: `${(x(hp.age) / W) * 100}%`, top: `${(y(hp.nw) / H) * 100}%`, background: ACCENT }} />
            <div className="pointer-events-none absolute top-0 border border-border bg-background px-2.5 py-1.5 font-mono text-xs"
              style={{ left: `${(x(hp.age) / W) * 100}%`, transform: `translateX(${x(hp.age) > W / 2 ? "-105%" : "5%"})` }}>
              Age {hp.age} · {inr(hp.nw)}
            </div>
          </>
        )}
      </div>
      <div className="meta relative mt-2 flex h-4 justify-between" aria-hidden="true">
        <span>Age {minA}</span>
        <span className="absolute -translate-x-1/2 whitespace-nowrap text-accent-text" style={{ left: `${(x(fireAge) / W) * 100}%` }}>FIRE at {fireAge}</span>
        <span>Age {maxA}</span>
      </div>
      <table className="sr-only">
        <caption>Projected net worth by age</caption>
        <tbody>{points.map((p) => <tr key={p.age}><th>{p.age}</th><td>{inr(p.nw)}</td></tr>)}</tbody>
      </table>
    </div>
  );
}

function ScorePreview({ score, grade, label, dims }: { score: number; grade: string; label: string; dims: { id: string; name: string; score: number }[] }) {
  return (
    <div className="flex h-full flex-col justify-between">
      <div className="flex items-end justify-between">
        <p className="font-display text-[88px] font-extrabold leading-[0.8] tracking-[-0.03em]">{score}</p>
        <p className="meta text-right">of 900<br /><span className="text-foreground">Grade {grade} · {label}</span></p>
      </div>
      <ul className="space-y-2">
        {dims.map((d) => (
          <li key={d.id} className="grid grid-cols-[1fr_120px_36px] items-center gap-3 text-xs">
            <span className="truncate text-muted-foreground">{d.name}</span>
            <span className="h-1.5 bg-secondary" aria-hidden="true"><span className="block h-full" style={{ width: `${d.score}%`, background: ACCENT }} /></span>
            <span className="text-right font-mono">{d.score}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function TaxPreview({ oldTax, newTax }: { oldTax: number; newTax: number }) {
  const max = Math.max(oldTax, newTax, 1);
  return (
    <dl className="flex flex-col justify-center gap-5">
      {([["Old regime", oldTax, REGIME_COLORS.old], ["New regime", newTax, REGIME_COLORS.new]] as const).map(([label, v, c]) => (
        <div key={label}>
          <div className="flex justify-between text-sm">
            <dt className="text-muted-foreground">{label}</dt>
            <dd className="font-mono">{inr(v)}</dd>
          </div>
          <div className="mt-2 h-3 bg-secondary" aria-hidden="true"><div className="h-full" style={{ width: `${(v / max) * 100}%`, background: c }} /></div>
        </div>
      ))}
    </dl>
  );
}

const AGENTS = ["Tax", "Explain", "FIRE", "Stress test", "Dashboard"];

function AgentDiagram() {
  return (
    <div className="agent-diagram" role="img" aria-label="Your profile flows into five AI agents: tax, explainability, FIRE, stress test and dashboard">
      <div className="agent-hub">Your profile</div>
      <ul className="agent-lanes" aria-hidden="true">
        {AGENTS.map((a, i) => (
          <li key={a}>
            <span className="agent-line"><span className="agent-pulse" style={{ animationDelay: `${i * 0.45}s` }} /></span>
            <span className="agent-node">{a}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default function FeatureBento() {
  const root = useRef<HTMLDivElement>(null);
  useScrollAnimations(root);
  const { plan, health, tax } = useSampleResults();
  const regular = plan.variants.regular;
  const points = useMemo(() => regular.monthly_roadmap
    .filter((s) => s.month === 1 || s.month % 12 === 0)
    .map((s) => ({ age: Math.round(s.age), nw: s.total_net_worth }))
    .filter((p, i, a) => a.findIndex((q) => q.age === p.age) === i), [regular]);

  return (
    <div ref={root} data-reveal-stagger className="grid grid-cols-1 gap-x-6 gap-y-14 md:grid-cols-2">
      <ToolCard f={featureById("fire")!} tag="Retirement" metric={`Age ${regular.fire_age}`}
        preview={<FireChart points={points} target={regular.fire_number} fireAge={regular.fire_age} />} />
      <ToolCard f={featureById("health")!} tag="Wellness" metric={`${health.overall_score}`} metricUnit="/ 900"
        preview={<ScorePreview score={health.overall_score} grade={health.overall_grade} label={health.overall_label} dims={health.dimension_list.slice(0, 4)} />} />
      <ToolCard f={featureById("tax")!} tag="Tax · FY 2025-26" metric={inr(tax.annual_savings)} metricUnit="saved / yr"
        preview={<TaxPreview oldTax={tax.old_regime.total_tax} newTax={tax.new_regime.total_tax} />} />
      <ToolCard f={featureById("ai-shala")!} tag="Explainable AI" metric="5" metricUnit="agents"
        preview={<AgentDiagram />} />
    </div>
  );
}
