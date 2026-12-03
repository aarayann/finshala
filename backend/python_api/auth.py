# ═══════════════════════════════════════════════
# AUTH — Supabase session verification for the Flask API
#
# Every private endpoint requires `Authorization: Bearer <supabase access token>`.
# The token is verified by asking Supabase Auth who it belongs to, and database
# reads are made WITH the user's own token, so Row Level Security still decides
# what they can see. No service-role key is used or needed.
# ═══════════════════════════════════════════════

import os
import time
from functools import wraps
from typing import Optional

import httpx
from flask import g, jsonify, request


def load_env_file(path: str) -> None:
    """Minimal .env loader (KEY=VALUE lines); real environment variables win."""
    if not os.path.exists(path):
        return
    with open(path, encoding="utf-8") as fh:
        for raw in fh:
            line = raw.strip()
            if not line or line.startswith("#") or "=" not in line:
                continue
            key, value = line.split("=", 1)
            os.environ.setdefault(key.strip(), value.strip().strip('"').strip("'"))


def supabase_url() -> str:
    return os.environ.get("SUPABASE_URL", "").rstrip("/")


def supabase_anon_key() -> str:
    return os.environ.get("SUPABASE_ANON_KEY", "")


def auth_configured() -> bool:
    return bool(supabase_url() and supabase_anon_key())


_http = httpx.Client(timeout=10.0)
# token -> (user, expiry). Short cache so each request doesn't round-trip to Supabase.
_token_cache: dict = {}
_CACHE_SECONDS = 60


def _verify_token(token: str) -> Optional[dict]:
    cached = _token_cache.get(token)
    if cached and cached[1] > time.time():
        return cached[0]
    try:
        resp = _http.get(
            f"{supabase_url()}/auth/v1/user",
            headers={"apikey": supabase_anon_key(), "Authorization": f"Bearer {token}"},
        )
    except httpx.HTTPError:
        return None
    if resp.status_code != 200:
        return None
    user = resp.json()
    if len(_token_cache) > 1000:
        _token_cache.clear()
    _token_cache[token] = (user, time.time() + _CACHE_SECONDS)
    return user


def require_auth(fn):
    """Reject the request unless it carries a valid Supabase session; exposes g.user and g.token."""

    @wraps(fn)
    def wrapper(*args, **kwargs):
        if not auth_configured():
            return jsonify({"error": "auth_not_configured",
                            "message": "Sign-in isn't configured on the server yet."}), 503
        header = request.headers.get("Authorization", "")
        token = header[7:].strip() if header.lower().startswith("bearer ") else ""
        if not token:
            return jsonify({"error": "unauthorized", "message": "Please log in to use this feature."}), 401
        user = _verify_token(token)
        if not user:
            return jsonify({"error": "unauthorized", "message": "Your session has expired. Please log in again."}), 401
        g.user = user
        g.token = token
        return fn(*args, **kwargs)

    return wrapper


def rest_headers() -> dict:
    """PostgREST headers acting as the signed-in user (RLS applies)."""
    return {
        "apikey": supabase_anon_key(),
        "Authorization": f"Bearer {g.token}",
        "Content-Type": "application/json",
    }


def load_user_profile() -> Optional[dict]:
    """The signed-in user's saved financial profile from Supabase, or None if they haven't completed it."""
    resp = _http.get(
        f"{supabase_url()}/rest/v1/user_profiles",
        params={"select": "profile", "user_id": f"eq.{g.user['id']}"},
        headers=rest_headers(),
    )
    if resp.status_code != 200:
        raise RuntimeError(f"Couldn't read your profile ({resp.status_code}).")
    rows = resp.json()
    profile = rows[0]["profile"] if rows else None
    return profile if profile and profile.get("profile_completed_at") else None


def save_ai_run(kind: str, payload: dict) -> None:
    """Keep a record of an AI Shala run for the user (best effort)."""
    try:
        _http.post(
            f"{supabase_url()}/rest/v1/ai_runs",
            json={"user_id": g.user["id"], "kind": kind, "result": payload},
            headers={**rest_headers(), "Prefer": "return=minimal"},
        )
    except httpx.HTTPError:
        pass
