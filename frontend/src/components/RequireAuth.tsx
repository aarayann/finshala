// Route guard: private pages need a signed-in Supabase session.
// (The API enforces the same rule server-side; this just routes people to the login page.)
import { Navigate, useLocation } from "react-router-dom";
import { Loader2 } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { loginFor } from "@/lib/features";

export default function RequireAuth({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background" role="status" aria-live="polite">
        <Loader2 className="h-6 w-6 animate-spin text-accent-text" aria-hidden="true" />
        <span className="sr-only">Checking your session…</span>
      </div>
    );
  }
  if (!user) return <Navigate to={loginFor(location.pathname + location.search)} replace />;
  return <>{children}</>;
}
