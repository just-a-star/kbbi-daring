import { API_BASE, API_VERSION, apiJson, apiOptions, guard } from "@/lib/api";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const { rate, rejection } = guard(req);
  if (rejection) return rejection;

  return apiJson(
    req,
    {
      name: "KBBI VI API",
      version: API_VERSION,
      description: "Free JSON API for KBBI Edisi VI.",
      pricing: { model: "free", forever: true, tiers: 0, billing: false },
      language: "id",
      licence: {
        data: "KBBI Edisi VI — Badan Pengembangan dan Pembinaan Bahasa (Kemendikdasmen)",
        site: "Cermin independen, bukan layanan resmi",
        usage: "Lookups only. Bulk exports and full copies are not offered.",
      },
      rateLimit: {
        requests: 60,
        window: "60s",
        scope: "per IP",
        headers: ["RateLimit-Limit", "RateLimit-Remaining", "RateLimit-Reset"],
      },
      caching: {
        lookup: "public, max-age=86400",
        search: "public, max-age=86400",
        health: "no-store",
        etag: true,
      },
      endpoints: {
        word: `${API_BASE}/words/{slug}`,
        search: `${API_BASE}/search?q={query}`,
        health: "https://kamusdaring.web.id/health",
        openapi: `${API_BASE}/openapi.json`,
        docs: `${API_BASE}/docs`,
      },
    },
    { maxAge: 86_400, rate },
  );
}

export const OPTIONS = () => apiOptions();
