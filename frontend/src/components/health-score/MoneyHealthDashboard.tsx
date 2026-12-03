'use client';
import { computeHealthScore } from '@/services/health-score-api';
import CountUp from '@/components/CountUp';

import React, { useEffect, useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Heart, Shield, TrendingUp, CreditCard, Landmark, Umbrella,
  RefreshCw, ChevronRight, CheckCircle2, XCircle, AlertTriangle,
  Info, ArrowUpRight, Zap, Target, Clock,
  Star, Award, BarChart3, Activity, Loader2, FileDown,
} from 'lucide-react';
import type { HealthScoreResult } from '@/services/health-score-engine';

import { useUserProfile } from '@/hooks/useUserProfile';
import PageHeader from '@/components/PageHeader';
import { featureById } from '@/lib/features';
import { useReportDownload } from '@/hooks/useReportDownload';

const HEALTH_FEATURE = featureById('health')!;

// Vector icons per dimension (the engine's emoji are not used as icons)
const DIM_ICONS: Record<string, React.ElementType> = {
  emergency: Shield, insurance: Umbrella, investment: TrendingUp,
  debt: CreditCard, tax: Landmark, retirement: Target,
};
function DimIcon({ id, className = 'w-4 h-4' }: { id: string; className?: string }) {
  const Icon = DIM_ICONS[id] ?? Activity;
  return <Icon className={className} aria-hidden="true" />;
}

// ═══════════════════════════════════════════════
// THEME MAPS (Finshala Warm Theme)
// ═══════════════════════════════════════════════

const DIMENSION_ICONS: Record<string, React.ReactNode> = {
  emergency: <Shield className="w-5 h-5" />,
  insurance: <Umbrella className="w-5 h-5" />,
  investment: <TrendingUp className="w-5 h-5" />,
  debt: <CreditCard className="w-5 h-5" />,
  tax: <Landmark className="w-5 h-5" />,
  retirement: <Clock className="w-5 h-5" />,
};

const GRADE_COLORS: Record<string, string> = {
  'A+': 'bg-success text-[#171914]',
  'A': 'bg-success text-[#171914]', // Olive Green
  'B': 'bg-primary text-[#171914]', // Copper
  'C': 'bg-primary text-[#171914]', // Gold
  'D': 'bg-primary text-[#171914]', // Terracotta
  'F': 'bg-primary text-[#171914]', // Sienna
};

const DIMENSION_COLORS: Record<string, { ring: string; border: string; bg: string }> = {
  blue: { ring: 'var(--c-sage)', border: 'border-success/30', bg: 'bg-success/10' },
  cyan: { ring: 'var(--c-sage)', border: 'border-success/30', bg: 'bg-success/10' },
  violet: { ring: 'var(--c-accent)', border: 'border-primary/30', bg: 'bg-primary/10' },
  green: { ring: 'var(--c-sage)', border: 'border-success/30', bg: 'bg-success/10' },
  emerald: { ring: 'var(--c-sage)', border: 'border-success/30', bg: 'bg-success/10' },
  red: { ring: 'var(--c-accent)', border: 'border-primary/30', bg: 'bg-primary/10' },
  amber: { ring: 'var(--c-accent)', border: 'border-primary/30', bg: 'bg-primary/10' },
  orange: { ring: 'var(--c-accent)', border: 'border-primary/30', bg: 'bg-primary/10' },
  yellow: { ring: 'var(--c-accent)', border: 'border-primary/30', bg: 'bg-primary/10' },
};

const SCORE_COLORS = {
  gauge: (score: number) => {
    if (score >= 800) return { from: 'var(--c-sage)', to: 'var(--c-sage)' }; // Excellent (Greens)
    if (score >= 700) return { from: 'var(--c-sage)', to: 'var(--c-accent)' }; // Good
    if (score >= 550) return { from: 'var(--c-accent)', to: 'var(--c-accent)' }; // Okay
    if (score >= 400) return { from: 'var(--c-accent)', to: 'var(--c-accent)' }; // Poor
    return { from: 'var(--c-accent)', to: 'var(--c-accent)' }; // Critical
  },
};

