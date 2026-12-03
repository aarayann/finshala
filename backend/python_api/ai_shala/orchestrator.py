# ═══════════════════════════════════════════════
# AI SHALA — Orchestrator
# Sequential Multi-Agent Pipeline
# Routes data through specialized agents
# LLM orchestrates, deterministic engines calculate
# ═══════════════════════════════════════════════

import sys
import os
import time
sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..'))

from ai_shala.agents.tax_agent import run_tax_agent
from ai_shala.agents.xai_agent import run_xai_agent
from ai_shala.agents.stress_agent import run_stress_agent
from ai_shala.agents.genui_agent import run_genui_agent


def run_full_pipeline(profile: dict, question: str | None = None) -> dict:
    """Run every agent and return the final result (non-streaming)."""
    result = None
    for event in run_pipeline_events(profile, question):
        if event["type"] == "done":
            result = event["result"]
    return result


AGENT_ORDER = ["tax", "xai", "fire", "stress", "genui"]


def run_pipeline_events(profile: dict, question: str | None = None):
    """Generator: yields {'type':'agent', 'agent', 'status', ...} as each real agent starts/ends, then {'type':'done'}."""
    """
    Execute the full AI Shala agent pipeline.
    
    Pipeline:
    1. Tax Agent → tax optimization analysis
    2. XAI Agent → health score + SHAP decomposition
    3. FIRE Agent → FIRE projections (uses existing engine)
    4. Stress Agent → synthetic scenario stress testing
    5. GenUI Agent → dynamic UI schema assembly
    
    Each agent receives a shared state dict and adds its results.
    LLMs generate advice/narratives, NEVER do math.
    """
    start_time = time.time()

    # ── Initialize shared state ──
    state = {
        "user_profile": profile,
        "tax_result": {},
        "xai_result": {},
        "fire_projections": {},
        "stress_result": {},
        "ui_schema": {},
    }

    pipeline_log = []

    # ── Agent 1: Tax Optimization ──
    try:
        yield {"type": "agent", "agent": "tax", "status": "running"}
        t0 = time.time()
        print("[AI Shala] Running Tax Agent...")
        state["tax_result"] = run_tax_agent(state)
        yield {"type": "agent", "agent": "tax", "status": "success", "ms": round((time.time() - t0) * 1000)}
        pipeline_log.append({"agent": "tax", "status": "success", "ms": round((time.time() - t0) * 1000)})
        print(f"[AI Shala] Tax Agent complete ({pipeline_log[-1]['ms']}ms)")
    except Exception as e:
        print(f"[AI Shala] Tax Agent failed: {e}")
        pipeline_log.append({"agent": "tax", "status": "error", "error": str(e)})
        yield {"type": "agent", "agent": "tax", "status": "error", "error": str(e)}

    # ── Agent 2: XAI Health Score ──
    try:
        yield {"type": "agent", "agent": "xai", "status": "running"}
        t0 = time.time()
        print("[AI Shala] Running XAI Agent...")
        state["xai_result"] = run_xai_agent(state)
        yield {"type": "agent", "agent": "xai", "status": "success", "ms": round((time.time() - t0) * 1000)}
        pipeline_log.append({"agent": "xai", "status": "success", "ms": round((time.time() - t0) * 1000)})
        print(f"[AI Shala] XAI Agent complete ({pipeline_log[-1]['ms']}ms) — Score: {state['xai_result'].get('health_score')}")
    except Exception as e:
        print(f"[AI Shala] XAI Agent failed: {e}")
        pipeline_log.append({"agent": "xai", "status": "error", "error": str(e)})
        yield {"type": "agent", "agent": "xai", "status": "error", "error": str(e)}

    # ── Agent 3: FIRE Projections ──
    try:
        yield {"type": "agent", "agent": "fire", "status": "running"}
        t0 = time.time()
        print("[AI Shala] Running FIRE Agent...")
        from fire_engine import FIREEngine
        engine = FIREEngine(profile)
        state["fire_projections"] = engine.generate_plan()
        yield {"type": "agent", "agent": "fire", "status": "success", "ms": round((time.time() - t0) * 1000)}
        pipeline_log.append({"agent": "fire", "status": "success", "ms": round((time.time() - t0) * 1000)})
        print(f"[AI Shala] FIRE Agent complete ({pipeline_log[-1]['ms']}ms)")
    except Exception as e:
        print(f"[AI Shala] FIRE Agent failed: {e}")
        pipeline_log.append({"agent": "fire", "status": "error", "error": str(e)})
        yield {"type": "agent", "agent": "fire", "status": "error", "error": str(e)}

    # ── Agent 4: Stress Testing ──
    try:
        yield {"type": "agent", "agent": "stress", "status": "running"}
        t0 = time.time()
        print("[AI Shala] Running Stress Agent...")
        state["stress_result"] = run_stress_agent(state)
        yield {"type": "agent", "agent": "stress", "status": "success", "ms": round((time.time() - t0) * 1000)}
        pipeline_log.append({"agent": "stress", "status": "success", "ms": round((time.time() - t0) * 1000)})
        print(f"[AI Shala] Stress Agent complete ({pipeline_log[-1]['ms']}ms) — Resilience: {state['stress_result'].get('resilience_score')}%")
    except Exception as e:
        print(f"[AI Shala] Stress Agent failed: {e}")
        pipeline_log.append({"agent": "stress", "status": "error", "error": str(e)})
        yield {"type": "agent", "agent": "stress", "status": "error", "error": str(e)}

    # ── Agent 5: GenUI Assembly ──
    try:
        yield {"type": "agent", "agent": "genui", "status": "running"}
        t0 = time.time()
        print("[AI Shala] Running GenUI Agent...")
        state["ui_schema"] = run_genui_agent(state)
        yield {"type": "agent", "agent": "genui", "status": "success", "ms": round((time.time() - t0) * 1000)}
        pipeline_log.append({"agent": "genui", "status": "success", "ms": round((time.time() - t0) * 1000)})
        print(f"[AI Shala] GenUI Agent complete — {state['ui_schema'].get('generated_for', {}).get('components_count', 0)} components")
    except Exception as e:
        print(f"[AI Shala] GenUI Agent failed: {e}")
        pipeline_log.append({"agent": "genui", "status": "error", "error": str(e)})
        yield {"type": "agent", "agent": "genui", "status": "error", "error": str(e)}

    total_ms = round((time.time() - start_time) * 1000)
    print(f"[AI Shala] Full pipeline complete in {total_ms}ms")

    final = {
        "status": "success",
        "ui_schema": state["ui_schema"],
        "insights": {
            "health_score": state["xai_result"].get("health_score"),
            "health_grade": state["xai_result"].get("health_grade"),
            "health_label": state["xai_result"].get("health_label"),
            "shap_explanation": {
                "base_value": state["xai_result"].get("base_value"),
                "features": state["xai_result"].get("shap_features"),
                "narrative": state["xai_result"].get("narrative"),
            },
            "tax_optimization": state["tax_result"],
            "stress_test": state["stress_result"],
            "fire_summary": {
                "preferred_variant": state["fire_projections"].get("preferred_variant"),
                "comparison": state["fire_projections"].get("comparison"),
                "current_net_worth": state["fire_projections"].get("current_net_worth"),
            } if state["fire_projections"] else None,
        },
        "pipeline_log": pipeline_log,
        "total_latency_ms": total_ms,
    }

    # ── Agent 6 (only when the user asked something): advisor answer from Groq ──
    if question:
        yield {"type": "agent", "agent": "advisor", "status": "running"}
        t0 = time.time()
        try:
            final["answer"] = _answer_question(question, final["insights"])
            pipeline_log.append({"agent": "advisor", "status": "success", "ms": round((time.time() - t0) * 1000)})
            yield {"type": "agent", "agent": "advisor", "status": "success", "ms": pipeline_log[-1]["ms"]}
        except Exception as e:
            final["answer"] = None
            final["answer_error"] = str(e)
            pipeline_log.append({"agent": "advisor", "status": "error", "error": str(e)})
            yield {"type": "agent", "agent": "advisor", "status": "error", "error": str(e)}

    final["total_latency_ms"] = round((time.time() - start_time) * 1000)
    yield {"type": "done", "result": final}


