import { API_VERSION, apiJson, apiOptions, guard } from "@/lib/api";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const { rate, rejection } = guard(req);
  if (rejection) return rejection;

  return apiJson(
    req,
    {
      status: "ok",
      service: "kbbi-vi-api",
      version: API_VERSION,
      dictionary: { edition: "KBBI VI", version: "6.1.0" },
      time: new Date().toISOString(),
    },
    { maxAge: 0, rate },
  );
}

export const OPTIONS = () => apiOptions();
