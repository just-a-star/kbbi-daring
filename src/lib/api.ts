/**
 * Shared plumbing for the public KBBI API (v1).
 *
 * Design rules:
 * - JSON only, CORS open, no auth, no keys.
 * - One limit for everyone: 60 requests / minute / IP.
 * - Lookup responses are cacheable for a day at the edge (+ ETag / 304).
 * - Errors are machine-readable and consistent.
 */

export const API_VERSION = "1.0.0";
export const API_BASE = "https://kamusdaring.web.id/v1";

/** Public limit: 60 requests per minute per IP. */
export const RATE_LIMIT = 60;
export const RATE_WINDOW_MS = 60_000;

/** Cursor pagination stops here, so nobody can walk the whole dictionary. */
export const MAX_OFFSET = 100;
export const MAX_LIMIT = 50;
export const DEFAULT_LIMIT = 20;
export const MAX_QUERY_LENGTH = 64;

const CORS_HEADERS: Record<string, string> = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, HEAD, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, If-None-Match",
  "Access-Control-Expose-Headers":
    "ETag, RateLimit-Limit, RateLimit-Remaining, RateLimit-Reset, RateLimit-Policy, Retry-After",
};

export interface RateInfo {
  limit: number;
  remaining: number;
  resetAt: number;
  allowed: boolean;
}

interface Bucket {
  count: number;
  resetAt: number;
}

const buckets = new Map<string, Bucket>();

function prune(now: number) {
  for (const [key, bucket] of buckets) {
    if (bucket.resetAt <= now) buckets.delete(key);
  }
}

/**
 * Simple fixed-window counter, kept in isolate memory.
 * Good enough to stop accidental loops; Cloudflare's edge rate limiting is the
 * hard guarantee (see docs).
 */
export function consumeRate(ip: string): RateInfo {
  const now = Date.now();
  let bucket = buckets.get(ip);

  if (!bucket || bucket.resetAt <= now) {
    bucket = { count: 0, resetAt: now + RATE_WINDOW_MS };
    buckets.set(ip, bucket);
  }

  bucket.count += 1;

  if (buckets.size > 10_000) prune(now);

  return {
    limit: RATE_LIMIT,
    remaining: Math.max(0, RATE_LIMIT - bucket.count),
    resetAt: bucket.resetAt,
    allowed: bucket.count <= RATE_LIMIT,
  };
}

export function clientIp(req: Request): string {
  return (
    req.headers.get("cf-connecting-ip")?.trim() ||
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    req.headers.get("x-real-ip")?.trim() ||
    "unknown"
  );
}

function etagFor(text: string): string {
  let hash = 2166136261;
  for (let i = 0; i < text.length; i += 1) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return `"${(hash >>> 0).toString(16)}-${text.length.toString(16)}"`;
}

function withCommonHeaders(headers: Headers, rate: RateInfo | null) {
  for (const [key, value] of Object.entries(CORS_HEADERS)) headers.set(key, value);
  headers.set("RateLimit-Policy", `${RATE_LIMIT};w=${RATE_WINDOW_MS / 1000}`);
  headers.set("X-Content-Type-Options", "nosniff");
  if (rate) {
    headers.set("RateLimit-Limit", String(rate.limit));
    headers.set("RateLimit-Remaining", String(rate.remaining));
    headers.set(
      "RateLimit-Reset",
      String(Math.max(0, Math.ceil((rate.resetAt - Date.now()) / 1000))),
    );
  }
}

export interface JsonOptions {
  status?: number;
  /** Seconds. 0 disables caching. */
  maxAge?: number;
  rate?: RateInfo | null;
  headers?: Record<string, string>;
}

export function apiJson(req: Request, body: unknown, options: JsonOptions = {}): Response {
  const { status = 200, maxAge = 86_400, rate = null, headers: extra } = options;
  const text = JSON.stringify(body);
  const etag = etagFor(text);

  const headers = new Headers();
  withCommonHeaders(headers, rate);
  headers.set("Content-Type", "application/json; charset=utf-8");
  headers.set(
    "Cache-Control",
    maxAge > 0
      ? `public, max-age=${maxAge}, s-maxage=2592000, stale-while-revalidate=604800`
      : "no-store",
  );
  headers.set("ETag", etag);
  if (extra) for (const [key, value] of Object.entries(extra)) headers.set(key, value);

  const inm = req.headers.get("if-none-match");
  if (inm && (inm === etag || inm.split(",").some((part) => part.trim() === etag))) {
    return new Response(null, { status: 304, headers });
  }

  return new Response(text, { status, headers });
}

export type ApiErrorCode =
  | "not_found"
  | "invalid_request"
  | "query_too_long"
  | "invalid_cursor"
  | "rate_limited"
  | "method_not_allowed"
  | "internal_error";

export function apiError(
  req: Request,
  status: number,
  code: ApiErrorCode,
  message: string,
  extra: Record<string, unknown> = {},
  rate: RateInfo | null = null,
): Response {
  const headers: Record<string, string> = {};
  if (status === 429) {
    const retryAfter = rate
      ? Math.max(1, Math.ceil((rate.resetAt - Date.now()) / 1000))
      : 60;
    headers["Retry-After"] = String(retryAfter);
  }

  return apiJson(
    req,
    {
      error: { code, message, ...extra },
      docs: `${API_BASE}/docs`,
    },
    { status, maxAge: 0, rate, headers },
  );
}

export function apiOptions(): Response {
  const headers = new Headers();
  for (const [key, value] of Object.entries(CORS_HEADERS)) headers.set(key, value);
  headers.set("Access-Control-Max-Age", "86400");
  headers.set("Allow", "GET, HEAD, OPTIONS");
  return new Response(null, { status: 204, headers });
}

export function methodNotAllowed(req: Request, rate: RateInfo | null): Response {
  return apiError(req, 405, "method_not_allowed", "Only GET is supported.", {}, rate);
}

/** Guard used by every handler: rate limit + method check in one place. */
export function guard(req: Request): { rate: RateInfo; rejection: Response | null } {
  const rate = consumeRate(clientIp(req));
  if (req.method !== "GET" && req.method !== "HEAD") {
    return { rate, rejection: methodNotAllowed(req, rate) };
  }
  if (!rate.allowed) {
    return {
      rate,
      rejection: apiError(
        req,
        429,
        "rate_limited",
        `Too many requests. Limit is ${RATE_LIMIT} per minute per IP.`,
        { limit: RATE_LIMIT, window: "60s" },
        rate,
      ),
    };
  }
  return { rate, rejection: null };
}

/* -------------------------------------------------------------------------
   Cursor pagination
   ------------------------------------------------------------------------- */

export interface SearchCursor {
  /** Offset into the ranked result set. */
  o: number;
  /** Query the cursor belongs to. */
  q: string;
}

function toBase64Url(text: string): string {
  const bytes = new TextEncoder().encode(text);
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function fromBase64Url(value: string): string {
  const padded = value.replace(/-/g, "+").replace(/_/g, "/");
  const binary = atob(padded.padEnd(Math.ceil(padded.length / 4) * 4, "="));
  const bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0));
  return new TextDecoder().decode(bytes);
}

export function encodeCursor(cursor: SearchCursor): string {
  return toBase64Url(JSON.stringify(cursor));
}

export function decodeCursor(value: string): SearchCursor | null {
  try {
    const parsed = JSON.parse(fromBase64Url(value)) as Partial<SearchCursor>;
    if (typeof parsed.o !== "number" || typeof parsed.q !== "string") return null;
    return { o: parsed.o, q: parsed.q };
  } catch {
    return null;
  }
}