def _answer_question(question: str, insights: dict) -> dict:
    """Answer the user's question using ONLY the figures the agents just computed."""
    import json as _json
    from ai_shala.llm_client import get_llm_client
    context = _json.dumps({
        "health_score": insights.get("health_score"),
        "health_grade": insights.get("health_grade"),
        "tax": {k: insights.get("tax_optimization", {}).get(k) for k in
                ("regime_recommendation", "old_regime_tax", "new_regime_tax", "potential_savings", "unused_sections")},
        "stress_resilience": insights.get("stress_test", {}).get("resilience_score"),
        "fire": insights.get("fire_summary"),
    }, default=str)[:6000]
    result = get_llm_client().chat(
        messages=[
            {"role": "system", "content": "You are Finshala's financial advisor agent for Indian users. Answer the user's question "
             "using only the analysis JSON provided; do not invent numbers. Be specific, use ₹, 4-7 sentences or a short list. "
             "End with one concrete next step. Educational information, not personalised advice."},
            {"role": "user", "content": f"Analysis of my finances:\n{context}\n\nMy question: {question[:1000]}"},
        ],
        max_tokens=500,
        temperature=0.4,
    )
    return {"text": result["text"], "model": result["model_used"]}


def run_xai_only(profile: dict) -> dict:
    """Run just the XAI agent for standalone health score explanation."""
    state = {"user_profile": profile}
    return run_xai_agent(state)


def run_stress_only(profile: dict) -> dict:
    """Run just the stress agent for standalone stress testing."""
    state = {"user_profile": profile, "fire_projections": {}}
    return run_stress_agent(state)
