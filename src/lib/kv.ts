import { getKBBI_KV } from "./cloudflare";

export type CacheSourceBadge = "KV_HIT" | "PG_TO_KV" | "PG_DIRECT" | "FALLBACK_MEMORY";

// In-process isolate L1 memory cache (protects KV read quota within the same Worker isolate)
const ISOLATE_L1_CACHE = new Map<string, { exp: number; data: unknown }>();
const MAX_L1_ITEMS = 500;

export const KV_TTL = {
  LEMMA_SECONDS: 60 * 60 * 24 * 30, // 30 hari (data kamus bersifat statis)
  HUB_SECONDS: 60 * 60 * 24 * 30, // 30 hari untuk /rima, /bidang, /imbuhan, /kelas, /baku
  SEARCH_SECONDS: 60 * 60 * 24 * 7, // 7 hari untuk kueri autocomplete/search
};

export function makeKVKey(namespace: "lemma" | "rhyme" | "bidang" | "imbuhan" | "kelas" | "baku" | "search", identifier: string): string {
  const clean = (identifier || "default").trim().toLowerCase();
  return `kbbi:v5:${namespace}:${clean}`;
}

/**
 * Read-Through + Write-Back Caching dengan Cloudflare Workers KV (`KBBI_KV`) + Isolate L1 Cache:
 * 1. Cek L1 Isolate Memory (0ms, 0 KV reads, 0 PostgreSQL reads).
 * 2. Cek Cloudflare Workers KV (`KBBI_KV.get(key, "json")`) (~1ms di Edge, 0 PostgreSQL reads).
 * 3. Jika KV Miss -> jalankan `fetcher()` (kueri PostgreSQL via Hyperdrive), lalu simpan
 *    ke `KBBI_KV.put()` apabila `shouldCache(result)` bernilai true.
 */
export async function withKVCache<T>(
  key: string,
  ttlSeconds: number,
  fetcher: () => Promise<{ data: T; fromDb: boolean }>,
  shouldCache: (val: T) => boolean = (val) => Boolean(val),
): Promise<{ data: T; source: CacheSourceBadge; latencyMs: number }> {
  const t0 = performance.now();
  const now = Date.now();

  // 1. Check L1 Isolate Memory Cache first
  const l1 = ISOLATE_L1_CACHE.get(key);
  if (l1 && l1.exp > now) {
    return {
      data: l1.data as T,
      source: "KV_HIT",
      latencyMs: Number(Math.max(0.05, performance.now() - t0).toFixed(2)),
    };
  }

  const kv = await getKBBI_KV();

  // 2. Check Cloudflare Workers KV
  if (kv) {
    try {
      const cached = await kv.get<T>(key, "json");
      if (cached !== null && cached !== undefined) {
        if (ISOLATE_L1_CACHE.size >= MAX_L1_ITEMS) {
          const firstKey = ISOLATE_L1_CACHE.keys().next().value;
          if (firstKey) ISOLATE_L1_CACHE.delete(firstKey);
        }
        ISOLATE_L1_CACHE.set(key, { exp: now + 60_000, data: cached });
        return {
          data: cached,
          source: "KV_HIT",
          latencyMs: Number(Math.max(0.1, performance.now() - t0).toFixed(2)),
        };
      }
    } catch {
      // Ignore KV read error and fall back to the PostgreSQL fetcher
    }
  }

  // 3. KV Miss -> Execute PostgreSQL fetcher
  const { data, fromDb } = await fetcher();

  // 4. Write-back to Workers KV & L1 Cache if valid
  if (shouldCache(data)) {
    if (ISOLATE_L1_CACHE.size >= MAX_L1_ITEMS) {
      const firstKey = ISOLATE_L1_CACHE.keys().next().value;
      if (firstKey) ISOLATE_L1_CACHE.delete(firstKey);
    }
    ISOLATE_L1_CACHE.set(key, { exp: now + 60_000, data });

    if (kv) {
      try {
        await kv.put(key, JSON.stringify(data), { expirationTtl: ttlSeconds });
        return {
          data,
          source: "PG_TO_KV",
          latencyMs: Number(Math.max(0.1, performance.now() - t0).toFixed(2)),
        };
      } catch {
        // Ignore KV write error
      }
    }
  }

  return {
    data,
    source: fromDb ? "PG_DIRECT" : "FALLBACK_MEMORY",
    latencyMs: Number(Math.max(0.1, performance.now() - t0).toFixed(2)),
  };
}
