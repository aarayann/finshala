// ═══════════════════════════════════════════════
// FEATURE REGISTRY — one definition of every product feature.
// Used by the landing page, navbar, footer and the form-first gate,
// so names, routes and copy never drift apart.
// ═══════════════════════════════════════════════

import type { ComponentType, SVGProps } from "react";
import { AiMark, FireMark, HealthMark, TaxMark } from "@/components/brand/Brand";

export type FeatureId = "fire" | "health" | "tax" | "ai-shala";

export interface Feature {
  id: FeatureId;
  name: string;
  path: string;
  /** The tool's brand mark (inherits currentColor) */
  icon: ComponentType<SVGProps<SVGSVGElement>>;
  /** One accent for every tool: the brand orange */
  accent: string;
  tagline: string;
  description: string;
  highlights: string[];
  /** What the user walks away with */
  output: string;
}

export const FEATURES: Feature[] = [
  {
    id: "fire",
    name: "FIRE Path Planner",
    path: "/fire-dashboard",
    icon: FireMark,
    accent: "#f96835",
    tagline: "Know exactly when you can stop working.",
    description:
      "Lean, Regular and Fat FIRE roadmaps built from your real income, expenses and investments, with the SIP you need, your retirement age and a year-by-year glide path.",
    highlights: [
      "Three FIRE variants side by side",
      "Required monthly SIP and FIRE age",
      "Goal, insurance and tax roadmap tabs",
      "Downloadable PDF report",
    ],
    output: "Personal FIRE roadmap + PDF",
  },
  {
    id: "health",
    name: "Money Health Score",
    path: "/money-health",
    icon: HealthMark,
    accent: "#f96835",
    tagline: "A credit-score style check-up for your whole financial life.",
    description:
      "A 900-point score across six dimensions — emergency fund, insurance, debt, investments, retirement and tax efficiency — with the specific actions that move it up.",
    highlights: [
      "Score out of 900 with grade",
      "Six-dimension breakdown and radar",
      "Prioritised action plan",
      "Explained, dimension-by-dimension",
    ],
    output: "Health score + action plan",
  },
  {
    id: "tax",
    name: "Tax Wizard",
    path: "/tax-wizard",
    icon: TaxMark,
    accent: "#f96835",
    tagline: "Old vs New regime, settled with your actual numbers.",
    description:
      "Compares both FY 2025-26 regimes on your salary, finds deductions you're missing, and reads your Form 16 PDF (including password-protected ones) to analyse it directly.",
    highlights: [
      "Regime comparison with slab breakdown",
      "Missed deductions (80C, 80D, NPS, HRA)",
      "Form 16 PDF upload",
      "Ask-a-tax-question AI chat",
    ],
    output: "Regime verdict + savings plan",
  },
  {
    id: "ai-shala",
    name: "AI Shala",
    path: "/ai-shala",
    icon: AiMark,
    accent: "#f96835",
    tagline: "Five AI agents analyse your finances and explain their reasoning.",
    description:
      "A multi-agent pipeline — tax, explainability, FIRE, stress-test and generative UI agents — that explains your score factor by factor and stress-tests your corpus against market crises.",
    highlights: [
      "SHAP-style score explanation",
      "Monte Carlo stress tests",
      "Dynamically assembled dashboard",
      "Choose quick, stress or full analysis",
    ],
    output: "Explained, stress-tested insights",
  },
];

export const featureById = (id: string | null | undefined) => FEATURES.find((f) => f.id === id);

/** Only allow redirects to known feature routes (prevents open redirects via ?next=). */
export const featureByPath = (path: string | null | undefined) =>
  FEATURES.find((f) => f.path === path);

export const ONBOARDING_PATH = "/fire-onboarding";

/** Routes the onboarding form may return to after saving (an allowlist, so ?next= can't open-redirect). */
const RETURN_TARGETS: { path: string; label: string }[] = [
  ...FEATURES.map((f) => ({ path: f.path, label: f.name })),
  { path: "/account", label: "your account" },
];

/** Resolve ?next= to an allowed route; anything else falls back to the FIRE planner. */
export const resolveNext = (path: string | null | undefined) =>
  RETURN_TARGETS.find((t) => t.path === path) ?? { path: "/fire-dashboard", label: "FIRE Path Planner" };

/** Route to the existing onboarding form, remembering where to go afterwards. */
export const onboardingFor = (target: Feature | string) =>
  `${ONBOARDING_PATH}?next=${encodeURIComponent(typeof target === "string" ? target : target.path)}`;

/** Routes that require a signed-in user. Everything else (landing, How it works, auth pages) is public. */
export const PRIVATE_PATHS = ["/dashboard", "/account", ONBOARDING_PATH, ...FEATURES.map((f) => f.path)];

/** Where to send someone after login: only our own private routes (no open redirects), else the dashboard. */
export const safeNext = (next: string | null | undefined): string => {
  if (!next || !next.startsWith("/") || next.startsWith("//")) return "/dashboard";
  const path = next.split(/[?#]/)[0];
  return PRIVATE_PATHS.includes(path) ? next : "/dashboard";
};

/** Login URL that returns to `path` afterwards. */
export const loginFor = (path: string) => `/login?next=${encodeURIComponent(path)}`;
