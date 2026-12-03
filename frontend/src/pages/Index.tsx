import { lazy, Suspense, useRef, useState } from "react";
import { useScrollAnimations } from "@/hooks/useScrollAnimations";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { ArrowRight, ArrowUpRight, Asterisk, Cloud, FileDown, FileText, MessageCircle, Minus, Plus } from "lucide-react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import HeroTaxCheck from "@/components/landing/HeroTaxCheck";
import { Headline, HowItWorks, ProfileTimeline, section } from "@/components/landing/HowItWorks";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { useUserProfile } from "@/hooks/useUserProfile";
import { useAuth } from "@/hooks/useAuth";
import { FEATURES, ONBOARDING_PATH, featureById, type FeatureId } from "@/lib/features";
import { openChat } from "@/lib/chat-events";

import tourFire from "@/assets/tour/fire.jpg";
import tourHealth from "@/assets/tour/health.jpg";
import tourTax from "@/assets/tour/tax.jpg";
import tourAi from "@/assets/tour/ai-shala.jpg";

// FIRE + health engines load with the tool cards, not with the first screen
const FeatureBento = lazy(() => import("@/components/landing/FeatureBento"));

const TOUR_IMAGES: Record<FeatureId, string> = { fire: tourFire, health: tourHealth, tax: tourTax, "ai-shala": tourAi };


// ───────────────────────────── HERO ─────────────────────────────
function Hero() {
  const { hasProfile } = useUserProfile();
  const { user } = useAuth();
  const cta = !user ? { to: "/signup", label: "Create my free account" }
    : hasProfile ? { to: "/dashboard", label: "Open my dashboard" }
    : { to: ONBOARDING_PATH, label: "Build my financial profile" };
  return (
    <section data-hero className="relative overflow-hidden border-b border-border">
      <div aria-hidden="true" data-parallax="0.12" className="hero-grid" />
      <div aria-hidden="true" className="hero-glow" />
      <div className="wrap flex justify-between border-b border-border py-5">
        <span className="eyebrow">Financial planning for salaried India</span>
        <span className="eyebrow inline-flex items-center gap-2">FY 2025-26 tax rules <Asterisk className="h-3.5 w-3.5 text-accent-text" aria-hidden="true" /></span>
      </div>
      <div className="wrap relative grid min-h-[calc(100svh-91px-61px)] items-center gap-12 py-12 lg:grid-cols-[1.15fr_1fr] lg:gap-16">
        <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, ease: "easeOut" }}>
          <Headline as="h1" top="Your money." bottom="Planned properly." />
          <div className="mt-8 space-y-1 text-[clamp(20px,1.8vw,26px)] leading-snug">
            <p>Retire on your own terms.</p>
            <p>Pay the right tax.</p>
            <p className="font-semibold">Know where you stand.</p>
          </div>
          <div className="mt-10 flex flex-col gap-4 sm:flex-row sm:items-center">
            <Link to={cta.to} className="btn-primary">
              {cta.label} <ArrowUpRight aria-hidden="true" />
            </Link>
            <a href="#features" className="text-link">See the four tools <ArrowRight className="h-4 w-4" aria-hidden="true" /></a>
          </div>
        </motion.div>
        <motion.div data-parallax="-0.04" initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8, delay: 0.25, ease: [0.16, 1, 0.3, 1] }}>
          <HeroTaxCheck />
        </motion.div>
      </div>
      <div className="wrap flex flex-col gap-2 border-t border-border py-5 sm:flex-row sm:justify-between">
        <span className="eyebrow">Free · about 5 minutes · saved as you type</span>
        <a href="#how-it-works" className="eyebrow inline-flex items-center gap-2 hover:text-accent-text">How Finshala works <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" /></a>
      </div>
    </section>
  );
}

// ─────────────────────────── STAT STRIP ───────────────────────────
const STATS: { value: string; label: string; count?: { n: number; prefix?: string; suffix?: string } }[] = [
  { value: "150M+", label: "Retail investors in India", count: { n: 150, suffix: "M+" } },
  { value: "₹15–50K", label: "A year for a personal advisor" },
  { value: "~40M", label: "People on the wrong tax regime", count: { n: 40, prefix: "~", suffix: "M" } },
  { value: "₹25–60K", label: "Average yearly overpayment" },
];

