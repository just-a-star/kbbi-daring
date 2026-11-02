import { getCloudflareContext } from "@opennextjs/cloudflare";
import type { KVNamespace } from "@cloudflare/workers-types";

export interface HyperdriveBinding {
  connectionString: string;
}

export interface CloudflareEnv {
  HYPERDRIVE?: HyperdriveBinding;
  KBBI_KV?: KVNamespace;
  DATABASE_URL?: string;
}

/**
 * Mengambil PostgreSQL connection string dari Cloudflare Hyperdrive (`HYPERDRIVE`)
 * di lingkungan OpenNext Worker, atau `DATABASE_URL` saat `next dev` lokal.
 *
 * Hyperdrive mempertahankan connection pool hangat di edge dan meng-cache
 * kueri SELECT, sehingga aplikasi tidak perlu mengelola pool sendiri.
 */
export async function getHyperdriveConnectionString(): Promise<string | null> {
  const localOverride = process.env.DATABASE_URL;

  // Detect the actual Workers runtime instead of relying on NODE_ENV.
  // `next start` (and `next dev`) run in Node with NODE_ENV=production, so a
  // NODE_ENV-based guard silently skipped DATABASE_URL and made every page fall
  // back to the 50-entry seed corpus instead of the 194k-row database.
  const isCloudflareWorkers =
    typeof navigator !== "undefined" && /Cloudflare-Workers/i.test(navigator.userAgent || "");

  // Outside Workers, an explicit DATABASE_URL wins over the placeholder
  // `localConnectionString` in wrangler.toml.
  if (localOverride && !isCloudflareWorkers) {
    return localOverride;
  }

  try {
    const ctx = await getCloudflareContext({ async: true });
    const env = ctx?.env as CloudflareEnv | undefined;
    if (env?.HYPERDRIVE?.connectionString) {
      return env.HYPERDRIVE.connectionString;
    }
    if (env?.DATABASE_URL) {
      return env.DATABASE_URL;
    }
  } catch {
    // Fallback di luar konteks OpenNext / Workers
  }
  return localOverride || null;
}

/**
 * Mengambil binding Cloudflare Workers KV (`KBBI_KV`) secara aman.
 * Mengembalikan `null` apabila binding belum dikonfigurasi sehingga aplikasi
 * tetap berjalan dengan Isolate L1 cache + PostgreSQL.
 */
export async function getKBBI_KV(): Promise<KVNamespace | null> {
  try {
    const ctx = await getCloudflareContext({ async: true });
    const env = ctx?.env as CloudflareEnv | undefined;
    if (env?.KBBI_KV) return env.KBBI_KV;
  } catch {
    // Fallback untuk environment standar
  }
  const fallback = (process.env as unknown as { KBBI_KV?: KVNamespace })?.KBBI_KV;
  return fallback || null;
}

/** @deprecated Gunakan `getKBBI_KV()`. Dipertahankan untuk kompatibilitas internal. */
export const getKVNamespace = getKBBI_KV;
