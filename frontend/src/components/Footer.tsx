import { useRef } from "react";
import { Link } from "react-router-dom";
import { useScrollAnimations } from "@/hooks/useScrollAnimations";
import { ArrowUp, ArrowUpRight } from "lucide-react";
import { Logo } from "@/components/brand/Brand";
import { FEATURES, ONBOARDING_PATH } from "@/lib/features";

const footerLink = "inline-flex min-h-[44px] items-center gap-3 text-sm hover:underline hover:underline-offset-4";

// Light inverse band closing every page
export default function Footer() {
  const root = useRef<HTMLElement>(null);
  useScrollAnimations(root);
  return (
    <footer ref={root} className="band-inverse overflow-hidden">
      <div className="wrap grid gap-10 pb-8 pt-14 md:grid-cols-3">
        <Link to="/" className="inline-flex min-h-[44px] items-start" aria-label="Finshala home">
          <Logo className="[&_.text-muted-foreground]:text-[hsl(var(--inverse-muted))]" />
        </Link>

        <p className="text-xl leading-snug md:text-2xl">
          One profile.<br />
          <span className="text-[hsl(var(--inverse-muted))]">A plan you can act on.</span>
        </p>

        <nav aria-label="Footer" className="grid grid-cols-2 gap-x-6">
          <ul>
            {FEATURES.map((f) => (
              <li key={f.id}>
                <Link to={f.path} className={footerLink}>{f.name} <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" /></Link>
              </li>
            ))}
          </ul>
          <ul>
            <li><Link to={ONBOARDING_PATH} className={footerLink}>Financial profile <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" /></Link></li>
            <li><Link to="/how-it-works" className={footerLink}>How it works <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" /></Link></li>
            <li><a href="/#faq" className={footerLink}>FAQ <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" /></a></li>
            <li><Link to="/account" className={footerLink}>Account and reports <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" /></Link></li>
          </ul>
        </nav>
      </div>
      <div aria-hidden="true" className="wrap overflow-hidden">
        <p data-rise className="select-none whitespace-nowrap font-display text-[clamp(72px,19vw,300px)] font-extrabold uppercase leading-[0.78] tracking-[-0.04em]">
          Finshala<span className="text-primary">.</span>
        </p>
      </div>
      <div className="wrap">
        <div className="flex flex-col gap-2 border-t border-[hsl(var(--inverse-foreground)/0.3)] py-5 sm:flex-row sm:items-center sm:justify-between">
          <span className="meta">Educational, not financial advice</span>
          <span className="meta">Finshala · {new Date().getFullYear()}</span>
          <a href="#main-content" className="meta inline-flex min-h-[44px] items-center gap-1.5 hover:underline">
            Back to top <ArrowUp className="h-3 w-3" aria-hidden="true" />
          </a>
        </div>
      </div>
    </footer>
  );
}