function StatStrip() {
  return (
    <section aria-label="Why Finshala exists" className="wrap pt-16">
      <p data-reveal className="lede">Advice in India is either too expensive or too generic. Finshala gives everyone analysis built on their own numbers.</p>
      <dl data-reveal-stagger className="mt-10 grid grid-cols-2 border-y border-border lg:grid-cols-4">
        {STATS.map((s, i) => (
          <div key={s.label} className={`flex min-w-0 flex-col items-start gap-2 py-7 lg:flex-row lg:items-center lg:gap-4 ${i % 2 ? "pl-5" : "pr-5"} lg:px-6 ${i ? "lg:border-l lg:border-border" : "lg:pl-0"} ${i % 2 ? "border-l border-border lg:border-l" : ""}`}>
            <dd className="whitespace-nowrap font-display text-[clamp(34px,3.4vw,58px)] font-extrabold leading-none tracking-[-0.02em]"
              data-count={s.count?.n} data-prefix={s.count?.prefix} data-suffix={s.count?.suffix}>{s.value}</dd>
            <dt className="meta text-foreground lg:max-w-[12ch]">{s.label}</dt>
          </div>
        ))}
      </dl>
    </section>
  );
}

// ─────────────────────────── TOOLS ───────────────────────────
function Features() {
  return (
    <section id="features" aria-labelledby="features-heading" className={`scroll-mt-24 ${section}`}>
      <div className="wrap">
        <span className="eyebrow">The four tools</span>
        <div className="mt-6 flex flex-col gap-8 md:flex-row md:items-end md:justify-between">
          <Headline id="features-heading" top="Four tools." bottom="One profile." />
          <div className="max-w-sm space-y-5">
            <p className="text-sm text-muted-foreground">Shown for a sample profile: ₹18 L salary, ₹50k monthly spend, one child. Yours will use your numbers.</p>
            <Link to={ONBOARDING_PATH} className="btn-secondary">Build my profile <ArrowUpRight aria-hidden="true" /></Link>
          </div>
        </div>
        <div className="mt-16">
          <Suspense fallback={<div className="min-h-[900px]" aria-hidden="true" />}>
            <FeatureBento />
          </Suspense>
        </div>
      </div>
    </section>
  );
}

// ─────────────────────────── PRODUCT TOUR ───────────────────────────
function ProductTour() {
  const [active, setActive] = useState<FeatureId>("fire");
  const feature = featureById(active)!;
  return (
    <section id="tour" aria-labelledby="tour-heading" className={`scroll-mt-24 bg-card ${section}`}>
      <div className="wrap">
        <span className="eyebrow">Inside the tools</span>
        <div className="mt-6 flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between">
          <Headline id="tour-heading" top="See inside" bottom="each tool first." />
          <div role="tablist" aria-label="Tool screenshots" className="flex flex-wrap gap-2">
            {FEATURES.map((f) => {
              const selected = f.id === active;
              return (
                <button key={f.id} role="tab" id={`tab-${f.id}`} aria-selected={selected} aria-controls={`panel-${f.id}`}
                  onClick={() => setActive(f.id)}
                  className={`inline-flex min-h-[44px] items-center gap-2 border px-4 text-xs font-semibold transition-colors ${
                    selected ? "border-primary bg-primary text-primary-foreground" : "border-border hover:border-foreground"
                  }`}>
                  <f.icon className="h-4 w-4" /> {f.name}
                </button>
              );
            })}
          </div>
        </div>
        <div data-reveal role="tabpanel" id={`panel-${feature.id}`} aria-labelledby={`tab-${feature.id}`} className="mt-12">
          <div className="border border-border">
            <img src={TOUR_IMAGES[feature.id]} alt={`The ${feature.name} page`} loading="lazy" decoding="async"
              width={1440} height={900} className="block aspect-[16/10] w-full object-cover object-top" />
          </div>
          <div className="mt-6 flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <p className="max-w-2xl text-muted-foreground">{feature.description}</p>
            <Link to={feature.path} className="text-link shrink-0">Open {feature.name} <ArrowUpRight className="h-4 w-4" aria-hidden="true" /></Link>
          </div>
        </div>
      </div>
    </section>
  );
}

// ─────────────────────────── EXTRAS ───────────────────────────
const EXTRAS = [
  { icon: FileText, title: "Form 16 reader", body: "Upload your Form 16 PDF, password-protected or not, and the Tax Wizard reads your real salary figures.", to: "/tax-wizard" },
  { icon: FileDown, title: "PDF reports", body: "Download FIRE, tax and health reports from each tool or from your account.", to: "/account" },
  { icon: MessageCircle, title: "Ask Finshala", body: "A finance assistant on every page for questions on tax sections, SIPs, NPS and insurance.", chat: true },
  { icon: Cloud, title: "Account sync", body: "Sign up to keep your profile in your account and continue on any device.", to: "/account" },
];

