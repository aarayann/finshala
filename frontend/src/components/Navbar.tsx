import { useEffect, useState } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import { ArrowUpRight, ChevronDown, LogOut, Menu, User, UserCog } from "lucide-react";
import ThemeToggle from "@/components/ThemeToggle";
import { Logo } from "@/components/brand/Brand";
import { useAuth } from "@/hooks/useAuth";
import { useUserProfile } from "@/hooks/useUserProfile";
import { FEATURES, ONBOARDING_PATH } from "@/lib/features";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";

// Header nav: small medium-weight links, a 2px accent rule under the current page
const navLink = ({ isActive }: { isActive: boolean }) =>
  `relative py-[15px] text-xs font-medium transition-colors hover:text-foreground ${
    isActive ? "text-foreground after:absolute after:inset-x-0 after:bottom-1.5 after:h-0.5 after:bg-primary" : "text-foreground/80"
  }`;

const Navbar = () => {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { user, signOut } = useAuth();
  const { hasProfile } = useUserProfile();
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => setMobileOpen(false), [location.pathname]);

  const handleLogout = async () => {
    await signOut();
    navigate("/");
  };

  // Signed out: the CTA starts an account. Signed in: the protected dashboard route.
  const primaryCta = !user
    ? { to: "/signup", label: "Sign up" }
    : hasProfile
      ? { to: "/dashboard", label: "Open my dashboard" }
      : { to: ONBOARDING_PATH, label: "Build my profile" };

  return (
    <>
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-3 focus:z-[200] focus:bg-primary focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-primary-foreground"
      >
        Skip to content
      </a>
      <header className="sticky top-0 z-50 border-b border-border bg-background">
        <nav aria-label="Main" className="wrap flex h-[76px] items-center justify-between gap-6 md:h-[91px]">
          <Link to="/" className="flex min-h-[44px] items-center" aria-label="Finshala home">
            <Logo />
          </Link>

          {/* Desktop links */}
          <div className="hidden items-center gap-[30px] lg:flex">
            {FEATURES.map((f) => (
              <NavLink key={f.id} to={f.path} className={navLink}>
                {f.name.replace(" Path Planner", "")}
              </NavLink>
            ))}
            <NavLink to="/how-it-works" className={navLink}>How it works</NavLink>
          </div>

          <div className="flex items-center gap-2 sm:gap-4">
            <ThemeToggle />
            {user ? (
              <DropdownMenu>
                <DropdownMenuTrigger className="hidden min-h-[44px] items-center gap-2 text-sm font-medium text-foreground sm:flex">
                  <User className="h-4 w-4" aria-hidden="true" />
                  <span className="max-w-[140px] truncate">{user.user_metadata?.full_name || "Account"}</span>
                  <ChevronDown className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-56">
                  <DropdownMenuLabel className="truncate font-mono text-[11px] font-normal text-muted-foreground">{user.email}</DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onSelect={() => navigate("/account")}>
                    <User className="mr-2 h-4 w-4" aria-hidden="true" /> Account
                  </DropdownMenuItem>
                  <DropdownMenuItem onSelect={() => navigate(ONBOARDING_PATH)}>
                    <UserCog className="mr-2 h-4 w-4" aria-hidden="true" /> {hasProfile ? "Edit financial profile" : "Complete financial profile"}
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onSelect={handleLogout} className="text-destructive focus:text-destructive">
                    <LogOut className="mr-2 h-4 w-4" aria-hidden="true" /> Log out
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            ) : (
              <Link to="/login" className="hidden min-h-[44px] text-sm font-medium text-foreground hover:underline hover:underline-offset-4 sm:inline-flex sm:items-center">
                Log in
              </Link>
            )}
            <Link to={primaryCta.to} className="btn-primary btn-sm hidden sm:inline-flex">
              {primaryCta.label} <ArrowUpRight aria-hidden="true" />
            </Link>

            {/* Mobile menu */}
            <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
              <SheetTrigger className="flex h-11 w-11 items-center justify-center border border-border lg:hidden" aria-label="Open menu">
                <Menu className="h-5 w-5" aria-hidden="true" />
              </SheetTrigger>
              <SheetContent side="right" className="w-[88vw] max-w-sm border-border bg-background">
                <SheetHeader>
                  <SheetTitle className="text-left"><Logo /></SheetTitle>
                </SheetHeader>
                <div className="mt-8 flex flex-col">
                  <span className="eyebrow mb-3 text-muted-foreground">Tools</span>
                  <div className="rule-rows">
                    {FEATURES.map((f) => (
                      <NavLink key={f.id} to={f.path}
                        className={({ isActive }) => `flex min-h-[52px] items-center gap-3 text-base font-medium ${isActive ? "text-accent-text" : ""}`}>
                        <f.icon className="h-5 w-5 text-accent-text" />
                        {f.name}
                      </NavLink>
                    ))}
                    <Link to="/how-it-works" className="flex min-h-[52px] items-center text-base font-medium">
                      How it works
                    </Link>
                  </div>
                  <div className="mt-8 flex flex-col gap-3">
                    <Link to={primaryCta.to} className="btn-primary">{primaryCta.label} <ArrowUpRight aria-hidden="true" /></Link>
                    {user ? (
                      <>
                        <Link to="/account" className="btn-secondary">Account</Link>
                        <button onClick={handleLogout} className="text-link justify-center text-destructive">Log out</button>
                      </>
                    ) : (
                      <Link to="/login" className="btn-secondary">Log in</Link>
                    )}
                  </div>
                </div>
              </SheetContent>
            </Sheet>
          </div>
        </nav>
      </header>

    </>
  );
};

export default Navbar;
