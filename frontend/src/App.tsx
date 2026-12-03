import { lazy, Suspense, useEffect } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Route, Routes, useLocation, useNavigationType } from "react-router-dom";
import RouteErrorBoundary from "@/components/RouteErrorBoundary";
import { MotionConfig } from "framer-motion";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthProvider } from "@/hooks/useAuth";
import Disclaimer from "@/components/Disclaimer";
import PulsingCircle from "@/components/ui/PulsingCircle";
import RequireProfile from "@/components/RequireProfile";
import RequireAuth from "@/components/RequireAuth";
import { ThemeProvider } from "@/hooks/useTheme";
import Index from "./pages/Index.tsx";

import NotFound from "./pages/NotFound.tsx";

// Route-level code splitting: the landing page doesn't pay for dashboards/charts.
const Account = lazy(() => import("./pages/Account.tsx"));
const FireDashboard = lazy(() => import("./pages/FireDashboard.tsx"));
const FIREOnboardingPage = lazy(() => import("./pages/FIREOnboardingPage.tsx"));
const MoneyHealthPage = lazy(() => import("./pages/MoneyHealthPage.tsx"));
const TaxWizardPage = lazy(() => import("./pages/TaxWizardPage.tsx"));
const AiShalaPage = lazy(() => import("./pages/AiShalaPage.tsx"));
const AuthPage = lazy(() => import("./pages/AuthPage.tsx"));
const HowItWorksPage = lazy(() => import("./pages/HowItWorksPage.tsx"));
const DashboardRedirect = lazy(() => import("./pages/DashboardRedirect.tsx"));

const PageFallback = () => (
  <div className="min-h-screen bg-background flex items-center justify-center" role="status" aria-live="polite">
    <span className="h-8 w-8 rounded-full border-2 border-border border-t-foreground animate-spin" aria-hidden="true" />
    <span className="sr-only">Loading…</span>
  </div>
);

const queryClient = new QueryClient();

/** Scroll to top on navigation, or to the #hash target when one is given. */
function ScrollManager() {
  const { pathname, hash } = useLocation();
  const navType = useNavigationType();
  useEffect(() => {
    if (navType === "POP") return; // back/forward: let the browser restore the position
    if (hash) {
      const el = document.getElementById(hash.slice(1));
      if (el) {
        el.scrollIntoView();
        return;
      }
    }
    window.scrollTo(0, 0);
  }, [pathname, hash, navType]);
  return null;
}

/** Signed-in only. */
const authed = (page: React.ReactNode) => <RequireAuth>{page}</RequireAuth>;
/** Signed-in AND financial profile completed (the tools calculate from it). */
const gated = (page: React.ReactNode) => <RequireAuth><RequireProfile>{page}</RequireProfile></RequireAuth>;

const App = () => (
  <QueryClientProvider client={queryClient}>
    <ThemeProvider>
    <AuthProvider>
      <TooltipProvider>
        <MotionConfig reducedMotion="user">
          <Toaster />
          <Sonner position="top-center" richColors />
          <BrowserRouter>
            <ScrollManager />
            <div className="flex flex-col min-h-screen relative">
              <div className="flex-1">
                <RouteErrorBoundary>
                <Suspense fallback={<PageFallback />}>
                <Routes>
                  {/* Public */}
                  <Route path="/" element={<Index />} />
                  <Route path="/how-it-works" element={<HowItWorksPage />} />
                  <Route path="/login" element={<AuthPage mode="login" />} />
                  <Route path="/signup" element={<AuthPage mode="signup" />} />

                  {/* Private */}
                  <Route path="/dashboard" element={authed(<DashboardRedirect />)} />
                  <Route path="/account" element={authed(<Account />)} />
                  <Route path="/fire-onboarding" element={authed(<FIREOnboardingPage />)} />
                  {/* Tools: signed in + profile completed */}
                  <Route path="/fire-dashboard" element={gated(<FireDashboard />)} />
                  <Route path="/money-health" element={gated(<MoneyHealthPage />)} />
                  <Route path="/tax-wizard" element={gated(<TaxWizardPage />)} />
                  <Route path="/ai-shala" element={gated(<AiShalaPage />)} />
                  {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
                  <Route path="*" element={<NotFound />} />
                </Routes>
                </Suspense>
                </RouteErrorBoundary>
              </div>
              <Disclaimer />

              {/* Global Component */}
              <PulsingCircle />
            </div>
          </BrowserRouter>
        </MotionConfig>
      </TooltipProvider>
    </AuthProvider>
    </ThemeProvider>
  </QueryClientProvider>
);

export default App;