function PlatformExtras() {
  const { hasProfile } = useUserProfile();
  return (
    <section aria-labelledby="extras-heading" className={section}>
      <div className="wrap grid gap-14 lg:grid-cols-2">
        <div>
          <span className="eyebrow">Around the tools</span>
          <Headline id="extras-heading" top="Reports, Form 16" bottom="and a chat." className="mt-6" />
          <p className="lede mt-6">Read your Form 16, download reports, ask questions and pick up on any device.</p>
          <Link to={hasProfile ? "/account" : ONBOARDING_PATH} className="btn-primary mt-8">
            {hasProfile ? "Get my reports" : "Build my financial profile"} <ArrowUpRight aria-hidden="true" />
          </Link>
        </div>
        <ul data-reveal-stagger className="rule-rows self-start">
          {EXTRAS.map((e) => {
            const inner = (
              <>
                <e.icon className="mt-1 h-6 w-6 shrink-0 text-accent-text" strokeWidth={1.5} aria-hidden="true" />
                <span className="flex-1">
                  <span className="block text-xl">{e.title}</span>
                  <span className="mt-1 block text-sm text-muted-foreground">{e.body}</span>
                </span>
                <ArrowUpRight className="mt-1 h-5 w-5 shrink-0 opacity-60 transition-opacity group-hover:opacity-100" aria-hidden="true" />
              </>
            );
            const cls = "group flex w-full items-start gap-5 py-6 text-left";
            return (
              <li key={e.title}>
                {e.chat ? <button onClick={openChat} className={cls}>{inner}</button> : <Link to={e.to!} className={cls}>{inner}</Link>}
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}

// ─────────────────────────── FAQ ───────────────────────────
const FAQ = [
  { q: "Why do I fill in a form before using a tool?", a: "Every tool calculates from your own numbers rather than generic rules. You fill the profile in once and all four tools use it. You can edit it any time from a tool's page or the account menu." },
  { q: "How long does the profile take?", a: "About five minutes over eight short steps. It saves as you type, so you can leave and come back." },
  { q: "Where is my data stored?", a: "In your browser's local storage. If you sign in, it's also saved to your own Finshala account so it follows you across devices." },
  { q: "Which tax rules does the Tax Wizard use?", a: "FY 2025-26: new-regime slabs in ₹4 L steps with the 87A rebate up to ₹12 L of taxable income and a ₹75,000 standard deduction, plus the 80C, 80D and NPS limits under the old regime." },
  { q: "Is this financial advice?", a: "No. Finshala is an educational tool. Use it to understand your options, and consult a SEBI-registered advisor before making financial decisions." },
];

function Faq() {
  return (
    <section id="faq" aria-labelledby="faq-heading" className={`scroll-mt-24 border-t border-border ${section}`}>
      <div className="wrap grid gap-10 lg:grid-cols-2">
        <div>
          <span className="eyebrow">A few things worth knowing</span>
          <Headline id="faq-heading" top="Good" bottom="Questions." className="mt-6" />
        </div>
        <Accordion data-reveal-stagger type="single" collapsible className="rule-rows self-start">
          {FAQ.map((f, i) => (
            <AccordionItem key={f.q} value={`faq-${i}`} className="border-b-0">
              <AccordionTrigger className="group min-h-[70px] py-5 text-left text-[15px] font-semibold hover:no-underline [&>svg.lucide-chevron-down]:hidden">
                {f.q}
                <Plus className="h-5 w-5 shrink-0 group-data-[state=open]:hidden" aria-hidden="true" />
                <Minus className="hidden h-5 w-5 shrink-0 text-accent-text group-data-[state=open]:block" aria-hidden="true" />
              </AccordionTrigger>
              <AccordionContent className="pb-6 text-base leading-relaxed text-muted-foreground">{f.a}</AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </div>
    </section>
  );
}

const Index = () => {
  const root = useRef<HTMLDivElement>(null);
  useScrollAnimations(root);
  return (
  <div ref={root} className="min-h-screen bg-background">
    <Navbar />
    <main id="main-content">
      <Hero />
      <StatStrip />
      <Features />
      <HowItWorks />
      <ProfileTimeline />
      <ProductTour />
      <PlatformExtras />
      <Faq />
    </main>
    <Footer />
  </div>
  );
};

export default Index;
