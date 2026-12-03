// ═══════════════════════════════════════════════
// REQUIRE PROFILE — form-first gate for feature routes.
// If the financial profile isn't complete, send the user to the existing
// onboarding form and bring them back to this feature after they submit.
// ═══════════════════════════════════════════════

import { Navigate, useLocation } from "react-router-dom";
import { Loader2 } from "lucide-react";
import { useUserProfile } from "@/hooks/useUserProfile";
import { onboardingFor } from "@/lib/features";

export default function RequireProfile({ children }: { children: React.ReactNode }) {
  const { hasProfile, checking } = useUserProfile();
  const location = useLocation();

  if (hasProfile) return <>{children}</>;

  if (checking) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background" role="status" aria-live="polite">
        <Loader2 className="w-6 h-6 animate-spin text-brand-strong" aria-hidden="true" />
        <span className="sr-only">Checking your financial profile…</span>
      </div>
    );
  }

  return <Navigate to={onboardingFor(location.pathname)} replace />;
}
