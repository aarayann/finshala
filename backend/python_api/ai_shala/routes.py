# ═══════════════════════════════════════════════
# AI SHALA — Flask routes (/api/v2/ai-shala/*)
# All analysis runs on the signed-in user's SAVED profile, loaded from Supabase
# with their own session (RLS), never on a profile posted by the browser.
# ═══════════════════════════════════════════════

import json

from flask import Blueprint, Response, g, jsonify, request, stream_with_context

from auth import load_user_profile, require_auth, save_ai_run
from ai_shala.orchestrator import run_full_pipeline, run_pipeline_events, run_stress_only, run_xai_only

ai_shala_bp = Blueprint('ai_shala', __name__, url_prefix='/api/v2/ai-shala')

NO_PROFILE = ({"error": "no_profile", "message": "Complete your financial profile first. AI Shala analyses your saved data."}, 409)


def _profile_or_error():
    try:
        profile = load_user_profile()
    except Exception as e:
        return None, (jsonify({"error": "profile_unavailable", "message": str(e)}), 502)
    if not profile:
        return None, (jsonify(NO_PROFILE[0]), NO_PROFILE[1])
    return profile, None


@ai_shala_bp.route('/health', methods=['GET'])
def health_check():
    from ai_shala.llm_client import get_llm_client
    return jsonify({"status": "ok", "llm_configured": get_llm_client().configured,
                    "agents": ["tax", "xai", "fire", "stress", "genui", "advisor"]})


@ai_shala_bp.route('/analyze', methods=['POST'])
@require_auth
def analyze():
    profile, err = _profile_or_error()
    if err:
        return err
    question = ((request.get_json(silent=True) or {}).get("question") or "").strip() or None
    result = run_full_pipeline(profile, question)
    save_ai_run("full", {"question": question, "insights": result.get("insights"), "answer": result.get("answer")})
    return jsonify(result)


@ai_shala_bp.route('/analyze/stream', methods=['POST'])
@require_auth
def analyze_stream():
    """Server-sent events: one event per real agent state change, then the final result."""
    profile, err = _profile_or_error()
    if err:
        return err
    question = ((request.get_json(silent=True) or {}).get("question") or "").strip() or None
    user, token = g.user, g.token

    def events():
        for event in run_pipeline_events(profile, question):
            if event["type"] == "done":
                g.user, g.token = user, token  # generator runs outside the request context's normal flow
                save_ai_run("full", {"question": question, "insights": event["result"].get("insights"),
                                     "answer": event["result"].get("answer")})
            yield f"data: {json.dumps(event, default=str)}\n\n"

    return Response(stream_with_context(events()), mimetype='text/event-stream',
                    headers={'Cache-Control': 'no-cache', 'X-Accel-Buffering': 'no'})


@ai_shala_bp.route('/explain-score', methods=['POST'])
@require_auth
def explain_score():
    profile, err = _profile_or_error()
    if err:
        return err
    result = run_xai_only(profile)
    return jsonify({"status": "success", **result})


@ai_shala_bp.route('/stress-test', methods=['POST'])
@require_auth
def stress_test():
    profile, err = _profile_or_error()
    if err:
        return err
    result = run_stress_only(profile)
    return jsonify({"status": "success", **result})
