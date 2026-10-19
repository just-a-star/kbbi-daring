import { NextRequest, NextResponse } from "next/server";
import { getD1Database } from "@/lib/cloudflare";
import { searchRecommendations } from "@/lib/db";

export async function GET(req: NextRequest) {
  const q = req.nextUrl.searchParams.get("q") || "";
  const db = await getD1Database();
  const t0 = performance.now();
  const payload = await searchRecommendations(db, q);
  const elapsedMs = Number((performance.now() - t0).toFixed(2));

  return NextResponse.json(
    { ...payload, elapsedMs },
    {
      headers: {
        "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400",
      },
    }
  );
}
