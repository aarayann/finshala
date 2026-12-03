// "How it works" and the profile timeline: shared by the landing page and /how-it-works.
import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, ArrowUpRight, Asterisk, Minus, Plus } from "lucide-react";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { ONBOARDING_PATH } from "@/lib/features";

export const section = "py-20 md:py-28";

/** Two-line display headline: the second line carries the accent. */
export function Headline({ id, top, bottom, as: Tag = "h2", className = "" }: { id?: string; top: string; bottom: string; as?: "h1" | "h2"; className?: string }) {
  return (
    <Tag id={id} data-split className={Tag === "h1" ? `display-1 ${className}` : `section-title ${className}`}>
      {top}
      <br />
      <span className="accent-text">{bottom}</span>
    </Tag>
  );
}

// ─────────────────────────── HOW IT WORKS ───────────────────────────
const STEPS = [
  { title: "Choose", line: "Pick the tool you need.", body: "FIRE planning, your Money Health Score, the Tax Wizard or AI Shala. Each one asks for the same profile, so you only fill it in once." },
  { title: "Fill in", line: "Eight short steps.", body: "Income, savings, loans, insurance, tax and goals. Your answers save as you type, so you can leave and come back." },
  { title: "Read", line: "Results from your numbers.", body: "The tool you picked opens with figures calculated from your profile, not generic rules of thumb." },
  { title: "Act", line: "Work through the plan.", body: "Follow the prioritised actions and download a PDF report to keep or share with an advisor." },
];

export function HowItWorks() {
  return (
    <section id="how-it-works" aria-labelledby="how-heading" className={`scroll-mt-24 border-t border-border ${section}`}>
      <div className="wrap grid gap-14 lg:grid-cols-2 lg:gap-16">
        <div>
          <span className="eyebrow">How Finshala works</span>
          <Headline id="how-heading" top="Advice built" bottom="on your numbers." className="mt-6" />
          <p className="lede mt-6">Generic advice says "invest in ELSS". Finshala looks at your salary, loans and goals first, then tells you what to do next.</p>
          <Asterisk data-spin className="mt-14 h-24 w-24 text-primary" strokeWidth={1.25} aria-hidden="true" />
          <ul data-reveal-stagger className="mt-8 space-y-2 font-mono text-[13px] text-muted-foreground">
            <li>A retirement date.</li>
            <li>A health score out of 900.</li>
            <li>The cheaper tax regime.</li>
          </ul>
        </div>
        <Accordion data-reveal-stagger type="single" collapsible defaultValue="step-0" className="rule-rows self-start">
          {STEPS.map((s, i) => (
            <AccordionItem key={s.title} value={`step-${i}`} className="border-b-0">
              <AccordionTrigger className="group gap-6 py-5 hover:no-underline [&>svg.lucide-chevron-down]:hidden">
                <span className="flex items-baseline gap-6">
                  <span className="font-mono text-xs text-muted-foreground">0{i + 1}</span>
                  <span className="font-display text-[clamp(32px,3vw,44px)] font-extrabold uppercase leading-none tracking-[-0.01em] group-data-[state=open]:text-accent-text">{s.title}</span>
                </span>
                <Plus className="h-5 w-5 shrink-0 group-data-[state=open]:hidden" aria-hidden="true" />
                <Minus className="hidden h-5 w-5 shrink-0 text-accent-text group-data-[state=open]:block" aria-hidden="true" />
              </AccordionTrigger>
              <AccordionContent className="pb-6 pl-[calc(1.5rem+1.25rem)]">
                <p className="text-lg">{s.line}</p>
                <p className="mt-2 text-muted-foreground">{s.body}</p>
              </AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </div>
    </section>
  );
}

// ─────────────────────────── PROFILE TIMELINE ───────────────────────────
const PROFILE_STEPS = [
  { name: "About you", detail: "Name, date of birth, family and job type." },
  { name: "Income and expenses", detail: "Annual salary and what you spend each month." },
  { name: "Savings and investments", detail: "Emergency fund, EPF and NPS, mutual funds, stocks, FDs and gold." },
  { name: "Loans", detail: "EMIs and months left on home, car, personal, education and card loans." },
  { name: "Insurance", detail: "Life, health and critical-illness cover." },
  { name: "Tax details", detail: "Basic pay, HRA, rent, 80C, 80D, NPS and home-loan interest." },
  { name: "Goals and risk", detail: "Life goals with amounts and dates, and your risk appetite." },
  { name: "FIRE preferences", detail: "Lean, Regular or Fat FIRE, target ages and withdrawal rates." },
];

export function ProfileTimeline() {
  const [active, setActive] = useState(0);
  return (
    <section aria-labelledby="profile-heading" className={`border-t border-border ${section}`}>
      <div className="wrap">
        <span className="eyebrow">The financial profile</span>
        <Headline id="profile-heading" top="Fill it once." bottom="Use it everywhere." className="mt-6" />
        <p className="lede mt-6">Eight steps, about five minutes. Every tool reads the same answers, so your plan, score and tax advice always agree.</p>

        <ol data-reveal-stagger className="mt-14 grid grid-cols-2 gap-y-8 sm:grid-cols-4 lg:grid-cols-8">
          {PROFILE_STEPS.map((s, i) => (
            <li key={s.name} className="relative pr-4">
              {i < PROFILE_STEPS.length - 1 && <span aria-hidden="true" data-rule className="absolute left-11 right-0 top-[22px] hidden h-px bg-border lg:block" />}
              <button onClick={() => setActive(i)} aria-pressed={active === i} className="flex flex-col items-start gap-4 text-left">
                <span className="num-box relative bg-background" data-active={active === i}>0{i + 1}</span>
                <span className="text-sm font-semibold">{s.name}</span>
              </button>
            </li>
          ))}
        </ol>

        <div className="mt-10 flex flex-col gap-4 bg-card px-6 py-6 sm:flex-row sm:items-center sm:gap-10 md:px-8" aria-live="polite">
          <ArrowRight className="h-6 w-6 shrink-0 text-primary" aria-hidden="true" />
          <p className="text-lg sm:w-56 sm:shrink-0">{PROFILE_STEPS[active].name}</p>
          <p className="text-muted-foreground">{PROFILE_STEPS[active].detail}</p>
        </div>
        <Link to={ONBOARDING_PATH} className="btn-primary mt-10">Start my profile <ArrowUpRight aria-hidden="true" /></Link>
      </div>
    </section>
  );
}

