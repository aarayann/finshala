// Account: real account data from Supabase (public.profiles + auth), the financial
// profile status, PDF reports and security. Everything here reads/writes the database.
import { useEffect, useId, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowUpRight, Check, Download, FileText, KeyRound, Loader2, LogOut, User, Wallet } from "lucide-react";
import { toast } from "sonner";
import Navbar from "@/components/Navbar";
import { useAuth } from "@/hooks/useAuth";
import { useUserProfile } from "@/hooks/useUserProfile";
import { useReportDownload, type ReportType } from "@/hooks/useReportDownload";
import { supabase } from "@/lib/supabase";
import { featureById, onboardingFor, ONBOARDING_PATH, type FeatureId } from "@/lib/features";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger,
} from "@/components/ui/alert-dialog";

type TabId = "account" | "financial" | "reports" | "security";
const TABS: { id: TabId; label: string; icon: React.ElementType }[] = [
  { id: "account", label: "Account details", icon: User },
  { id: "financial", label: "Financial profile", icon: Wallet },
  { id: "reports", label: "Reports", icon: FileText },
  { id: "security", label: "Security", icon: KeyRound },
];

const input = "w-full border border-border bg-background px-3.5 py-2.5 text-sm text-foreground focus:border-foreground focus:outline-none";

interface AccountRow {
  full_name: string;
  date_of_birth: string | null;
  gender: string | null;
  marital_status: string | null;
  employment_type: string | null;
  phone: string | null;
  city: string | null;
}

const EMPTY: AccountRow = { full_name: "", date_of_birth: null, gender: null, marital_status: null, employment_type: null, phone: null, city: null };

function LabeledInput({ label, children }: { label: string; children: (id: string) => React.ReactNode }) {
  const id = useId();
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium">{label}</label>
      {children(id)}
    </div>
  );
}

/* ─── Account details: public.profiles row ─── */
function AccountTab() {
  const { user } = useAuth();
  const [row, setRow] = useState<AccountRow>(EMPTY);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  useEffect(() => {
    if (!user) return;
    let cancelled = false;
    supabase.from("profiles").select("full_name,date_of_birth,gender,marital_status,employment_type,phone,city").eq("id", user.id).maybeSingle()
      .then(({ data, error }) => {
        if (cancelled) return;
        if (error) setLoadError(error.message);
        else setRow({ ...EMPTY, ...(data ?? { full_name: user.user_metadata?.full_name ?? "" }) });
        setLoading(false);
      });
    return () => { cancelled = true; };
  }, [user]);

  const set = (k: keyof AccountRow) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setRow((r) => ({ ...r, [k]: e.target.value || null }));

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    if (!row.full_name?.trim()) { toast.error("Enter your full name."); return; }
    if (row.phone && !/^[+\d][\d\s-]{6,16}$/.test(row.phone)) { toast.error("Enter a valid phone number."); return; }
    setSaving(true);
    const { error } = await supabase.from("profiles").upsert({ id: user.id, email: user.email, ...row, full_name: row.full_name.trim() });
    setSaving(false);
    if (error) toast.error("Couldn't save your details", { description: error.message });
    else toast.success("Account details saved");
  };

  if (loading) return <div className="surface flex items-center gap-3 p-6 text-sm text-muted-foreground"><Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> Loading your account…</div>;
  if (loadError) return <div role="alert" className="surface p-6 text-sm text-destructive">Couldn't load your account: {loadError}</div>;

  const verified = !!user?.email_confirmed_at;
  return (
    <form onSubmit={save} className="surface space-y-5 p-6 md:p-8">
      <div>
        <h2 className="text-lg font-semibold">Account details</h2>
        <p className="mt-1 text-sm text-muted-foreground">Saved to your Finshala account.</p>
      </div>
      <div>
        <p className="mb-1.5 text-sm font-medium">Email address</p>
        <p className="flex flex-wrap items-center gap-2 text-sm">
          {user?.email}
          <span className={`meta border px-1.5 py-0.5 ${verified ? "border-success/50 text-success" : "border-border"}`}>{verified ? "Verified" : "Not verified"}</span>
        </p>
      </div>
      <div className="grid gap-5 sm:grid-cols-2">
        <LabeledInput label="Full name">{(id) => <input id={id} className={input} value={row.full_name ?? ""} onChange={set("full_name")} autoComplete="name" required />}</LabeledInput>
        <LabeledInput label="Phone number">{(id) => <input id={id} type="tel" className={input} value={row.phone ?? ""} onChange={set("phone")} autoComplete="tel" />}</LabeledInput>
        <LabeledInput label="Date of birth">{(id) => <input id={id} type="date" className={input} value={row.date_of_birth ?? ""} onChange={set("date_of_birth")} />}</LabeledInput>
        <LabeledInput label="City">{(id) => <input id={id} className={input} value={row.city ?? ""} onChange={set("city")} autoComplete="address-level2" />}</LabeledInput>
        <LabeledInput label="Gender">{(id) => (
          <select id={id} className={input} value={row.gender ?? ""} onChange={set("gender")}>
            <option value="">Select…</option><option value="male">Male</option><option value="female">Female</option><option value="other">Other</option>
          </select>
        )}</LabeledInput>
        <LabeledInput label="Marital status">{(id) => (
          <select id={id} className={input} value={row.marital_status ?? ""} onChange={set("marital_status")}>
            <option value="">Select…</option><option value="single">Single</option><option value="married">Married</option><option value="divorced">Divorced</option><option value="widowed">Widowed</option>
          </select>
        )}</LabeledInput>
        <LabeledInput label="Employment type">{(id) => (
          <select id={id} className={input} value={row.employment_type ?? ""} onChange={set("employment_type")}>
            <option value="">Select…</option><option value="salaried">Salaried</option><option value="self_employed">Self-employed</option>
            <option value="business">Business owner</option><option value="freelance">Freelancer</option><option value="retired">Retired</option>
          </select>
        )}</LabeledInput>
      </div>
      <button type="submit" disabled={saving} className="btn-primary">
        {saving ? <Loader2 className="animate-spin" aria-hidden="true" /> : <Check aria-hidden="true" />} {saving ? "Saving…" : "Save details"}
      </button>
    </form>
  );
}

