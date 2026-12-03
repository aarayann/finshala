// ═══════════════════════════════════════════════
// API — base URL of the Python (Flask) API and an authenticated fetch.
// Every private endpoint needs the user's Supabase session token.
// ═══════════════════════════════════════════════
import { supabase, isSupabaseConfigured } from "@/lib/supabase";

const DEFAULT_API_URL = "http://localhost:5000";

export const API_BASE: string = (
  (import.meta.env.VITE_API_URL as string | undefined) || DEFAULT_API_URL
).replace(/\/+$/, "");

export const apiUrl = (path: string) => `${API_BASE}${path.startsWith("/") ? path : `/${path}`}`;

/** Error with the server's user-facing message (the API returns {error, message}). */
export class ApiError extends Error {
  constructor(message: string, public status: number, public code?: string) {
    super(message);
  }
}

export async function authHeaders(): Promise<Record<string, string>> {
  if (!isSupabaseConfigured) return {};
  const { data } = await supabase.auth.getSession();
  const token = data.session?.access_token;
  return token ? { Authorization: `Bearer ${token}` } : {};
}

/** fetch() against the Python API with the session token attached. Throws ApiError on non-2xx. */
export async function apiFetch(path: string, init: RequestInit = {}): Promise<Response> {
  const headers = { ...(init.body && !(init.body instanceof FormData) ? { "Content-Type": "application/json" } : {}), ...(await authHeaders()), ...(init.headers as Record<string, string> | undefined) };
  let resp: Response;
  try {
    resp = await fetch(apiUrl(path), { ...init, headers });
  } catch {
    throw new ApiError("Couldn't reach the Finshala server. Check your connection and try again.", 0, "network");
  }
  if (!resp.ok) {
    const body = await resp.clone().json().catch(() => ({}));
    throw new ApiError(body.message || body.error || `Request failed (${resp.status})`, resp.status, body.error);
  }
  return resp;
}

/** POST JSON and parse the JSON reply. */
export async function apiJson<T = unknown>(path: string, body?: unknown): Promise<T> {
  const resp = await apiFetch(path, { method: "POST", body: body === undefined ? undefined : JSON.stringify(body) });
  return resp.json() as Promise<T>;
}

/** Add the session token to an existing fetch init (for call sites that handle errors themselves). */
export async function withAuth(init: RequestInit = {}): Promise<RequestInit> {
  return { ...init, headers: { ...(init.headers as Record<string, string> | undefined), ...(await authHeaders()) } };
}
