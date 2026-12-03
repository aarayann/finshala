// "Open my dashboard": the Money Health dashboard once the profile exists, otherwise the profile form.
import { Navigate } from "react-router-dom";
import { Loader2 } from "lucide-react";
import { useUserProfile } from "@/hooks/useUserProfile";
import { onboardingFor } from "@/lib/features";

export default function DashboardRedirect() {
  const { hasProfile, checking } = useUserProfile();
  if (checking && !hasProfile) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background" role="status">
        <Loader2 className="h-6 w-6 animate-spin text-accent-text" aria-hidden="true" />
        <span className="sr-only">Loading your dashboard…</span>
      </div>
    );
  }
  return <Navigate to={hasProfile ? "/money-health" : onboardingFor("/money-health")} replace />;
}
