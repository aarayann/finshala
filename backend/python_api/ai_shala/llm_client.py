# ═══════════════════════════════════════════════
# AI SHALA — Groq LLM client
# Groq exposes an OpenAI-compatible chat completions API.
# There is NO mock or canned fallback: if the model can't be reached the caller
# gets an LLMUnavailable error and must show that honestly to the user.
# ═══════════════════════════════════════════════

import json
import os
import re
import time
from typing import Dict, List, Optional

import httpx

GROQ_BASE_URL = "https://api.groq.com/openai/v1"

# Models available on Groq (Llama models were retired); override with GROQ_MODEL / GROQ_FAST_MODEL.
MODELS = {
    "PRIMARY": os.environ.get("GROQ_MODEL", "openai/gpt-oss-120b"),
    "FAST": os.environ.get("GROQ_FAST_MODEL", "openai/gpt-oss-20b"),
}


class LLMUnavailable(Exception):
    """The AI model could not produce an answer (not configured, rate limited, network…)."""


class LLMClient:
    def __init__(self, api_key: Optional[str] = None):
        self.api_key = api_key if api_key is not None else os.environ.get("GROQ_API_KEY", "")
        self.client = httpx.Client(timeout=60.0)

    @property
    def configured(self) -> bool:
        return bool(self.api_key)

    def chat(
        self,
        messages: List[Dict[str, str]],
        model: Optional[str] = None,
        max_tokens: int = 1024,
        temperature: float = 0.7,
        json_mode: bool = False,
    ) -> Dict:
        """Returns {'text', 'model_used', 'latency_ms'}; raises LLMUnavailable on any failure."""
        if not self.api_key:
            raise LLMUnavailable("The AI service isn't configured on the server (GROQ_API_KEY is missing).")

        model = model or MODELS["PRIMARY"]
        payload = {
            "model": model,
            "messages": messages,
            "max_tokens": max_tokens,
            "temperature": temperature,
        }
        if "gpt-oss" in model:
            # Reasoning models: keep thinking short and leave room for the visible answer
            payload["reasoning_effort"] = "low"
            payload["max_tokens"] = max_tokens + 1024
        if json_mode:
            payload["response_format"] = {"type": "json_object"}

        start = time.time()
        try:
            resp = self.client.post(
                f"{GROQ_BASE_URL}/chat/completions",
                headers={"Authorization": f"Bearer {self.api_key}", "Content-Type": "application/json"},
                json=payload,
            )
        except httpx.HTTPError as e:
            raise LLMUnavailable(f"Couldn't reach the AI service: {e.__class__.__name__}") from e

        if resp.status_code == 401:
            raise LLMUnavailable("The AI service rejected the server's API key.")
        if resp.status_code == 429:
            raise LLMUnavailable("The AI service is rate-limited right now. Please try again in a minute.")
        if resp.status_code >= 400:
            raise LLMUnavailable(f"The AI service returned an error ({resp.status_code}).")

        data = resp.json()
        text = (data.get("choices") or [{}])[0].get("message", {}).get("content", "") or ""
        if not text.strip():
            raise LLMUnavailable("The AI service returned an empty answer.")
        return {
            "text": text.strip(),
            "model_used": data.get("model", model),
            "latency_ms": round((time.time() - start) * 1000),
        }

    def chat_json(
        self,
        messages: List[Dict[str, str]],
        model: Optional[str] = None,
        max_tokens: int = 1024,
        temperature: float = 0.3,
    ) -> Optional[Dict]:
        """Chat expecting a JSON object back. Raises LLMUnavailable; returns None if the JSON can't be parsed."""
        result = self.chat(messages, model, max_tokens, temperature, json_mode=True)
        return self._extract_json(result["text"])

    @staticmethod
    def _extract_json(text: str) -> Optional[Dict]:
        try:
            return json.loads(text)
        except json.JSONDecodeError:
            pass
        match = re.search(r"```(?:json)?\s*([\s\S]*?)```", text)
        if match:
            try:
                return json.loads(match.group(1))
            except json.JSONDecodeError:
                pass
        start, end = text.find("{"), text.rfind("}")
        if start != -1 and end > start:
            try:
                return json.loads(text[start:end + 1])
            except json.JSONDecodeError:
                return None
        return None


_client: Optional[LLMClient] = None


def get_llm_client() -> LLMClient:
    global _client
    if _client is None:
        _client = LLMClient()
        print(f"[AI] Groq {'configured' if _client.configured else 'NOT configured (set GROQ_API_KEY)'}")
    return _client
