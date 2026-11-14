import {
  API_BASE,
  apiError,
  apiJson,
  apiOptions,
  guard,
  MAX_QUERY_LENGTH,
} from "@/lib/api";
import { getEntryWithRelationsCached } from "@/lib/db";
import { toPublicWord } from "@/lib/api-shape";

export const dynamic = "force-dynamic";

interface RouteContext {
  params: Promise<{ slug: string }>;
}

export async function GET(req: Request, context: RouteContext) {
  const { rate, rejection } = guard(req);
  if (rejection) return rejection;

  const { slug: rawSlug } = await context.params;
  let slug: string;
  try {
    slug = decodeURIComponent(rawSlug).trim();
  } catch {
    return apiError(req, 400, "invalid_request", "The word could not be decoded.", {}, rate);
  }

  if (!slug) {
    return apiError(req, 400, "invalid_request", "Provide a word: /v1/words/{slug}.", {}, rate);
  }
  if (slug.length > MAX_QUERY_LENGTH) {
    return apiError(
      req,
      400,
      "query_too_long",
      `Words are limited to ${MAX_QUERY_LENGTH} characters.`,
      { maxLength: MAX_QUERY_LENGTH },
      rate,
    );
  }
  if (slug.includes("/")) {
    return apiError(req, 404, "not_found", `No entry for “${slug}”.`, {}, rate);
  }

  const entry = await getEntryWithRelationsCached(slug);
  if (!entry) {
    return apiError(req, 404, "not_found", `No entry for “${slug}”.`, { query: slug }, rate);
  }

  return apiJson(
    req,
    {
      data: toPublicWord(entry),
      links: {
        self: `${API_BASE}/words/${encodeURIComponent(entry.slug)}`,
        web: `https://kamusdaring.web.id/${encodeURIComponent(entry.slug)}`,
        search: `${API_BASE}/search?q=${encodeURIComponent(entry.kata)}`,
      },
      meta: { source: "kbbi-v6", version: "6.1.0" },
    },
    { maxAge: 86_400, rate },
  );
}

export const OPTIONS = () => apiOptions();