/* ─── Financial profile status ─── */
function FinancialTab() {
  const { profile, hasProfile, checking, clearProfile } = useUserProfile();
  const [deleting, setDeleting] = useState(false);
  if (checking && !hasProfile) return <div className="surface p-6 text-sm text-muted-foreground">Loading…</div>;

  const del = async () => {
    setDeleting(true);
    try {
      await clearProfile();
      toast.success("Financial profile deleted");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Couldn't delete your profile");
    } finally {
      setDeleting(false);
    }
  };

  if (!hasProfile) {
    return (
      <div className="surface p-6 md:p-8">
        <h2 className="text-lg font-semibold">No financial profile yet</h2>
        <p className="mt-2 max-w-xl text-sm text-muted-foreground">FIRE planning, Money Health, Tax Wizard and AI Shala calculate from your profile. It takes about five minutes.</p>
        <Link to={ONBOARDING_PATH} className="btn-primary mt-6">Build my financial profile <ArrowUpRight aria-hidden="true" /></Link>
      </div>
    );
  }

  const saved = new Date(profile!.profile_completed_at!).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" });
  return (
    <div className="surface p-6 md:p-8">
      <h2 className="text-lg font-semibold">Financial profile</h2>
      <p className="meta mt-2">Last saved {saved}</p>
      <dl className="mt-6 grid gap-4 sm:grid-cols-3">
        {[
          ["Annual income", `₹${Math.round(profile!.gross_annual_income).toLocaleString("en-IN")}`],
          ["Monthly expenses", `₹${Math.round(profile!.monthly_expenses).toLocaleString("en-IN")}`],
          ["Monthly SIP", `₹${Math.round(profile!.monthly_sip || 0).toLocaleString("en-IN")}`],
        ].map(([k, v]) => (
          <div key={k} className="border border-border p-4"><dt className="meta">{k}</dt><dd className="mt-1 font-mono">{v}</dd></div>
        ))}
      </dl>
      <div className="mt-6 flex flex-wrap gap-3">
        <Link to={onboardingFor("/account")} className="btn-primary btn-sm">Edit profile <ArrowUpRight aria-hidden="true" /></Link>
        <AlertDialog>
          <AlertDialogTrigger className="btn-secondary btn-sm" disabled={deleting}>Delete profile</AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Delete your financial profile?</AlertDialogTitle>
              <AlertDialogDescription>This removes your saved income, savings, loans, insurance, tax and goal details from your account. Your login stays. This can't be undone.</AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Keep profile</AlertDialogCancel>
              <AlertDialogAction onClick={del} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">Delete profile</AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    </div>
  );
}

/* ─── Reports ─── */
const FeatureIcon = ({ id }: { id: FeatureId }) => {
  const f = featureById(id)!;
  return <f.icon className="h-5 w-5 text-accent-text" />;
};

