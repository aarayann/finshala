// Live product UI for the hero: the real Tax Wizard engine, run on two inputs.
import { useId, useMemo, useState } from "react";
import { REGIME_COLORS, inr } from "@/lib/format";
import { TaxWizardEngine, buildForm16FromProfile, type TaxProfile } from "@/services/tax-wizard-engine";

function compute(salary: number, deductions80c: number) {
  const profile: TaxProfile = {
    full_name: "You",
    gross_annual_income: salary,
    current_tax_regime: "new",
    tax_basic_salary: Math.round(salary * 0.4),
    tax_hra_received: 0,
    tax_rent_paid: 0,
    tax_is_metro_city: false,
    tax_80c_investments: deductions80c,
    tax_80d_medical: 0,
    tax_nps_80ccd_1b: 0,
    tax_home_loan_interest: 0,
  };
  const r = new TaxWizardEngine(buildForm16FromProfile(profile), profile).analyze();
  return { old: r.old_regime.total_tax, new: r.new_regime.total_tax, best: r.recommended_regime };
}

export default function HeroTaxCheck() {
  const [salary, setSalary] = useState(1500000);
  const [c80, setC80] = useState(150000);
  const salaryId = useId();
  const c80Id = useId();
  const result = useMemo(() => compute(salary, c80), [salary, c80]);
  const max = Math.max(result.old, result.new, 1);
  const saving = Math.abs(result.old - result.new);

  return (
    <div className="app-frame" aria-label="Tax regime check">
      <div className="flex items-center justify-between border-b border-border px-5 py-3">
        <span className="eyebrow">Tax Wizard · FY 2025-26</span>
        <span className="meta inline-flex items-center gap-2"><span className="h-1.5 w-1.5 rounded-full bg-success" aria-hidden="true" />Live</span>
      </div>

      <div className="space-y-4 p-5 md:p-6">
        {[
          { id: salaryId, label: "Annual salary", value: salary, set: setSalary, min: 500000, max: 5000000, step: 50000 },
          { id: c80Id, label: "80C investments", value: c80, set: setC80, min: 0, max: 150000, step: 10000 },
        ].map((f) => (
          <div key={f.label}>
            <div className="flex items-baseline justify-between">
              <label htmlFor={f.id} className="text-sm font-medium">{f.label}</label>
              <output htmlFor={f.id} className="font-mono text-sm">{inr(f.value)}</output>
            </div>
            <input id={f.id} type="range" min={f.min} max={f.max} step={f.step} value={f.value}
              onChange={(e) => f.set(Number(e.target.value))} className="range mt-1 w-full" />
          </div>
        ))}

        {/* Two-bar comparison: direct-labelled, so identity is never colour alone */}
        <dl className="space-y-3 border-t border-border pt-4" aria-live="polite">
          {(["old", "new"] as const).map((k) => (
            <div key={k}>
              <div className="flex items-baseline justify-between text-sm">
                <dt className="text-muted-foreground">{k === "old" ? "Old regime" : "New regime"}</dt>
                <dd className="font-mono">{inr(result[k])}</dd>
              </div>
              <div className="mt-1.5 h-2.5 w-full bg-secondary" aria-hidden="true">
                <div className="h-full transition-[width] duration-300"
                  style={{ width: `${Math.max((result[k] / max) * 100, result[k] > 0 ? 2 : 0)}%`, background: REGIME_COLORS[k] }} />
              </div>
            </div>
          ))}
        </dl>

        <div className="flex items-baseline justify-between gap-4 border border-border bg-background px-4 py-3">
          <span className="text-sm">{saving < 1 ? "Both regimes cost the same" : <><strong className="font-semibold">{result.best === "new" ? "New" : "Old"} regime</strong> saves you</>}</span>
          {saving >= 1 && <span className="font-display text-3xl font-extrabold text-accent-text">{inr(saving)}</span>}
        </div>

        <p className="text-xs text-muted-foreground">Assumes basic pay at 40% of salary with no HRA, 80D or NPS. The full Tax Wizard uses your real details or Form 16.</p>
      </div>
    </div>
  );
}
