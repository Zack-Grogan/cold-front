import { DEFAULT_SERVER_PORT } from "@cold-front/shared";

const GUEST_TOKEN_KEY = "coldfront_guest_token";

export function getServerUrl(): string {
  const params = new URLSearchParams(window.location.search);
  const queryOverride = params.get("server")?.trim();
  if (queryOverride) {
    return queryOverride;
  }

  const envUrl = import.meta.env.VITE_SERVER_URL?.trim();
  if (envUrl) {
    return envUrl;
  }

  const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
  const host = window.location.hostname || "localhost";
  return `${protocol}//${host}:${DEFAULT_SERVER_PORT}`;
}

export function getOrCreateGuestToken(): string {
  try {
    const existing = window.localStorage.getItem(GUEST_TOKEN_KEY);
    if (existing) return existing;
    const created =
      typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
        ? crypto.randomUUID()
        : `guest-${Math.random().toString(36).slice(2, 12)}`;
    window.localStorage.setItem(GUEST_TOKEN_KEY, created);
    return created;
  } catch {
    return `guest-${Math.random().toString(36).slice(2, 12)}`;
  }
}

export function getPreferredName(): string | undefined {
  const params = new URLSearchParams(window.location.search);
  const raw = params.get("name")?.trim();
  return raw ? raw.slice(0, 18) : undefined;
}
