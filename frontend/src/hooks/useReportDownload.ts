// ═══════════════════════════════════════════════
// REPORT DOWNLOAD — FIRE / Tax / Health PDFs.
// Dashboards pass the result already on screen; the Account page lets the
// hook compute it from the saved profile. Engines take the raw profile shape.
// ═══════════════════════════════════════════════

import { useState, useCallback } from "react";
import { toast } from "sonner";
import { useUserProfile } from "@/hooks/useUserProfile";
import { computeHealthScore } from "@/services/health-score-api";

export type ReportType = "fire" | "tax" | "health";

const REPORT_NAMES: Record<ReportType, string> = {
  fire: "FIRE report",
  tax: "Tax report",
  health: "Money Health report",
};

export function useReportDownload() {
  const { profile } = useUserProfile();
  const [generating, setGenerating] = useState<ReportType | null>(null);

  const download = useCallback(
    async (type: ReportType, precomputed?: unknown) => {
      if (!precomputed && !profile?.profile_completed_at) {
        toast.error("Complete your financial profile first", { description: "Reports are generated from your profile." });
        return false;
      }
      setGenerating(type);
      try {
        const pdf = await import("@/services/pdf-generator");
        // eslint-disable-next-line @typescript-eslint/no-explicit-any -- engines accept the raw onboarding profile
        const raw = profile as any;

        if (type === "fire") {
          const plan = precomputed ?? (await new (await import("@/services/fire-engine")).FIREEngine({ ...raw }).generatePlanAsync());
          await pdf.generateFirePDF(plan);
        } else if (type === "tax") {
          let result = precomputed;
          if (!result) {
            const { TaxWizardEngine, buildForm16FromProfile } = await import("@/services/tax-wizard-engine");
            result = new TaxWizardEngine(buildForm16FromProfile(raw), raw).analyze();
          }
          await pdf.generateTaxPDF(result);
        } else {
          await pdf.generateHealthPDF(precomputed ?? (await computeHealthScore(raw)).result);
        }
        toast.success(`${REPORT_NAMES[type]} downloaded`);
        return true;
      } catch (err: unknown) {
        toast.error(`Couldn't generate the ${REPORT_NAMES[type]}`, {
          description: err instanceof Error ? err.message : "Please try again.",
        });
        return false;
      } finally {
        setGenerating(null);
      }
    },
    [profile],
  );

  return { download, generating };
}