function ReportsTab() {
  const { download, generating } = useReportDownload();
  const { hasProfile, checking } = useUserProfile();
  const navigate = useNavigate();
  const reports: { id: ReportType; feature: FeatureId; name: string; desc: string }[] = [
    { id: "fire", feature: "fire", name: "FIRE Planner report", desc: "Lean, Regular and Fat FIRE analysis with milestones" },
    { id: "tax", feature: "tax", name: "Tax Wizard report", desc: "Regime comparison, deductions and optimisation" },
    { id: "health", feature: "health", name: "Money Health report", desc: "Six-dimension financial wellness analysis" },
  ];
  return (
    <div className="surface p-6 md:p-8">
      <h2 className="text-lg font-semibold">Reports</h2>
      <p className="mt-1 text-sm text-muted-foreground">PDFs generated from your saved financial profile.</p>
      <ul className="rule-rows mt-6">
        {reports.map((r) => (
          <li key={r.id} className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center border border-border"><FeatureIcon id={r.feature} /></span>
              <div><p className="text-sm font-medium">{r.name}</p><p className="text-xs text-muted-foreground">{r.desc}</p></div>
            </div>
            <button
              onClick={() => (hasProfile ? download(r.id) : navigate(onboardingFor("/account")))}
              disabled={generating !== null || checking}
              className="btn-primary btn-sm self-start sm:self-auto"
            >
              {generating === r.id ? <Loader2 className="animate-spin" aria-hidden="true" /> : <Download aria-hidden="true" />}
              {generating === r.id ? "Generating…" : hasProfile ? "Download PDF" : "Build profile first"}
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

/* ─── Security ─── */
function SecurityTab() {
  const { signOut } = useAuth();
  const navigate = useNavigate();
  const [pw, setPw] = useState({ next: "", confirm: "" });
  const [busy, setBusy] = useState(false);

  const change = async (e: React.FormEvent) => {
    e.preventDefault();
    if (pw.next.length < 8 || !/[A-Za-z]/.test(pw.next) || !/\d/.test(pw.next)) { toast.error("Use at least 8 characters with letters and a number."); return; }
    if (pw.next !== pw.confirm) { toast.error("Passwords don't match."); return; }
    setBusy(true);
    const { error } = await supabase.auth.updateUser({ password: pw.next });
    setBusy(false);
    if (error) toast.error("Couldn't change your password", { description: error.message });
    else { toast.success("Password changed"); setPw({ next: "", confirm: "" }); }
  };

  return (
    <div className="space-y-6">
      <form onSubmit={change} className="surface space-y-5 p-6 md:p-8">
        <h2 className="text-lg font-semibold">Change password</h2>
        <div className="grid gap-5 sm:grid-cols-2">
          <LabeledInput label="New password">{(id) => <input id={id} type="password" className={input} value={pw.next} onChange={(e) => setPw((p) => ({ ...p, next: e.target.value }))} autoComplete="new-password" />}</LabeledInput>
          <LabeledInput label="Confirm new password">{(id) => <input id={id} type="password" className={input} value={pw.confirm} onChange={(e) => setPw((p) => ({ ...p, confirm: e.target.value }))} autoComplete="new-password" />}</LabeledInput>
        </div>
        <button type="submit" disabled={busy} className="btn-primary btn-sm">{busy && <Loader2 className="animate-spin" aria-hidden="true" />} Change password</button>
      </form>
      <div className="surface flex flex-col gap-4 p-6 sm:flex-row sm:items-center sm:justify-between md:p-8">
        <div><h2 className="text-lg font-semibold">Log out</h2><p className="mt-1 text-sm text-muted-foreground">End your session on this device.</p></div>
        <button onClick={async () => { await signOut(); navigate("/"); }} className="btn-secondary btn-sm"><LogOut aria-hidden="true" /> Log out</button>
      </div>
    </div>
  );
}

export default function Account() {
  const [tab, setTab] = useState<TabId>("account");
  const { user } = useAuth();
  const name = (user?.user_metadata?.full_name as string | undefined) || user?.email || "";
  const since = user?.created_at ? new Date(user.created_at).toLocaleDateString("en-IN", { month: "short", year: "numeric" }) : "";

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <div className="border-b border-border">
        <div className="wrap py-10">
          <span className="eyebrow">Account</span>
          <h1 className="mt-4 font-display text-[clamp(40px,5vw,72px)] font-extrabold uppercase leading-[0.9] tracking-[-0.02em]">{name.split(" ")[0] || "Your account"}</h1>
          <p className="meta mt-3">Member since {since}</p>
        </div>
      </div>
      <main id="main-content" className="wrap grid gap-8 py-10 lg:grid-cols-[240px_1fr]">
        <nav aria-label="Account sections" className="flex gap-2 overflow-x-auto scrollbar-hide lg:flex-col lg:gap-0 lg:border-y lg:border-border">
          {TABS.map((t) => (
            <button key={t.id} onClick={() => setTab(t.id)} aria-current={tab === t.id ? "page" : undefined}
              className={`flex min-h-[48px] shrink-0 items-center gap-3 px-4 text-sm font-medium transition-colors lg:border-b lg:border-border lg:last:border-b-0 ${
                tab === t.id ? "bg-primary text-primary-foreground" : "border border-border hover:bg-secondary lg:border-0"
              }`}>
              <t.icon className="h-4 w-4" aria-hidden="true" /> {t.label}
            </button>
          ))}
        </nav>
        <section aria-live="polite">
          {tab === "account" && <AccountTab />}
          {tab === "financial" && <FinancialTab />}
          {tab === "reports" && <ReportsTab />}
          {tab === "security" && <SecurityTab />}
        </section>
      </main>
    </div>
  );
}
