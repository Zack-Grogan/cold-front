import { DEFAULT_SERVER_PORT } from "@cold-front/shared";

const GUEST_TOKEN_KEY = "coldfront_guest_token";
const ALLOWED_PROTOCOLS = new Set(["ws:", "wss:", "http:", "https:"]);

function sanitizeEndpoint(raw: string): string | null {
  try {
    const parsed = new URL(raw);
    if (!ALLOWED_PROTOCOLS.has(parsed.protocol)) {
      return null;
    }
    return parsed.toString().replace(/\/$/, "");
  } catch {
    return null;
  }
}

function isLocalHostname(hostname: string): boolean {
  if (
    hostname === "localhost" ||
    hostname === "127.0.0.1" ||
    hostname === "::1" ||
    hostname === "[::1]"
  ) {
    return true;
  }
  if (/^10\./.test(hostname) || /^192\.168\./.test(hostname)) {
    return true;
  }
  if (/^172\.(1[6-9]|2\d|3[0-1])\./.test(hostname)) {
    return true;
  }
  return false;
}

/**
 * Returns the Colyseus server endpoint when one is explicitly configured
 * (?server= or VITE_SERVER_URL) or when running on a local host.
 * Returns null on static hosting with no external game server attached.
 */
export function getConfiguredServerUrl(): string | null {
  const params = new URLSearchParams(window.location.search);
  const queryOverride = params.get("server")?.trim();
  if (queryOverride) {
    const safe = sanitizeEndpoint(queryOverride);
    if (safe) return safe;
  }

  const envUrl = import.meta.env.VITE_SERVER_URL?.trim();
  if (envUrl) {
    const safe = sanitizeEndpoint(envUrl);
    if (safe) return safe;
  }

  const hostname = window.location.hostname || "localhost";
  if (!isLocalHostname(hostname)) {
    return null;
  }

  const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
  if (window.location.port === "5173") {
    return `${protocol}//${hostname}:${DEFAULT_SERVER_PORT}`;
  }

  return `${protocol}//${window.location.host}`;
}

export function getServerUrl(): string {
  const configured = getConfiguredServerUrl();
  if (configured) return configured;
  const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
  return `${protocol}//${window.location.host}`;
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
