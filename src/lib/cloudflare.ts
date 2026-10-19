import { getCloudflareContext } from "@opennextjs/cloudflare";

/**
 * Mengambil binding Cloudflare D1 (`DB`) secara aman di lingkungan
 * OpenNext Cloudflare Worker (Wrangler v4) maupun Next.js local dev.
 * Mengembalikan `null` jika D1 belum di-seed sehingga aplikasi otomatis
 * menggunakan korpus memori bawaan tanpa pernah crash.
 */
export async function getD1Database(): Promise<D1Database | null> {
  try {
    const ctx = await getCloudflareContext({ async: true });
    if (ctx?.env && (ctx.env as Record<string, unknown>).DB) {
      return (ctx.env as { DB: D1Database }).DB;
    }
  } catch {
    // Fallback untuk environment standar
  }
  const fallback = (process.env as unknown as { DB?: D1Database })?.DB;
  return fallback || null;
}