// ═══════════════════════════════════════════════
// API HELPER
// ═══════════════════════════════════════════════


// ═══════════════════════════════════════════════
// MAIN DASHBOARD
// ═══════════════════════════════════════════════

export default function MoneyHealthDashboard() {
  const [data, setData] = useState<HealthScoreResult | null>(null);
  const [loading, setLoading] = useState(true);
  const [source, setSource] = useState<'server' | 'local' | null>(null);
  const [expandedDim, setExpandedDim] = useState<string | null>(null);
  const { profile, hasProfile } = useUserProfile();
  const { download, generating } = useReportDownload();

  // Score via the Python engine; fall back to the in-browser engine if the API is unreachable.
  const compute = async () => {
    setLoading(true);
    const healthProfile = profile as any; // the route guard guarantees a saved profile
    const { result, source } = await computeHealthScore(healthProfile);
    setData(result);
    setSource(source);
    setLoading(false);
  };

  useEffect(() => { compute(); }, [profile?.profile_completed_at]);

  const header = (
    <PageHeader
      feature={HEALTH_FEATURE}
      subtitle="Six-dimension financial wellness check, scored out of 900"
      actions={
        <>
          <button onClick={compute} disabled={loading} className="btn-secondary btn-sm">
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} aria-hidden="true" /> Recalculate
          </button>
          <button onClick={() => download('health', data)} disabled={generating !== null || !data} className="btn-brand btn-sm">
            {generating === 'health' ? <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" /> : <FileDown className="w-4 h-4" aria-hidden="true" />}
            Download PDF
          </button>
        </>
      }
    />
  );

  if (loading && !data) return <>{header}<ScoreLoadingSkeleton /></>;
  if (!data) return <>{header}</>;

  return (
    <div className={`min-h-screen bg-background text-foreground font-body pb-16 transition-opacity ${loading ? 'opacity-60' : ''}`} aria-busy={loading}>
      {header}
      {source === 'local' && (
        <p role="status" className="wrap pt-4 text-xs text-muted-foreground">
          Calculated in your browser because the analysis server is unavailable. Results use the same scoring rules.
        </p>
      )}

      <main id="main-content" className="wrap py-10 space-y-8">
        {/* Hero: Score Gauge */}
        <ScoreGauge data={data} />

        {/* Dimension Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {data.dimension_list.map((dim, i) => (
            <DimensionCard
              key={dim.id}
              dim={dim}
              index={i}
              expanded={expandedDim === dim.id}
              onToggle={() => setExpandedDim(expandedDim === dim.id ? null : dim.id)}
            />
          ))}
        </div>

        {/* Bottom Row */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Radar Chart */}
          <div className="lg:col-span-1">
            <RadarChart dimensions={data.dimension_list} />
          </div>

          {/* Priority Actions */}
          <div className="lg:col-span-2">
            <PriorityActions actions={data.top_actions} />
          </div>
        </div>

        {/* Peer Comparison + Score Trend */}


      </main>
    </div>
  );
}

// ═══════════════════════════════════════════════
// SCORE GAUGE — Hero Section
// ═══════════════════════════════════════════════

