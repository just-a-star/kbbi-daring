import { API_BASE, apiJson, apiOptions, guard } from "@/lib/api";

export const dynamic = "force-dynamic";

const spec = {
  openapi: "3.1.0",
  info: {
    title: "KBBI VI API",
    version: "1.0.0",
    description:
      "Free JSON API for Kamus Besar Bahasa Indonesia (KBBI) Edisi VI. 60 requests per minute per IP.",
    license: {
      name: "Lookup use only — see docs",
      url: `${API_BASE}/docs`,
    },
  },
  servers: [{ url: API_BASE }],
  tags: [
    { name: "dictionary", description: "Word lookups and search" },
    { name: "system", description: "Service metadata" },
  ],
  paths: {
    "/v1": {
      get: {
        tags: ["system"],
        summary: "API index",
        description: "Service metadata, limits and endpoint links.",
        operationId: "getApiIndex",
        responses: {
          "200": { description: "API index", content: { "application/json": { schema: { type: "object" } } } },
        },
      },
    },
    "/v1/words/{slug}": {
      get: {
        tags: ["dictionary"],
        summary: "Look up a word",
        description:
          "Returns one entry by slug. Non-standard spellings (e.g. “apotik”) resolve to the standard entry and report it in `correction`.",
        operationId: "getWord",
        parameters: [
          {
            name: "slug",
            in: "path",
            required: true,
            description: "Word slug, case-insensitive. Max 64 characters.",
            schema: { type: "string", maxLength: 64, examples: ["apotek", "integritas"] },
          },
          {
            name: "If-None-Match",
            in: "header",
            required: false,
            description: "ETag from a previous response; returns 304 when unchanged.",
            schema: { type: "string" },
          },
        ],
        responses: {
          "200": {
            description: "Entry",
            headers: {
              ETag: { schema: { type: "string" } },
              "Cache-Control": { schema: { type: "string" } },
              "RateLimit-Remaining": { schema: { type: "integer" } },
            },
            content: { "application/json": { schema: { $ref: "#/components/schemas/WordResponse" } } },
          },
          "304": { description: "Not modified (ETag matched)" },
          "400": { $ref: "#/components/responses/BadRequest" },
          "404": { $ref: "#/components/responses/NotFound" },
          "429": { $ref: "#/components/responses/TooManyRequests" },
        },
      },
    },
    "/v1/search": {
      get: {
        tags: ["dictionary"],
        summary: "Search the dictionary",
        description:
          "Ranked lookup across exact matches, non-standard forms, prefixes, spelling corrections, and definitions. Cursor-paginated, with a hard depth cap of 100 results.",
        operationId: "searchWords",
        parameters: [
          {
            name: "q",
            in: "query",
            required: true,
            description: "Query, 1–64 characters.",
            schema: { type: "string", maxLength: 64, examples: ["apotek"] },
          },
          {
            name: "limit",
            in: "query",
            required: false,
            description: "Results per page (1–50, default 20).",
            schema: { type: "integer", minimum: 1, maximum: 50, default: 20 },
          },
          {
            name: "cursor",
            in: "query",
            required: false,
            description: "`pagination.nextCursor` from the previous page. Bound to the same `q`.",
            schema: { type: "string" },
          },
        ],
        responses: {
          "200": {
            description: "Ranked results",
            content: { "application/json": { schema: { $ref: "#/components/schemas/SearchResponse" } } },
          },
          "400": { $ref: "#/components/responses/BadRequest" },
          "429": { $ref: "#/components/responses/TooManyRequests" },
        },
      },
    },
    "/health": {
      get: {
        tags: ["system"],
        summary: "Health check",
        description: "Liveness probe. Never cached.",
        operationId: "getHealth",
        responses: {
          "200": {
            description: "Service is up",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    status: { type: "string", examples: ["ok"] },
                    version: { type: "string" },
                    time: { type: "string", format: "date-time" },
                  },
                },
              },
            },
          },
        },
      },
    },
  },
  components: {
    schemas: {
      Sense: {
        type: "object",
        properties: {
          number: { type: "integer" },
          wordClass: { type: ["string", "null"] },
          domain: { type: ["string", "null"] },
          definition: { type: "string" },
          examples: { type: "array", items: { type: "string" } },
        },
      },
      WordResponse: {
        type: "object",
        properties: {
          data: {
            type: "object",
            properties: {
              slug: { type: "string" },
              headword: { type: "string" },
              syllables: { type: "string", examples: ["a·po·tek"] },
              pronunciation: { type: ["string", "null"] },
              etymology: { type: ["string", "null"] },
              root: {
                type: ["object", "null"],
                properties: { slug: { type: "string" }, word: { type: "string" } },
              },
              wordClasses: { type: "array", items: { type: "string" } },
              domains: { type: "array", items: { type: "string" } },
              registers: { type: "array", items: { type: "string" } },
              originLanguages: { type: "array", items: { type: "string" } },
              senses: { type: "array", items: { $ref: "#/components/schemas/Sense" } },
              relations: {
                type: "array",
                items: {
                  type: "object",
                  properties: {
                    slug: { type: "string" },
                    word: { type: "string" },
                    relation: {
                      type: "string",
                      enum: ["derived", "compound", "proverb", "figurative", "variant"],
                    },
                  },
                },
              },
              rhymes: {
                type: "array",
                items: {
                  type: "object",
                  properties: {
                    slug: { type: "string" },
                    headword: { type: "string" },
                    syllables: { type: "string" },
                  },
                },
              },
              correction: {
                type: ["object", "null"],
                properties: {
                  type: { type: "string", enum: ["nonstandard", "typo", "derived"] },
                  input: { type: "string" },
                  canonical: { type: "string" },
                },
              },
            },
          },
          links: { type: "object" },
          meta: { type: "object" },
        },
      },
      SearchResponse: {
        type: "object",
        properties: {
          data: {
            type: "array",
            items: {
              type: "object",
              properties: {
                slug: { type: "string" },
                headword: { type: "string" },
                syllables: { type: "string" },
                match: {
                  type: "string",
                  enum: ["exact", "baku_redirect", "prefix", "typo_correction", "fts"],
                },
                note: { type: ["string", "null"] },
                preview: { type: "string" },
              },
            },
          },
          pagination: {
            type: "object",
            properties: {
              limit: { type: "integer" },
              offset: { type: "integer" },
              returned: { type: "integer" },
              hasMore: { type: "boolean" },
              nextCursor: { type: ["string", "null"] },
              maxDepth: { type: "integer" },
            },
          },
          meta: { type: "object" },
        },
      },
      Error: {
        type: "object",
        properties: {
          error: {
            type: "object",
            properties: {
              code: {
                type: "string",
                enum: [
                  "not_found",
                  "invalid_request",
                  "query_too_long",
                  "invalid_cursor",
                  "rate_limited",
                  "method_not_allowed",
                  "internal_error",
                ],
              },
              message: { type: "string" },
            },
          },
          docs: { type: "string" },
        },
      },
    },
    responses: {
      BadRequest: {
        description: "Invalid request",
        content: { "application/json": { schema: { $ref: "#/components/schemas/Error" } } },
      },
      NotFound: {
        description: "Word not found",
        content: { "application/json": { schema: { $ref: "#/components/schemas/Error" } } },
      },
      TooManyRequests: {
        description: "Rate limit exceeded (60/minute/IP)",
        headers: { "Retry-After": { schema: { type: "integer" } } },
        content: { "application/json": { schema: { $ref: "#/components/schemas/Error" } } },
      },
    },
  },
} as const;

export async function GET(req: Request) {
  const { rate, rejection } = guard(req);
  if (rejection) return rejection;
  return apiJson(req, spec, { maxAge: 86_400, rate });
}

export const OPTIONS = () => apiOptions();
