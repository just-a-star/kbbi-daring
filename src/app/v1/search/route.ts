import {
  API_BASE,
  apiError,
  apiJson,
  apiOptions,
  decodeCursor,
  encodeCursor,
  guard,
  DEFAULT_LIMIT,
  MAX_LIMIT,
  MAX_OFFSET,
  MAX_QUERY_LENGTH,
} from "@/lib/api";
import { searchRecommendations } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const { rate, rejection } = guard(req);
  if (rejection) return rejection;

  const url = new URL(req.url);
  const rawQuery = (url.searchParams.get("q") || "").trim();
  const limitParam = url.searchParams.get("limit");
  const cursorParam = url.searchParams.get("cursor");

  if (!rawQuery) {
    return apiError(
      req,
      400,
      "invalid_request",
      "Add a query: /v1/search?q=apotek.",
      { example: `${API_BASE}/search?q=apotek` },
      rate,
    );
  }
  if (rawQuery.length > MAX_QUERY_LENGTH) {
    return apiError(
      req,
      400,
      "query_too_long",
      `Queries are limited to ${MAX_QUERY_LENGTH} characters.`,
      { maxLength: MAX_QUERY_LENGTH },
      rate,
    );
  }

  let limit = DEFAULT_LIMIT;
  if (limitParam !== null) {
    const parsed = Number.parseInt(limitParam, 10);
    if (!Number.isFinite(parsed) || parsed < 1) {
      return apiError(req, 400, "invalid_request", "“limit” must be a positive integer.", {}, rate);
    }
    limit = Math.min(parsed, MAX_LIMIT);
  }

  let offset = 0;
  if (cursorParam) {
    const cursor = decodeCursor(cursorParam);
    if (!cursor) {
      return apiError(req, 400, "invalid_cursor", "The cursor is malformed.", {}, rate);
    }
    if (cursor.q !== rawQuery.toLowerCase()) {
      return apiError(
        req,
        400,
        "invalid_cursor",
        "The cursor belongs to a different query. Start again without a cursor.",
        {},
        rate,
      );
    }
    offset = Math.max(0, Math.min(cursor.o, MAX_OFFSET));
  }

  const result = await searchRecommendations(rawQuery, { limit, offset });
  const nextOffset = offset + result.results.length;
  const hasMore = result.hasMore && nextOffset < MAX_OFFSET;

  return apiJson(
    req,
    {
      data: result.results.map((item) => ({
        slug: item.slug,
        headword: item.kata,
        syllables: item.syllables,
        match: item.matchType.toLowerCase(),
        note: item.note ?? null,
        preview: item.preview,
      })),
      pagination: {
        limit,
        offset,
        returned: result.results.length,
        hasMore,
        nextCursor: hasMore ? encodeCursor({ o: nextOffset, q: rawQuery.toLowerCase() }) : null,
        maxDepth: MAX_OFFSET,
      },
      meta: { query: result.query, source: "kbbi-v6", version: "6.1.0" },
    },
    { maxAge: 86_400, rate },
  );
}

export const OPTIONS = () => apiOptions();
