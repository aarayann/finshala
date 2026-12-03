// Log in / Sign up. Supabase Auth handles passwords; extra sign-up details go into the
// account's metadata, which a database trigger copies into public.profiles.
import { useEffect, useId, useState } from "react";
import { Link, useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { motion } from "framer-motion";
import { ArrowUpRight, Eye, EyeOff, Loader2 } from "lucide-react";
import Navbar from "@/components/Navbar";
import { useAuth } from "@/hooks/useAuth";
import { safeNext } from "@/lib/features";

type Mode = "login" | "signup";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

interface FieldProps {
  label: string;
  error?: string;
  children: (id: string, describedBy?: string) => React.ReactNode;
}

function Field({ label, error, children }: FieldProps) {
  const id = useId();
  const errId = `${id}-err`;
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium">{label}</label>
      {children(id, error ? errId : undefined)}
      {error && <p id={errId} className="mt-1.5 text-xs text-destructive">{error}</p>}
    </div>
  );
}

const input = "w-full border border-border bg-background px-4 py-3 text-sm text-foreground placeholder:text-muted-foreground/60 focus:border-foreground focus:outline-none aria-[invalid=true]:border-destructive";

export default function AuthPage({ mode }: { mode: Mode }) {
  const { user, loading: authLoading, signIn, signUp } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [params] = useSearchParams();
  const next = safeNext(params.get("next"));

  const [f, setF] = useState({ name: "", email: "", password: "", confirm: "", dob: "", gender: "", marital: "", employment: "" });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [showPw, setShowPw] = useState(false);

  // Already signed in: go where they were heading
  useEffect(() => {
    if (!authLoading && user) navigate(next, { replace: true });
  }, [authLoading, user, next, navigate]);

  useEffect(() => { setErrors({}); setFormError(null); }, [mode]);

  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setF((p) => ({ ...p, [k]: e.target.value }));

  const validate = () => {
    const e: Record<string, string> = {};
    if (mode === "signup") {
      if (f.name.trim().length < 2) e.name = "Enter your full name.";
      if (!f.dob) e.dob = "Enter your date of birth.";
      else {
        const age = (Date.now() - new Date(f.dob).getTime()) / (365.25 * 864e5);
        if (age < 18) e.dob = "You need to be 18 or older to use Finshala.";
        if (age > 100) e.dob = "Check your date of birth.";
      }
      if (!f.gender) e.gender = "Select an option.";
      if (!f.marital) e.marital = "Select an option.";
      if (!f.employment) e.employment = "Select an option.";
    }
    if (!EMAIL_RE.test(f.email.trim())) e.email = "Enter a valid email address.";
    if (mode === "signup") {
      if (f.password.length < 8) e.password = "Use at least 8 characters.";
      else if (!/[A-Za-z]/.test(f.password) || !/\d/.test(f.password)) e.password = "Use letters and at least one number.";
      if (f.confirm !== f.password) e.confirm = "Passwords don't match.";
    } else if (!f.password) e.password = "Enter your password.";
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const submit = async (ev: React.FormEvent) => {
    ev.preventDefault();
    setFormError(null);
    setNotice(null);
    if (!validate()) return;
    setBusy(true);
    try {
      if (mode === "login") {
        const { error } = await signIn(f.email.trim(), f.password);
        if (error) setFormError(/invalid login/i.test(error.message) ? "Email or password is incorrect." : error.message);
      } else {
        const { error, needsConfirmation } = await signUp(f.email.trim(), f.password, {
          full_name: f.name.trim(),
          date_of_birth: f.dob,
          gender: f.gender,
          marital_status: f.marital,
          employment_type: f.employment,
        });
        if (error) setFormError(error.message);
        else if (needsConfirmation) {
          setNotice("Account created. We've emailed you a confirmation link. Open it, then log in.");
          navigate(`/login${location.search}`, { replace: true });
        }
        // With confirmation off, the session starts and the effect above redirects.
      }
    } finally {
      setBusy(false);
    }
  };

  const signup = mode === "signup";

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <main id="main-content" className="wrap grid gap-12 py-14 lg:grid-cols-[1fr_minmax(0,520px)] lg:gap-20 lg:py-20">
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.45 }}>
          <span className="eyebrow">{signup ? "Create your account" : "Welcome back"}</span>
          <h1 className="section-title mt-6">
            {signup ? "Your plan" : "Pick up"}
            <br />
            <span className="accent-text">{signup ? "starts here." : "where you left off."}</span>
          </h1>
          <p className="lede mt-6">
            {signup
              ? "Create an account to save your financial profile and use FIRE planning, Money Health, Tax Wizard and AI Shala."
              : "Log in to open your dashboard, your saved profile and your reports."}
          </p>
        </motion.div>

        <motion.form
          noValidate
          onSubmit={submit}
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, delay: 0.06 }}
          className="surface space-y-5 p-6 md:p-8"
          aria-label={signup ? "Sign up" : "Log in"}
        >
          {formError && <p role="alert" className="border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm text-destructive">{formError}</p>}
          {notice && <p role="status" className="border border-success/40 bg-success/10 px-4 py-3 text-sm">{notice}</p>}

          {signup && (
            <Field label="Full name" error={errors.name}>
              {(id, d) => <input id={id} aria-describedby={d} aria-invalid={!!errors.name} className={input} value={f.name} onChange={set("name")} autoComplete="name" />}
            </Field>
          )}
          <Field label="Email address" error={errors.email}>
            {(id, d) => <input id={id} type="email" aria-describedby={d} aria-invalid={!!errors.email} className={input} value={f.email} onChange={set("email")} autoComplete="email" />}
          </Field>
          <Field label="Password" error={errors.password}>
            {(id, d) => (
              <div className="relative">
                <input id={id} type={showPw ? "text" : "password"} aria-describedby={d} aria-invalid={!!errors.password} className={`${input} pr-12`}
                  value={f.password} onChange={set("password")} autoComplete={signup ? "new-password" : "current-password"} />
                <button type="button" onClick={() => setShowPw((v) => !v)} aria-label={showPw ? "Hide password" : "Show password"}
                  className="absolute inset-y-0 right-0 flex w-12 items-center justify-center text-muted-foreground hover:text-foreground">
                  {showPw ? <EyeOff className="h-4 w-4" aria-hidden="true" /> : <Eye className="h-4 w-4" aria-hidden="true" />}
                </button>
              </div>
            )}
          </Field>
          {signup && (
            <>
              <Field label="Confirm password" error={errors.confirm}>
                {(id, d) => <input id={id} type={showPw ? "text" : "password"} aria-describedby={d} aria-invalid={!!errors.confirm} className={input} value={f.confirm} onChange={set("confirm")} autoComplete="new-password" />}
              </Field>
              <Field label="Date of birth" error={errors.dob}>
                {(id, d) => <input id={id} type="date" aria-describedby={d} aria-invalid={!!errors.dob} className={input} value={f.dob} onChange={set("dob")} max={new Date().toISOString().split("T")[0]} />}
              </Field>
              <div className="grid gap-5 sm:grid-cols-2">
                <Field label="Gender" error={errors.gender}>
                  {(id, d) => (
                    <select id={id} aria-describedby={d} aria-invalid={!!errors.gender} className={input} value={f.gender} onChange={set("gender")}>
                      <option value="">Select…</option><option value="male">Male</option><option value="female">Female</option><option value="other">Other</option>
                    </select>
                  )}
                </Field>
                <Field label="Marital status" error={errors.marital}>
                  {(id, d) => (
                    <select id={id} aria-describedby={d} aria-invalid={!!errors.marital} className={input} value={f.marital} onChange={set("marital")}>
                      <option value="">Select…</option><option value="single">Single</option><option value="married">Married</option><option value="divorced">Divorced</option><option value="widowed">Widowed</option>
                    </select>
                  )}
                </Field>
              </div>
              <Field label="Employment type" error={errors.employment}>
                {(id, d) => (
                  <select id={id} aria-describedby={d} aria-invalid={!!errors.employment} className={input} value={f.employment} onChange={set("employment")}>
                    <option value="">Select…</option><option value="salaried">Salaried</option><option value="self_employed">Self-employed</option>
                    <option value="business">Business owner</option><option value="freelance">Freelancer</option><option value="retired">Retired</option>
                  </select>
                )}
              </Field>
            </>
          )}

          <button type="submit" disabled={busy} className="btn-primary w-full">
            {busy ? <Loader2 className="animate-spin" aria-hidden="true" /> : null}
            {busy ? (signup ? "Creating account…" : "Logging in…") : (signup ? "Create account" : "Log in")}
            {!busy && <ArrowUpRight aria-hidden="true" />}
          </button>

          <p className="text-center text-sm text-muted-foreground">
            {signup ? "Already have an account? " : "New to Finshala? "}
            <Link to={`${signup ? "/login" : "/signup"}${location.search}`} className="font-medium text-foreground underline underline-offset-4">
              {signup ? "Log in" : "Create an account"}
            </Link>
          </p>
        </motion.form>
      </main>
    </div>
  );
}
