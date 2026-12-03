import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  Activity, AlertTriangle, BarChart3, Brain, CheckCircle2, Flame, Landmark, LayoutDashboard,
  Loader2, MessageSquareText, RotateCcw, Sparkles, type LucideIcon,
} from "lucide-react";
import Navbar from "@/components/Navbar";
import PageHeader from "@/components/PageHeader";
import { GenUIRenderer, type GenUISchema } from "@/components/ai-shala/GenUIRenderer";
import { apiFetch, ApiError } from "@/lib/api";
import { featureById } from "@/lib/features";

// ═══════════════════════════════════════════════
// AI SHALA — the multi-agent pipeline, streamed live from the server.
// Every agent state shown here comes from a server event as that agent
// actually starts and finishes; nothing is simulated on the client.
// ═══════════════════════════════════════════════

const AI_FEATURE = featureById("ai-shala")!;

type AgentId = "tax" | "xai" | "fire" | "stress" | "genui" | "advisor";
type AgentStatus = "waiting" | "running" | "success" | "error";

const AGENTS: { id: AgentId; name: string; icon: LucideIcon; role: string }[] = [
  { id: "tax", name: "Tax agent", icon: Landmark, role: "Compares regimes and finds unused deductions" },
  { id: "xai", name: "Explainability agent", icon: BarChart3, role: "Scores your health and explains each factor" },
  { id: "fire", name: "FIRE agent", icon: Flame, role: "Projects your corpus to retirement" },
  { id: "stress", name: "Stress-test agent", icon: Activity, role: "Simulates market crises with Monte Carlo" },
  { id: "genui", name: "Dashboard agent", icon: LayoutDashboard, role: "Assembles your personalised results" },
  { id: "advisor", name: "Advisor agent", icon: MessageSquareText, role: "Answers your question from the results" },
];

interface AgentState { status: AgentStatus; ms?: number; error?: string }

interface PipelineResult {
  ui_schema: GenUISchema;
  insights: { tax_optimization?: { ai_error?: string | null }; stress_test?: { scenario_source?: string } };
  answer?: { text: string; model: string } | null;
  answer_error?: string;
  total_latency_ms: number;
}

type ServerEvent =
  | { type: "agent"; agent: AgentId; status: "running" | "success" | "error"; ms?: number; error?: string }
  | { type: "done"; result: PipelineResult };

const initialAgents = (): Record<AgentId, AgentState> =>
  Object.fromEntries(AGENTS.map((a) => [a.id, { status: "waiting" }])) as Record<AgentId, AgentState>;

/** Read a text/event-stream response and hand each JSON event to `onEvent`. */
async function readEvents(resp: Response, onEvent: (e: ServerEvent) => void) {
  const reader = resp.body!.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    let idx;
    while ((idx = buffer.indexOf("\n\n")) !== -1) {
      const chunk = buffer.slice(0, idx);
      buffer = buffer.slice(idx + 2);
      const line = chunk.split("\n").find((l) => l.startsWith("data: "));
      if (line) onEvent(JSON.parse(line.slice(6)));
    }
  }
}

function AgentRow({ agent, state, included }: { agent: (typeof AGENTS)[number]; state: AgentState; included: boolean }) {
  const Icon = agent.icon;
  const running = state.status === "running";
  return (
    <li className={`relative flex items-center gap-4 overflow-hidden border p-3.5 transition-colors ${running ? "border-primary bg-primary/5" : "border-border"} ${included ? "" : "opacity-40"}`}>
      {/* scanning sweep while this agent is actually working (driven by server events) */}
      {running && (
        <motion.span aria-hidden="true" className="absolute inset-y-0 left-0 w-1/3 bg-gradient-to-r from-transparent via-primary/15 to-transparent"
          initial={{ x: "-100%" }} animate={{ x: "300%" }} transition={{ duration: 1.4, repeat: Infinity, ease: "linear" }} />
      )}
      <span className={`relative flex h-10 w-10 shrink-0 items-center justify-center border ${state.status === "success" ? "border-success text-success" : running ? "border-primary text-accent-text" : "border-border"}`}>
        <Icon className="h-4 w-4" aria-hidden="true" />
        {running && <motion.span aria-hidden="true" className="absolute inset-0 border border-primary" animate={{ opacity: [1, 0], scale: [1, 1.35] }} transition={{ duration: 1.2, repeat: Infinity }} />}
      </span>
      <span className="relative min-w-0 flex-1">
        <span className="block text-sm font-semibold">{agent.name}</span>
        <span className="block truncate text-xs text-muted-foreground">{state.status === "error" && state.error ? state.error : agent.role}</span>
      </span>
      <span className="meta relative flex shrink-0 items-center gap-1.5">
        {!included ? "Not asked" :
          state.status === "running" ? <><Loader2 className="h-3.5 w-3.5 animate-spin text-accent-text" aria-hidden="true" />Working</> :
          state.status === "success" ? <><CheckCircle2 className="h-3.5 w-3.5 text-success" aria-hidden="true" />{state.ms != null ? `${(state.ms / 1000).toFixed(1)}s` : "Done"}</> :
          state.status === "error" ? <><AlertTriangle className="h-3.5 w-3.5 text-destructive" aria-hidden="true" />Failed</> : "Waiting"}
      </span>
    </li>
  );
}