function ScoreGauge({ data }: { data: HealthScoreResult }) {
  const score = data.overall_score;
  const maxScore = 900;
  const percentage = (score / maxScore) * 100;
  const colors = SCORE_COLORS.gauge(score);

  const radius = 120;
  const circumference = Math.PI * radius;
  const offset = circumference - (percentage / 100) * circumference;

  return (
    <div className="bg-card border border-border/50 rounded-3xl p-8 shadow-sm text-center">
      <div className="flex flex-col md:flex-row items-center gap-10">
        {/* Gauge */}
        <div className="relative w-72 h-44 flex-shrink-0 mx-auto md:mx-0">
          <svg className="w-72 h-44 drop-shadow-sm" viewBox="0 0 260 150">
            {/* Background arc */}
            <path d="M 20 140 A 120 120 0 0 1 240 140" fill="none" stroke="hsl(var(--muted)/0.5)" strokeWidth="16" strokeLinecap="round" />
            {/* Score arc */}
            <motion.path
              d="M 20 140 A 120 120 0 0 1 240 140" fill="none" stroke={`url(#gaugeGrad)`} strokeWidth="16" strokeLinecap="round"
              strokeDasharray={circumference} initial={{ strokeDashoffset: circumference }} animate={{ strokeDashoffset: offset }}
              transition={{ duration: 2, ease: 'easeOut', delay: 0.3 }}
            />
            {/* Tick marks */}
            {[200, 400, 550, 700, 800, 900].map((tick, i) => {
              const angle = Math.PI - (tick / maxScore) * Math.PI;
              const x1 = 130 + Math.cos(angle) * 105;
              const y1 = 140 - Math.sin(angle) * 105;
              const x2 = 130 + Math.cos(angle) * 95;
              const y2 = 140 - Math.sin(angle) * 95;
              return (
                <g key={i}>
                  <line x1={x1} y1={y1} x2={x2} y2={y2} stroke="hsl(var(--muted-foreground)/0.3)" strokeWidth="1.5" />
                  <text x={130 + Math.cos(angle) * 85} y={140 - Math.sin(angle) * 85} textAnchor="middle" dominantBaseline="middle" fill="hsl(var(--ink-light))" fontSize="10" className="font-medium" >
                    {tick}
                  </text>
                </g>
              );
            })}
            <defs>
              <linearGradient id="gaugeGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor={colors.from} />
                <stop offset="100%" stopColor={colors.to} />
              </linearGradient>
            </defs>
          </svg>

          {/* Center score */}
          <div className="absolute bottom-0 left-1/2 -translate-x-1/2 text-center pb-2">
            <p className="text-6xl font-black font-display drop-shadow-sm" style={{ color: colors.to }}>
              {/* counts up in step with the gauge arc */}
              <CountUp value={score} duration={1.8} delay={0.3} />
            </p>
            <p className="text-xs text-ink-light font-medium uppercase tracking-wider mt-1">out of {maxScore}</p>
          </div>
        </div>

        {/* Score details */}
        <div className="flex-1 text-left space-y-6">
          <div>
            <div className="flex items-center gap-3">
              <span className={`px-3 py-1 rounded-full text-sm font-bold shadow-sm ${GRADE_COLORS[data.overall_grade]}`}>
                Grade {data.overall_grade}
              </span>
              <h2 className="text-3xl font-bold font-display" style={{ color: colors.to }}>
                {data.overall_label}
              </h2>
            </div>
            <p className="text-[15px] text-ink-light mt-2 max-w-md leading-relaxed">
              Your holistic financial health across 6 key dimensions. Keep pushing to optimize your weak spots!
            </p>
          </div>

          {/* Mini dimension bars */}
          <div className="grid grid-cols-2 gap-x-6 gap-y-3">
            {data.dimension_list.map((dim: any) => {
              const dc = DIMENSION_COLORS[dim.color] || DIMENSION_COLORS.blue;
              return (
                <div key={dim.id} className="flex items-center gap-2">
                  <span className="text-xs font-semibold w-24 text-ink-light truncate"><span className="inline-flex items-center gap-1"><DimIcon id={dim.id} className="w-3.5 h-3.5 shrink-0" />{dim.name.split(' ')[0]}</span></span>
                  <div className="flex-1 h-2 bg-muted rounded-full overflow-hidden">
                    <motion.div className="h-full rounded-full" style={{ backgroundColor: dc.ring }} initial={{ width: 0 }} animate={{ width: `${dim.score}%` }} transition={{ duration: 1.5, delay: 0.5 }} />
                  </div>
                  <span className="text-xs font-bold w-6 text-right" style={{ color: dc.ring }}>{dim.score}</span>
                </div>
              );
            })}
          </div>

          <div className="h-px w-full bg-border/50 my-4"></div>

          {/* Net Worth */}
          <div className="flex flex-wrap gap-8 text-sm">
            <div>
              <p className="text-ink-light font-medium mb-1 uppercase tracking-wider text-[10px]">Net Worth</p>
              <p className="text-xl font-bold text-ink">
                ₹{data.meta.net_worth >= 10000000 ? `${(data.meta.net_worth / 10000000).toFixed(2)}Cr` : `${(data.meta.net_worth / 100000).toFixed(1)}L`}
              </p>
            </div>
            <div>
              <p className="text-ink-light font-medium mb-1 uppercase tracking-wider text-[10px]">Monthly Income</p>
              <p className="text-xl font-bold text-ink">₹{(data.meta.monthly_income / 1000).toFixed(0)}K</p>
            </div>
            <div>
              <p className="text-ink-light font-medium mb-1 uppercase tracking-wider text-[10px]">Age</p>
              <p className="text-xl font-bold text-ink">{data.meta.current_age}</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════
// DIMENSION CARD
// ═══════════════════════════════════════════════

function DimensionCard({ dim, index, expanded, onToggle }: { dim: any; index: number; expanded: boolean; onToggle: () => void }) {
  const dc = DIMENSION_COLORS[dim.color] || DIMENSION_COLORS.blue;
  const r = 28;
  const circ = 2 * Math.PI * r;
  const off = circ - (dim.score / 100) * circ;

  return (
    <motion.div
      initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: index * 0.1 }}
      className={`bg-card border rounded-2xl overflow-hidden transition-all cursor-pointer bg-secondary
                  ${expanded ? dc.border + ' shadow-md scale-[1.02] z-10' : 'border-border/60 hover:border-border hover:shadow-sm'}`}
      onClick={onToggle}
    >
      <div className="p-5">
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-4">
            <div className="relative w-16 h-16 flex-shrink-0">
              <svg className="w-16 h-16 -rotate-90" viewBox="0 0 64 64">
                <circle cx="32" cy="32" r={r} fill="none" stroke="hsl(var(--muted))" strokeWidth="5" />
                <motion.circle cx="32" cy="32" r={r} fill="none" stroke={dc.ring} strokeWidth="5" strokeLinecap="round" strokeDasharray={circ} initial={{ strokeDashoffset: circ }} animate={{ strokeDashoffset: off }} transition={{ duration: 1.5, delay: index * 0.1 + 0.3 }} />
              </svg>
              <div className="absolute inset-0 flex items-center justify-center">
                <span className="text-sm font-bold font-display" style={{ color: dc.ring }}>{dim.score}</span>
              </div>
            </div>
            <div>
              <p className="font-bold text-base text-ink flex items-center gap-1.5"><DimIcon id={dim.id} /> {dim.name}</p>
              <span className={`inline-block mt-1.5 px-2 py-0.5 rounded text-[10px] font-black tracking-wide uppercase shadow-sm ${GRADE_COLORS[dim.grade]}`}>
                Grade {dim.grade}
              </span>
            </div>
          </div>
          <ChevronRight className={`w-5 h-5 text-ink-light transition-transform ${expanded ? 'rotate-90 text-ink' : ''}`} />
        </div>
        <p className="text-[13px] text-ink-light mt-4 font-medium leading-relaxed">{dim.description}</p>
        <div className="mt-4 space-y-2">
          {dim.sub_scores.slice(0, expanded ? undefined : 2).map((sub: any, i: number) => (
            <div key={i}>
              <div className="flex justify-between text-[11px] font-semibold text-ink-light mb-1 uppercase tracking-wide">
                <span>{sub.label}</span>
                <span>{sub.score}/{sub.max}</span>
              </div>
              <div className="w-full h-1.5 bg-muted rounded-full overflow-hidden">
                <motion.div className="h-full rounded-full" style={{ backgroundColor: dc.ring }} initial={{ width: 0 }} animate={{ width: `${sub.max > 0 ? (sub.score / sub.max) * 100 : 0}%` }} transition={{ duration: 1, delay: index * 0.1 + i * 0.1 }} />
              </div>
            </div>
          ))}
        </div>
      </div>

      <AnimatePresence>
        {expanded && (
          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.3 }} className="border-t border-border/50 bg-secondary">
            <div className="p-5 space-y-5">
              <div className="space-y-2.5">
                <p className="text-[10px] font-bold text-ink-light uppercase tracking-widest">Findings</p>
                {dim.findings.map((f: any, i: number) => (
                  <div key={i} className={`flex items-start gap-2.5 text-xs p-3 rounded-xl font-medium border
                    ${f.type === 'positive' ? 'bg-success/10 text-success border-success/20' :
                      f.type === 'negative' ? 'bg-primary/10 text-accent-text border-primary/20' :
                      f.type === 'warning' ? 'bg-primary/10 text-accent-text border-primary/20' :
                      'bg-muted/50 text-ink border-border/50'}`}>
                    <span>{f.text}</span>
                  </div>
                ))}
              </div>
              {dim.recommendations.length > 0 && (
                <div className="space-y-2.5">
                  <p className="text-[10px] font-bold text-ink-light uppercase tracking-widest mt-2">Recommended Actions</p>
                  {dim.recommendations.map((rec: any, i: number) => {
                    const prioColors = {
                      critical: 'border-primary/30 bg-primary/5',
                      high: 'border-primary/30 bg-primary/5',
                      medium: 'border-primary/30 bg-primary/5',
                    };
                    const prioBadge = {
                      critical: 'bg-primary',
                      high: 'bg-primary',
                      medium: 'bg-primary',
                    };
                    return (
                      <div key={i} className={`border rounded-xl p-3.5 shadow-sm ${prioColors[rec.priority as keyof typeof prioColors]}`}>
                        <span className={`inline-block mb-2 px-1.5 py-0.5 rounded text-[9px] font-bold text-[#171914] uppercase tracking-wider ${prioBadge[rec.priority as keyof typeof prioBadge]}`}>
                          {rec.priority}
                        </span>
                        <p className="text-[13px] text-ink font-bold">{rec.action}</p>
                        <p className="text-xs text-ink-light mt-1 font-medium">{rec.impact}</p>
                        {rec.estimated_benefit && <p className="text-[11px] text-success font-bold mt-1.5 bg-success/10 px-2 py-1 rounded inline-block">💡 {rec.estimated_benefit}</p>}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}

// ═══════════════════════════════════════════════
// RADAR CHART
// ═══════════════════════════════════════════════

function RadarChart({ dimensions }: { dimensions: any[] }) {
  const cx = 150, cy = 150, maxR = 110;
  const n = dimensions.length;
  const getPoint = (index: number, value: number) => {
    const angle = (Math.PI * 2 * index) / n - Math.PI / 2;
    const r = (value / 100) * maxR;
    return { x: cx + Math.cos(angle) * r, y: cy + Math.sin(angle) * r };
  };
  const polygonPoints = dimensions.map((d, i) => `${getPoint(i, d.score).x},${getPoint(i, d.score).y}`).join(' ');

  return (
    <div className="bg-card border border-border/50 rounded-2xl p-6 shadow-sm flex flex-col items-center">
      <h3 className="text-base font-bold font-display w-full mb-4 flex items-center gap-2 text-ink">
        <Activity className="w-5 h-5 text-accent-text" /> Health Radar
      </h3>
      <svg viewBox="0 0 300 300" className="w-full max-w-[280px]">
        {[25, 50, 75, 100].map((level) => (
          <polygon key={level} points={dimensions.map((_, i) => `${getPoint(i, level).x},${getPoint(i, level).y}`).join(' ')} fill="none" stroke="hsl(var(--muted-foreground)/0.2)" strokeWidth="1" />
        ))}
        {dimensions.map((_, i) => <line key={i} x1={cx} y1={cy} x2={getPoint(i, 100).x} y2={getPoint(i, 100).y} stroke="hsl(var(--muted-foreground)/0.2)" strokeWidth="1" />)}
        <motion.polygon points={polygonPoints} fill="url(#radarFill)" stroke="var(--c-accent)" strokeWidth="2.5" strokeLinejoin="round" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 1, delay: 0.5 }} />
        {dimensions.map((d, i) => {
          const p = getPoint(i, d.score);
          const dc = DIMENSION_COLORS[d.color] || DIMENSION_COLORS.blue;
          return (
            <g key={i}>
              <motion.circle cx={p.x} cy={p.y} r="5" fill={dc.ring} stroke="hsl(var(--card))" strokeWidth="1.5" initial={{ r: 0 }} animate={{ r: 5 }} transition={{ delay: 0.5 + i * 0.1 }} />
              <text x={getPoint(i, 125).x} y={getPoint(i, 125).y} textAnchor="middle" dominantBaseline="middle" fill="hsl(var(--ink))" fontSize="10" fontWeight="600">{d.name.split(' ')[0]}</text>
            </g>
          );
        })}
        <defs>
          <linearGradient id="radarFill" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="var(--c-accent)" stopOpacity="0.3" />
            <stop offset="100%" stopColor="var(--c-accent)" stopOpacity="0.1" />
          </linearGradient>
        </defs>
      </svg>
    </div>
  );
}

// ═══════════════════════════════════════════════
// PRIORITY ACTIONS
// ═══════════════════════════════════════════════

function PriorityActions({ actions }: { actions: any[] }) {
  return (
    <div className="bg-card border border-border/50 rounded-2xl p-6 shadow-sm h-full">
      <h3 className="text-base font-bold font-display mb-6 flex items-center gap-2 text-ink">
        <Zap className="w-5 h-5 text-accent-text fill-primary" /> Priority Actions <span className="text-xs px-2 py-0.5 bg-muted rounded-full text-ink-light ml-2">{actions.length}</span>
      </h3>
      <div className="space-y-3">
        {actions.map((action, i) => {
          const isCritical = action.priority === 'critical';
          const isHigh = action.priority === 'high';
          const ringColor = isCritical ? 'border-primary/40 bg-primary/5' : (isHigh ? 'border-primary/40 bg-primary/5' : 'border-border/50 bg-secondary');
          const badgeBg = isCritical ? 'bg-primary' : (isHigh ? 'bg-primary' : 'bg-primary');
          const icon = isCritical ? <XCircle className="w-5 h-5 text-accent-text" /> : (isHigh ? <AlertTriangle className="w-5 h-5 text-accent-text" /> : <CheckCircle2 className="w-5 h-5 text-accent-text" />);

          return (
            <motion.div key={i} initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.1 }} className={`flex items-start gap-4 p-4 rounded-xl border ${ringColor}`}>
              <div className="mt-1 bg-card rounded-full p-1 shadow-sm">{icon}</div>
              <div className="flex-1">
                <span className={`inline-block mb-1.5 px-2 py-0.5 rounded text-[9px] font-bold text-[#171914] uppercase tracking-widest ${badgeBg}`}>{action.priority}</span>
                <p className="text-[15px] font-bold text-ink leading-tight">{action.action}</p>
                <p className="text-[13px] text-ink-light mt-1 font-medium">{action.impact}</p>
              </div>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════
// PEER COMPARISON & SCORE TREND
// ═══════════════════════════════════════════════



// ═══════════════════════════════════════════════
// SKELETON
// ═══════════════════════════════════════════════
function ScoreLoadingSkeleton() {
  return (
    <div className="min-h-screen bg-background p-8">
      <div className="max-w-[1200px] mx-auto space-y-6">
        <div className="h-48 bg-muted/50 rounded-3xl animate-pulse" />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {[...Array(6)].map((_, i) => <div key={i} className="h-48 bg-muted/50 rounded-2xl animate-pulse" />)}
        </div>
      </div>
    </div>
  );
}
