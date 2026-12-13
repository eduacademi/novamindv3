import { auth } from "./firebase";

export const BYOK_STORAGE_KEY = "x-gemini-api-key";

export class ApiError extends Error {
  status: number;
  requiresUpgrade: boolean;
  constructor(message: string, status: number, requiresUpgrade = false) {
    super(message);
    this.status = status;
    this.requiresUpgrade = requiresUpgrade;
  }
}

/**
 * fetch() wrapper for the NovaMind API: attaches the Firebase ID token and the
 * user's own Gemini key (BYOK) when present. Same signature as fetch.
 */
export async function apiFetch(input: string, init: RequestInit = {}): Promise<Response> {
  const headers = new Headers(init.headers);
  if (init.body && !headers.has("Content-Type") && typeof init.body === "string") {
    headers.set("Content-Type", "application/json");
  }
  try {
    const token = await auth.currentUser?.getIdToken();
    if (token) headers.set("Authorization", `Bearer ${token}`);
  } catch {
    /* offline / token refresh failure: continue unauthenticated */
  }
  const byok = localStorage.getItem(BYOK_STORAGE_KEY);
  if (byok) headers.set("x-gemini-api-key", byok);
  else headers.delete("x-gemini-api-key");
  return fetch(input, { ...init, headers });
}

/** JSON helper that throws ApiError with the server's user-facing message. */
export async function apiJson<T = any>(input: string, init: RequestInit = {}): Promise<T> {
  let res: Response;
  try {
    res = await apiFetch(input, init);
  } catch {
    throw new ApiError("Sunucuya ulaşılamadı. İnternet bağlantınızı kontrol edin.", 0);
  }
  const isJson = res.headers.get("content-type")?.includes("application/json");
  const data = isJson ? await res.json().catch(() => ({})) : {};
  if (!res.ok) {
    throw new ApiError(
      (data as any)?.error || `İstek başarısız oldu (${res.status}).`,
      res.status,
      !!(data as any)?.requiresUpgrade
    );
  }
  return data as T;
}