const AiShalaPage = () => {
  const [question, setQuestion] = useState("");
  const [asked, setAsked] = useState<string | null>(null);
  const [running, setRunning] = useState(false);
  const [agents, setAgents] = useState<Record<AgentId, AgentState>>(initialAgents);
  const [result, setResult] = useState<PipelineResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const resultsRef = useRef<HTMLDivElement>(null);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => () => abortRef.current?.abort(), []);

  const included = (id: AgentId) => id !== "advisor" || !!asked || (!running && !result && !!question.trim());
  const total = AGENTS.filter((a) => included(a.id)).length;
  const finished = AGENTS.filter((a) => included(a.id) && (agents[a.id].status === "success" || agents[a.id].status === "error")).length;

  const run = useCallback(async () => {
    const q = question.trim();
    abortRef.current?.abort();
    const ctrl = new AbortController();
    abortRef.current = ctrl;
    setAsked(q || null);
    setAgents(initialAgents());
    setResult(null);
    setError(null);
    setRunning(true);
    try {
      const resp = await apiFetch("/api/v2/ai-shala/analyze/stream", {
        method: "POST",
        body: JSON.stringify({ question: q || undefined }),
        signal: ctrl.signal,
      });
      await readEvents(resp, (ev) => {
        if (ev.type === "agent") {
          setAgents((prev) => ({ ...prev, [ev.agent]: { status: ev.status, ms: ev.ms, error: ev.error } }));
        } else {
          setResult(ev.result);
          requestAnimationFrame(() => resultsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }));
        }
      });
    } catch (e) {
      if ((e as Error).name === "AbortError") return;
      setError(e instanceof ApiError || e instanceof Error ? e.message : "Analysis failed. Please try again.");
    } finally {
      setRunning(false);
    }
  }, [question]);

  const aiNote = result?.insights?.tax_optimization?.ai_error;

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <PageHeader feature={AI_FEATURE} subtitle="Specialised agents analyse your saved profile and explain their reasoning" />

      <main id="main-content" className="wrap py-10">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1.05fr_1fr]">
          {/* Ask */}
          <section aria-labelledby="ask-heading" className="surface min-w-0 p-6 md:p-8">
            <h2 id="ask-heading" className="text-lg font-semibold">Ask AI Shala</h2>
            <p className="mt-1 text-sm text-muted-foreground">The agents run on your saved financial profile. Add a question and the advisor agent answers it from their results.</p>
            <label htmlFor="ai-question" className="mt-6 block text-sm font-medium">Your question (optional)</label>
            <textarea
              id="ai-question"
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter" && (e.metaKey || e.ctrlKey) && !running) run(); }}
              rows={4}
              maxLength={1000}
              disabled={running}
              placeholder="For example: Should I switch to the new regime, and how much more SIP do I need to retire at 50?"
              className="mt-2 w-full resize-none border border-border bg-background px-4 py-3 text-sm focus:border-foreground focus:outline-none disabled:opacity-60"
            />
            <div className="mt-5 flex flex-wrap items-center gap-4">
              <button onClick={run} disabled={running} className="btn-primary">
                {running ? <Loader2 className="animate-spin" aria-hidden="true" /> : <Sparkles aria-hidden="true" />}
                {running ? "Agents working…" : result ? "Run again" : "Run analysis"}
              </button>
              {running && <button onClick={() => abortRef.current?.abort()} className="text-link">Cancel</button>}
            </div>

            {error && (
              <div role="alert" className="mt-6 flex gap-3 border border-destructive/40 bg-destructive/5 p-4">
                <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-destructive" aria-hidden="true" />
                <div className="text-sm">
                  <p className="font-semibold">Analysis didn't complete</p>
                  <p className="mt-1 text-muted-foreground">{error}</p>
                  <button onClick={run} className="mt-3 inline-flex items-center gap-1.5 font-semibold underline-offset-4 hover:underline">
                    <RotateCcw className="h-4 w-4" aria-hidden="true" /> Try again
                  </button>
                </div>
              </div>
            )}
          </section>

          {/* Live pipeline */}
          <section aria-labelledby="pipeline-heading" className="surface min-w-0 p-6 md:p-8">
            <div className="flex items-baseline justify-between gap-4">
              <h2 id="pipeline-heading" className="text-lg font-semibold">Agent pipeline</h2>
              <span className="meta" aria-live="polite">{running || result ? `${finished}/${total} agents` : "Idle"}</span>
            </div>
            <div className="mt-4 h-1 bg-secondary" aria-hidden="true">
              <motion.div className="h-full bg-primary" animate={{ width: `${total ? (finished / total) * 100 : 0}%` }} transition={{ duration: 0.4, ease: "easeOut" }} />
            </div>
            <ol className="mt-5 space-y-2.5" aria-live="polite">
              {AGENTS.map((a) => <AgentRow key={a.id} agent={a} state={agents[a.id]} included={included(a.id)} />)}
            </ol>
          </section>
        </div>

        {/* Results */}
        <div ref={resultsRef} className="scroll-mt-24">
          <AnimatePresence mode="wait">
            {result ? (
              <motion.section key="results" aria-labelledby="results-heading" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.45 }} className="mt-12">
                <div className="mb-6 flex flex-wrap items-baseline justify-between gap-3">
                  <h2 id="results-heading" className="section-title !text-[clamp(32px,3.5vw,52px)]">Your results</h2>
                  <p className="meta">{finished}/{total} agents · {(result.total_latency_ms / 1000).toFixed(1)}s</p>
                </div>

                {asked && (
                  <div className="surface mb-8 p-6 md:p-8">
                    <p className="eyebrow text-muted-foreground">You asked</p>
                    <p className="mt-2 text-lg">{asked}</p>
                    {result.answer ? (
                      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.15 }} className="mt-6 border-l-2 border-primary pl-5">
                        <p className="eyebrow text-accent-text">Advisor agent</p>
                        <div className="mt-2 whitespace-pre-line leading-relaxed">{result.answer.text}</div>
                        <p className="meta mt-3">{result.answer.model} via Groq</p>
                      </motion.div>
                    ) : (
                      <p role="alert" className="mt-4 text-sm text-destructive">The advisor couldn't answer: {result.answer_error}</p>
                    )}
                  </div>
                )}

                {aiNote && (
                  <p role="status" className="mb-6 border border-border p-4 text-sm text-muted-foreground">
                    Your figures below are fully calculated. The AI-written explanations are unavailable: {aiNote}
                  </p>
                )}
                {result.insights?.stress_test?.scenario_source === "standard" && (
                  <p className="meta mb-6">The stress test used Finshala's standard crisis scenarios (AI scenario generation was unavailable).</p>
                )}

                <GenUIRenderer schema={result.ui_schema} />
              </motion.section>
            ) : (
              !running && (
                <motion.div key="empty" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="mt-12 border border-dashed border-border p-10 text-center">
                  <Brain className="mx-auto h-8 w-8 text-muted-foreground" aria-hidden="true" />
                  <p className="mt-3 font-semibold">No analysis yet</p>
                  <p className="mt-1 text-sm text-muted-foreground">Run the agents. Your results will appear here.</p>
                </motion.div>
              )
            )}
          </AnimatePresence>
        </div>
      </main>
    </div>
  );
};

export default AiShalaPage;
