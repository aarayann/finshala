// Shared header for every tool page: mono breadcrumb, condensed display title, actions.
import { Link } from "react-router-dom";
import { UserCog } from "lucide-react";
import type { Feature } from "@/lib/features";
import { onboardingFor } from "@/lib/features";
import { MarkTile } from "@/components/brand/Brand";
import { useUserProfile } from "@/hooks/useUserProfile";

interface PageHeaderProps {
  feature: Feature;
  subtitle?: string;
  actions?: React.ReactNode;
}

export default function PageHeader({ feature, subtitle, actions }: PageHeaderProps) {
  const { profile } = useUserProfile();
  const updated = profile?.profile_completed_at
    ? new Date(profile.profile_completed_at).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })
    : null;

  return (
    <div className="border-b border-border bg-background">
      <div className="wrap py-8 md:py-10">
        <nav aria-label="Breadcrumb" className="meta mb-5 flex items-center gap-2">
          <Link to="/" className="hover:text-foreground">Home</Link>
          <span aria-hidden="true">/</span>
          <span aria-current="page" className="text-foreground">{feature.name}</span>
        </nav>
        <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
          <div className="flex items-start gap-5">
            <MarkTile Mark={feature.icon} className="hidden h-14 w-14 sm:inline-flex" />
            <div>
              <h1 className="font-display text-[clamp(40px,5vw,72px)] font-extrabold uppercase leading-[0.9] tracking-[-0.02em]">{feature.name}</h1>
              <p className="mt-3 max-w-2xl text-muted-foreground">{subtitle ?? feature.tagline}</p>
              {updated && <p className="meta mt-2">Profile saved {updated}</p>}
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            {updated && (
              <Link to={onboardingFor(feature)} className="btn-secondary btn-sm">
                <UserCog aria-hidden="true" /> Edit profile
              </Link>
            )}
            {actions}
          </div>
        </div>
      </div>
    </div>
  );
}
