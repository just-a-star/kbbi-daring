import { cache } from "react";
import { Client } from "pg";
import { expandDomainTag, expandLanguageTag, expandRegisterTag, expandWordClass, resolveDomainQuery, resolveDomainAliases, WORD_CLASS_MAP, DOMAIN_TAG_MAP } from "./abbreviations";
import { getHyperdriveConnectionString } from "./cloudflare";
import fallbackCorpusRaw from "./fallback-corpus.json";
import { withKVCache, makeKVKey, KV_TTL, type CacheSourceBadge } from "./kv";
import { truncateAtWord } from "./text";

export interface SenseItem {
  sense_num: number;
  pos_code: string;
  pos_expanded: string;
  bidang_code: string;
  bidang_expanded: string;
  def_raw: string;
  def_expanded: string;
  examples: string[];
}

export interface RelationItem {
  target_slug: string;
  target_display: string;
  rel_type: "turunan" | "gabungan" | "peribahasa" | "kiasan" | "varian" | "dasar";
}

export interface DictionaryEntry {
  slug: string;
  kata: string;
  lema_raw: string;
  syllables: string;
  pelafalan: string;
  etimologi: string;
  dasar_slug: string;
  dasar_kata: string;
  rhyme_suffix: string;
  is_tidak_baku: boolean;
  baku_RedirectFrom?: string;
  baku_PairSlug?: string;
  typo_ResolvedFrom?: string;
  sublemma_ResolvedFrom?: string;
  cache_source?: CacheSourceBadge;
  cache_latencyMs?: number;
  tags_kelas: string[];
  tags_bahasa: Array<{ raw: string; expanded: string }>;
  tags_bidang: Array<{ raw: string; expanded: string }>;
  tags_ragam: Array<{ raw: string; expanded: string }>;
  senses: SenseItem[];
  relations: RelationItem[];
  rhymes: Array<{ slug: string; kata: string; syllables: string }>;
}

export interface PaginatedResult<T> {
  items: T[];
  cacheSource?: CacheSourceBadge;
  cacheLatencyMs?: number;
  totalItems: number;
  totalPages: number;
  currentPage: number;
  pageSize: number;
}

const FALLBACK_ROWS = (fallbackCorpusRaw || []) as Array<Record<string, unknown>>;
const FALLBACK_BY_SLUG = new Map<string, Record<string, unknown>>();
for (const row of FALLBACK_ROWS) {
  FALLBACK_BY_SLUG.set(String(row.slug), row);
}

type PgRow = Record<string, unknown>;

/**
 * Menjalankan callback dengan node-postgres `Client` yang terhubung melalui
 * Cloudflare Hyperdrive. Hyperdrive mengelola connection pool hangat di edge,
 * sehingga client per-request cukup singkat dan aman.
 *
 * Mengembalikan `null` bila DATABASE_URL / binding HYPERDRIVE belum tersedia
 * (mis. saat build statis), sehingga aplikasi otomatis memakai fallback corpus.
 */
async function withPgClient<T>(fn: (client: Client) => Promise<T>): Promise<T | null> {
  const connectionString = await getHyperdriveConnectionString();
  if (!connectionString) return null;

  const client = new Client({
    connectionString,
    connectionTimeoutMillis: 4000,
    query_timeout: 8000,
  });

  // `pg-cloudflare` may reject its pending read stream when we call end().
  // Without a client-level error listener this surfaces as an unhandled
  // rejection in workerd, even though the query already succeeded.
  client.on("error", (err) => {
    if (!/closed|socket/i.test(String(err?.message || ""))) {
      console.error("[Hyperdrive/PostgreSQL Client Error]:", err);
    }
  });

  try {
    await client.connect();
    return await fn(client);
  } catch (err) {
    console.error("[Hyperdrive/PostgreSQL Error]:", err);
    return null;
  } finally {
    try {
      await client.end();
    } catch {
      // Abaikan error penutupan koneksi
    }
  }
}

/**
 * JSONB dikembalikan `pg` sebagai objek JavaScript, sedangkan baris fallback
 * corpus menyimpan JSON sebagai string. Helper ini menangani keduanya.
 */
function parseJsonish<T>(val: unknown, fallback: T): T {
  if (val === null || val === undefined) return fallback;
  if (typeof val === "object") return val as T;
  if (typeof val === "string") {
    try {
      return JSON.parse(val) as T;
    } catch {
      return fallback;
    }
  }
  return fallback;
}

export function slugify(text: string): string {
  const raw = (text || "").trim().toLowerCase();
  if (raw === "à") return "à";
  return (
    raw
      .normalize("NFKD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9\-]+/g, "-")
      .replace(/^-+|-+$/g, "") || raw
  );
}

export function levenshtein(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  const dp: number[][] = Array.from({ length: m + 1 }, () => Array(n + 1).fill(0));
  for (let i = 0; i <= m; i++) dp[i][0] = i;
  for (let j = 0; j <= n; j++) dp[0][j] = j;
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + cost);
    }
  }
  return dp[m][n];
}

function isSyntheticPlaceholderSense(text: string): boolean {
  const t = text.trim().toLowerCase();
  return /^istilah\s+.*?\s+(dalam|dl)\s+bidang\s+.*?\s+(yang|yg)\s+berkaitan\s+(dengan|dng)\s+/i.test(t) || /^makna\s+pokok\s+untuk\s+lema\s+/i.test(t);
}

/**
 * Definisi sublema hasil sintesis ETL lama memakai kalimat:
 *   'Gabungan Kata / Frasa yang berakar pada lema induk "BINTANG" — <definisi induk>'
 * yang membuat setiap sublema menampilkan definisi induk yang terpotong.
 * Helper ini menggantinya dengan label struktural yang jujur dan utuh.
 */
function rewriteSyntheticSublemmaDefinition(text: string): string {
  const trimmed = (text || "").trim();
  const m = trimmed.match(
    /^(Kata Turunan|Gabungan Kata(?:\s*\/\s*Frasa)?)\s+(?:yang\s+)?(?:berakar\s+pada|dari)\s+lema\s+induk\s*["'“«]?([^"'”»—–]+?)["'”»]?\s*(?:—|–|-)\s*/i,
  );
  if (!m) return trimmed;
  const parent = m[2].trim();
  const isDerived = /^Kata Turunan$/i.test(m[1]);
  return isDerived
    ? `Bentuk turunan berimbuhan dari lema «${parent}».`
    : `Gabungan kata (frasa) yang dibentuk dari lema «${parent}».`;
}

/**
 * Runtime Sanitizer & Homograph Splitter (`parseCleanSenseList` & `sanitizeEntrySenses`)
 * =====================================================================================
 * Memperbaiki data lama maupun baru secara langsung di memori:
 * 1. Menghapus semua kurung siku kosong `[]` atau `[ ]`.
 * 2. Menghapus rantai tag yatim di akhir kalimat seperti `| [Nomina / Kata Benda] [Verba / Kata Kerja]`.
 * 3. Memecah makna yang tergabung (seperti pada entri homograf `ABA`:
 *    `panggilan bagi bapak pada golongan menengah [Nomina / Kata Benda] isyarat berupa bunyi ketukan...`)
 *    menjadi butir-butir definisi terpisah yang bersih.
 * 4. Menghapus butir sintetis (`Istilah nomina dalam bidang hukum yang berkaitan dengan aba`)
 *    apabila kata tersebut sudah memiliki definisi asli lainnya.
 */
export function parseCleanSenseList(kata: string, rawMakna: string): Array<{ posLabel: string; bidangLabel: string; text: string }> {
  if (!rawMakna) return [];

  let cleaned = rawMakna
    .replace(/\[\s*\]/g, "")
    // Strip trailing orphan tag chains after pipe e.g. "| [Nomina / Kata Benda] [Verba / Kata Kerja]"
    .replace(/(?:\s*\|\s*(?:\[[^\]]+\]\s*)+)+$/g, "")
    // Turn pipe separators before tags into sense breaks
    .replace(/\s*\|\s*(?=\[|\d+\.\s)/g, " ||| ")
    // Split numbered senses "1. ... 2. ... 3. ..."
    .replace(/(?:^|\s+)\d+\.\s*/g, " ||| ")
    // Split mid-sentence homograph POS tags like "...golongan menengah [Nomina / Kata Benda] isyarat..."
    .replace(
      /([a-z0-9);])\s+(\[(?:Nomina\s*\/\s*Kata\s*Benda|Verba\s*\/\s*Kata\s*Kerja|Adjektiva\s*\/\s*Kata\s*Sifat|Adverbia\s*\/\s*Kata\s*Keterangan|Numeralia\s*\/\s*Kata\s*Bilangan|Partikel\s*\/\s*Kata\s*Tugas|Pronomina\s*\/\s*Kata\s*Ganti|Bentuk\s*Terikat|n|v|a|adv|num|p|pron)\])/gi,
      "$1 ||| $2",
    );

  const rawChunks = cleaned
    .split("|||")
    .map((c) => c.replace(/\s*\|\s*$/g, "").trim())
    .filter(Boolean);

  const parsed: Array<{ posLabel: string; bidangLabel: string; text: string; isSynthetic: boolean }> = [];

  for (let chunk of rawChunks) {
    let posLabel = "";
    let bidangLabel = "";

    while (true) {
      const m = chunk.match(/^\[([^\]]*)\]\s*(.*)$/);
      if (!m) break;
      const tagContent = m[1].trim();
      chunk = m[2].trim();
      if (!tagContent) continue;

      const low = tagContent.toLowerCase();
      if (
        WORD_CLASS_MAP[low] ||
        low.includes("nomina") ||
        low.includes("verba") ||
        low.includes("adjektiva") ||
        low.includes("adverbia") ||
        low.includes("numeralia") ||
        low.includes("partikel") ||
        low.includes("pronomina") ||
        low.includes("bentuk terikat") ||
        low.includes("prefiks") ||
        low.includes("infiks") ||
        low.includes("sufiks") ||
        low.includes("konfiks") ||
        low.includes("sublema") ||
        low.includes("kata turunan") ||
        low.includes("gabungan kata")
      ) {
        if (!posLabel) posLabel = WORD_CLASS_MAP[low] || tagContent;
      } else if (low.startsWith("bidang:") || DOMAIN_TAG_MAP[low]) {
        if (!bidangLabel) {
          bidangLabel = tagContent.replace(/^bidang:\s*/i, "");
          bidangLabel = DOMAIN_TAG_MAP[bidangLabel.toLowerCase()] || bidangLabel;
        }
      } else if (!posLabel) {
        posLabel = tagContent;
      }
    }

    // Strip any leftover trailing orphan tags at the end of a chunk
    chunk = chunk.replace(/(?:\s*\|\s*|\s+)(?:\[[^\]]*\]\s*)+$/g, "").trim();
    if (!chunk) continue;

    parsed.push({
      posLabel,
      bidangLabel,
      text: chunk,
      isSynthetic: isSyntheticPlaceholderSense(chunk),
    });
  }

  // If there is at least 1 real (non-synthetic) sense, remove synthetic placeholder senses!
  const hasReal = parsed.some((p) => !p.isSynthetic);
  const filtered = hasReal ? parsed.filter((p) => !p.isSynthetic) : parsed;

  // "bentuk tidak baku: sorga; syurga" adalah metadata ejaan, bukan makna.
  const noVariantNote = filtered.filter((p) => !/^bentuk tidak baku\b/i.test(p.text));
  const usable = noVariantNote.length > 0 ? noVariantNote : filtered;

  return usable.map(({ posLabel, bidangLabel, text }) => ({
    posLabel,
    bidangLabel,
    text,
  }));
}

function sanitizeEntrySenses(kata: string, rawSenses: SenseItem[], rawMaknaExpanded: string): SenseItem[] {
  const expandedList: SenseItem[] = [];

  for (const s of rawSenses) {
    const cleanDefExp = (s.def_expanded || "")
      .replace(/\[\s*\]/g, "")
      .replace(/(?:\s*\|\s*(?:\[[^\]]+\]\s*)+)+$/g, "")
      .trim();

    // Check if this sense contains merged homographs (e.g. "...golongan menengah [Nomina / Kata Benda] isyarat...")
    const subParts = parseCleanSenseList(kata, `${s.pos_expanded ? `[${s.pos_expanded}] ` : ""}${cleanDefExp}`);

    if (subParts.length > 1) {
      subParts.forEach((sp, idx) => {
        expandedList.push({
          sense_num: expandedList.length + 1,
          pos_code: s.pos_code || "n",
          pos_expanded: sp.posLabel || s.pos_expanded || "",
          bidang_code: idx === 0 ? s.bidang_code : "",
          bidang_expanded: idx === 0 ? s.bidang_expanded || sp.bidangLabel : sp.bidangLabel,
          def_raw: sp.text,
          def_expanded: sp.text,
          examples: idx === 0 ? s.examples || [] : [],
        });
      });
    } else if (subParts.length === 1) {
      const sp = subParts[0];
      expandedList.push({
        sense_num: expandedList.length + 1,
        pos_code: s.pos_code || "",
        pos_expanded: sp.posLabel || s.pos_expanded || "",
        bidang_code: s.bidang_code || "",
        bidang_expanded: s.bidang_expanded || sp.bidangLabel || "",
        def_raw: (s.def_raw || sp.text)
          .replace(/\[\s*\]/g, "")
          .replace(/(?:\s*\|\s*(?:\[[^\]]+\]\s*)+)+$/g, "")
          .trim(),
        def_expanded: sp.text,
        examples: s.examples || [],
      });
    }
  }

  // Filter out synthetic placeholder senses if real senses exist.
  // Juga buang pseudo-makna "bentuk tidak baku: sorga; syurga" yang berasal
  // dari awalan metadata pada kolom makna di ekspor CSV.
  const isNotFoundSense = (text: string) => /^bentuk tidak baku\b/i.test((text || "").trim());
  const hasReal = expandedList.some(
    (item) => !isSyntheticPlaceholderSense(item.def_expanded) && !isNotFoundSense(item.def_expanded),
  );
  const usable = hasReal
    ? expandedList.filter(
        (item) => !isSyntheticPlaceholderSense(item.def_expanded) && !isNotFoundSense(item.def_expanded),
      )
    : expandedList;
  const finalSenses = usable.map((item, idx) => ({
    ...item,
    sense_num: idx + 1,
  }));

  if (finalSenses.length > 0) return finalSenses;

  // Fallback to parsing rawMaknaExpanded
  return parseCleanSenseList(kata, rawMaknaExpanded).map((sp, idx) => ({
    sense_num: idx + 1,
    pos_code: "",
    pos_expanded: sp.posLabel,
    bidang_code: "",
    bidang_expanded: sp.bidangLabel,
    def_raw: sp.text,
    def_expanded: sp.text,
    examples: [],
  }));
}

export function deriveCandidateRootSlugs(slug: string): string[] {
  const out: string[] = [];
  if (slug.includes("-")) {
    const parts = slug.split("-").filter(Boolean);
    if (parts[0] && parts[0].length >= 2) out.push(parts[0]);
    if (parts.length >= 2 && parts[1].length >= 3) out.push(parts[1]);
  }
  let stem = slug.replace(/-(nya|ku|mu|lah|kah)$/g, "");
  stem = stem.replace(/(kan|an|i|nya)$/g, "");
  const prefixes = [
    "memper",
    "diper",
    "keber",
    "keter",
    "meng",
    "meny",
    "mem",
    "men",
    "me",
    "peng",
    "peny",
    "pem",
    "pen",
    "per",
    "pel",
    "pe",
    "ber",
    "bel",
    "be",
    "ter",
    "ke",
    "se",
    "di",
  ];
  for (const p of prefixes) {
    if (stem.startsWith(p) && stem.length - p.length >= 3) {
      const rest = stem.slice(p.length);
      out.push(rest);
      if (p === "meny") out.push("s" + rest);
      if (p === "meng") out.push("k" + rest);
      if (p === "mem") out.push("p" + rest);
      if (p === "men") out.push("t" + rest);
    }
  }
  return Array.from(new Set(out));
}

/**
 * Koreksi kelas kata untuk lema yang salah tag pada ekspor CSV sumber.
 * Contoh: `à` ditandai [n] di CSV, padahal KBBI VI menggolongkannya sebagai
 * partikel/preposisi (makna "kira-kira; tiap-tiap").
 */
const CURATED_POS_OVERRIDES: Record<string, string[]> = {
  "à": ["Partikel / Kata Tugas"],
};

function hydrateEntryRow(lemmaRow: Record<string, unknown>, options?: { typoFrom?: string; sublemmaFrom?: string }): DictionaryEntry {
  const rawBidangList = parseJsonish<string[]>(lemmaRow.tags_bidang_json, []);
  const rawBahasaList = parseJsonish<string[]>(lemmaRow.tags_bahasa_json, []);
  const rawRagamList = parseJsonish<string[]>(lemmaRow.tags_ragam_json, []);
  const rawKelasList = parseJsonish<string[]>(lemmaRow.tags_kelas_json, []);

  const redirectFrom = String(lemmaRow.baku_RedirectFrom ?? lemmaRow.baku_redirect_from ?? "");
  const pairSlug = String(lemmaRow.baku_PairSlug ?? lemmaRow.baku_pair_slug ?? "");
  const kata = String(lemmaRow.kata);
  const canonicalSlug = redirectFrom ? slugify(kata) : String(lemmaRow.slug);

  const seenBidang = new Set<string>();
  const bidangTags: Array<{ raw: string; expanded: string }> = [];
  for (const raw of rawBidangList) {
    const cleanRaw = String(raw || "").trim();
    if (!cleanRaw) continue;
    const expanded = expandDomainTag(cleanRaw);
    if (!seenBidang.has(expanded)) {
      seenBidang.add(expanded);
      bidangTags.push({ raw: cleanRaw.toLowerCase(), expanded });
    }
  }

  const curatedPos = CURATED_POS_OVERRIDES[canonicalSlug];
  const cleanKelas =
    curatedPos ??
    Array.from(new Set(rawKelasList.map((k) => expandWordClass(String(k || ""))).filter(Boolean)));

  const rawSenses = parseJsonish<SenseItem[]>(lemmaRow.senses_json, []);
  const rawMaknaExpanded = String(lemmaRow.makna_expanded || "");
  const entryBidangCodes = new Set(bidangTags.map((b) => b.raw.toLowerCase()));
  const entryBidangLabels = new Set(bidangTags.map((b) => b.expanded.toLowerCase()));

  const cleanSenses = sanitizeEntrySenses(kata, rawSenses, rawMaknaExpanded).map((s) => {
    const fixed = rewriteSyntheticSublemmaDefinition(s.def_expanded);
    const next = fixed === s.def_expanded ? s : { ...s, def_raw: fixed, def_expanded: fixed };
    const withPos =
      curatedPos && curatedPos.length > 0 && next.pos_expanded !== curatedPos[0]
        ? { ...next, pos_code: "p", pos_expanded: curatedPos[0] }
        : next;

    // Tag bidang per-sense ikut terkena pergeseran kolom CSV. Buang badge
    // bidang pada sense bila tidak cocok dengan bidang lema yang sudah
    // dibetulkan (mis. sense "bintang" bertanda Botani).
    if (bidangTags.length === 0) return withPos;
    const code = String(withPos.bidang_code || "").toLowerCase();
    const label = String(withPos.bidang_expanded || "").toLowerCase();
    if (!code && !label) return withPos;
    const matches =
      entryBidangCodes.has(code) ||
      entryBidangLabels.has(label) ||
      entryBidangCodes.has(label);
    return matches ? withPos : { ...withPos, bidang_code: "", bidang_expanded: "" };
  });

  return {
    slug: canonicalSlug,
    kata,
    lema_raw: String(lemmaRow.lema_raw),
    syllables: String(lemmaRow.syllables),
    pelafalan: String(lemmaRow.pelafalan || ""),
    etimologi: String(lemmaRow.etimologi || ""),
    dasar_slug: String(lemmaRow.dasar_slug || ""),
    dasar_kata: String(lemmaRow.dasar_kata || ""),
    rhyme_suffix: String(lemmaRow.rhyme_suffix || ""),
    is_tidak_baku: Boolean(lemmaRow.is_tidak_baku),
    baku_RedirectFrom: redirectFrom || undefined,
    baku_PairSlug: pairSlug || undefined,
    typo_ResolvedFrom: options?.typoFrom || undefined,
    sublemma_ResolvedFrom: options?.sublemmaFrom || undefined,
    tags_kelas: cleanKelas,
    tags_bahasa: rawBahasaList.filter((r) => String(r || "").trim()).map((raw) => ({ raw, expanded: expandLanguageTag(raw) })),
    tags_bidang: bidangTags,
    tags_ragam: rawRagamList.filter((r) => String(r || "").trim()).map((raw) => ({ raw, expanded: expandRegisterTag(raw) })),
    senses: cleanSenses,
    relations: parseJsonish<RelationItem[]>(lemmaRow.relations_json, []),
    rhymes: parseJsonish<Array<{ slug: string; kata: string; syllables: string }>>(lemmaRow.rhymes_json, []),
  };
}

function lookupFallbackEntry(slug: string, decoded: string): DictionaryEntry | null {
  const exact = FALLBACK_BY_SLUG.get(slug);
  if (exact) return hydrateEntryRow(exact);

  for (const cand of deriveCandidateRootSlugs(slug)) {
    const root = FALLBACK_BY_SLUG.get(cand);
    if (root) {
      return hydrateEntryRow(root, { sublemmaFrom: decoded.replace(/-/g, " ") });
    }
  }

  const prefix2 = slug.replace(/[^a-z0-9]/g, "").slice(0, 2);
  if (prefix2.length >= 2) {
    let bestRow: Record<string, unknown> | null = null;
    let bestDist = 99;
    for (const row of FALLBACK_ROWS) {
      if (String(row.prefix_2) === prefix2) {
        const d = levenshtein(slug, String(row.slug));
        if (d < bestDist && d <= 2) {
          bestDist = d;
          bestRow = row;
        }
      }
    }
    if (bestRow) {
      return hydrateEntryRow(bestRow, { typoFrom: decoded });
    }
  }
  return null;
}

export async function getEntryWithRelations(rawSlug: string): Promise<DictionaryEntry | null> {
  const decoded = decodeURIComponent(rawSlug).trim();
  const slug = decoded === "à" ? "à" : slugify(decoded.replace(/·/g, ""));
  if (!slug) return null;

  const kvKey = makeKVKey("lemma", slug);
  const res = await withKVCache<DictionaryEntry | null>(
    kvKey,
    KV_TTL.LEMMA_SECONDS,
    async () => {
      const pgEntry = await getEntryFromPgOrFallback(slug, decoded);
      return { data: pgEntry.entry, fromDb: pgEntry.fromDb };
    },
    (val) => val !== null,
  );

  if (!res.data) return null;
  return {
    ...res.data,
    cache_source: res.source,
    cache_latencyMs: res.latencyMs,
  };
}

async function getEntryFromPgOrFallback(slug: string, decoded: string): Promise<{ entry: DictionaryEntry | null; fromDb: boolean }> {
  const pgResult = await withPgClient(async (client) => {
    // 1. Unique B-Tree lookup on `lemmas.slug` -> exactly 1 row through Hyperdrive.
    const exact = await client.query<PgRow>(`SELECT * FROM lemmas WHERE slug = $1 LIMIT 1`, [slug]);
    if (exact.rows.length > 0) {
      let row = exact.rows[0];

      // Some non-standard forms exist as standalone rows without a redirect
      // marker. Consult baku_map and show the baku entry instead, keeping the
      // original form in the callout on the word page.
      if (!String(row.baku_redirect_from ?? "")) {
        const baku = await client.query<{
          baku_slug: string;
          tidak_baku_kata: string;
          pair_slug: string;
        }>(
          `SELECT baku_slug, tidak_baku_kata, pair_slug
           FROM baku_map
           WHERE tidak_baku_slug = $1
           LIMIT 1`,
          [slug],
        );
        if (baku.rows.length > 0) {
          const target = await client.query<PgRow>(`SELECT * FROM lemmas WHERE slug = $1 LIMIT 1`, [baku.rows[0].baku_slug]);
          if (target.rows.length > 0) {
            row = {
              ...target.rows[0],
              baku_redirect_from: baku.rows[0].tidak_baku_kata,
              baku_pair_slug: baku.rows[0].pair_slug,
            };
          }
        }
      }

      return { row, via: "direct" as const };
    }

    // 2. Morphological root / sublemma resolution using a single array lookup.
    const rootCandidates = deriveCandidateRootSlugs(slug);
    if (rootCandidates.length > 0) {
      const rootRes = await client.query<PgRow>(
        `SELECT * FROM lemmas
         WHERE slug = ANY($1::text[])
         ORDER BY array_position($1::text[], slug)
         LIMIT 1`,
        [rootCandidates],
      );
      if (rootRes.rows.length > 0) {
        return { row: rootRes.rows[0], via: "sublemma" as const };
      }
    }

    // 3. Typo tolerance via pg_trgm (GIN-indexed similarity operator).
    if (slug.length >= 3) {
      const trgm = await client.query<PgRow>(
        `SELECT * FROM lemmas
         WHERE kata % $1
         ORDER BY similarity(kata, $1) DESC, popularity_rank ASC
         LIMIT 1`,
        [decoded.replace(/·/g, "")],
      );
      if (trgm.rows.length > 0) {
        return { row: trgm.rows[0], via: "typo" as const };
      }
    }

    return null;
  });

  if (pgResult) {
    return {
      entry: hydrateEntryRow(pgResult.row, {
        sublemmaFrom: pgResult.via === "sublemma" ? decoded.replace(/-/g, " ") : undefined,
        typoFrom: pgResult.via === "typo" ? decoded : undefined,
      }),
      fromDb: true,
    };
  }

  return { entry: lookupFallbackEntry(slug, decoded), fromDb: false };
}

export const getEntryWithRelationsCached = cache(getEntryWithRelations);

export async function searchRecommendations(
  rawQuery: string,
  options: { limit?: number; offset?: number } = {},
) {
  const q = rawQuery.trim().toLowerCase().replace(/·/g, "");
  const limit = Math.min(Math.max(options.limit ?? 10, 1), 50);
  const offset = Math.max(options.offset ?? 0, 0);
  if (!q) return { query: q, results: [], hasMore: false };

  const alpha = q.replace(/[^a-z0-9]/g, "");
  const prefix3 = alpha.slice(0, 3);
  const prefix2 = alpha.slice(0, 2);
  // How many ranked candidates we need before slicing the requested window.
  const need = Math.min(offset + limit, 60);

  // Tier 1-4 executed in a single Hyperdrive connection:
  // exact -> prefix (B-Tree) -> baku_map -> pg_trgm -> full-text search.
  const pgRows = await withPgClient(async (client) => {
    const out: any[] = [];

    // Non-standard form -> baku entry (takes precedence over the exact row).
    const bakuRes = await client.query(
      `SELECT b.baku_slug AS slug, b.baku_kata AS kata, l.syllables,
              l.dasar_kata, l.makna_expanded,
              b.tidak_baku_kata AS "baku_RedirectFrom",
              'BAKU_REDIRECT' AS "_match"
       FROM baku_map b
       JOIN lemmas l ON l.slug = b.baku_slug
       WHERE b.tidak_baku_slug = $1 OR b.tidak_baku_slug LIKE $2
       ORDER BY CASE WHEN b.tidak_baku_slug = $1 THEN 0 ELSE 1 END
       LIMIT 3`,
      [q, `${q}%`],
    );
    out.push(...bakuRes.rows);

    const exactRes = await client.query(
      `SELECT l.slug, l.kata, l.syllables, l.dasar_kata, l.makna_expanded,
              l.baku_redirect_from AS "baku_RedirectFrom", 'EXACT' AS "_match"
       FROM lemmas l
       WHERE l.slug = $1
         AND NOT EXISTS (
           SELECT 1 FROM baku_map b WHERE b.tidak_baku_slug = l.slug
         )
       LIMIT 1`,
      [q],
    );
    out.push(...exactRes.rows);

    const prefixColumn = alpha.length >= 3 ? "prefix_3" : "prefix_2";
    const prefixValue = alpha.length >= 3 ? prefix3 : prefix2;
    // The prefix_N column is a coarse 3-character bucket. Require the actual
    // headword to start with the query so typo queries fall through to pg_trgm
    // instead of returning unrelated "int..." words.
    const prefixRes = await client.query(
      `SELECT slug, kata, syllables, dasar_kata, makna_expanded,
              baku_redirect_from AS "baku_RedirectFrom", 'PREFIX' AS "_match"
       FROM lemmas
       WHERE ${prefixColumn} = $1
         AND slug <> $2
         AND (slug LIKE $3 OR lower(kata) LIKE $3)
       ORDER BY popularity_rank ASC, slug ASC
       LIMIT $4`,
      [prefixValue, q, `${alpha}%`, Math.max(8, need)],
    );
    out.push(...prefixRes.rows);

    if (out.length < 5 && q.length >= 3) {
      const trgmRes = await client.query(
        `SELECT l.slug, l.kata, l.syllables, l.makna_expanded,
                similarity(l.kata, $1) AS sim, 'TYPO_CORRECTION' AS "_match"
         FROM lemmas l
         WHERE l.kata % $1
           AND NOT EXISTS (
             SELECT 1 FROM baku_map b WHERE b.tidak_baku_slug = l.slug
           )
         ORDER BY sim DESC, l.popularity_rank ASC
         LIMIT 5`,
        [q],
      );
      out.push(...trgmRes.rows);
    }

    if (out.length < 5) {
      const ftsRes = await client.query(
        `SELECT l.slug, l.kata, l.syllables, l.makna_expanded, 'FTS' AS "_match"
         FROM lemmas l
         WHERE l.fts_doc @@ plainto_tsquery('simple', $1)
           AND NOT EXISTS (
             SELECT 1 FROM baku_map b WHERE b.tidak_baku_slug = l.slug
           )
         ORDER BY l.popularity_rank ASC, l.slug ASC
         LIMIT 5`,
        [q],
      );
      out.push(...ftsRes.rows);
    }

    return out;
  });

  let rows: any[] = pgRows && pgRows.length > 0 ? pgRows : [];
  const fromDb = rows.length > 0;

  if (rows.length === 0) {
    rows = FALLBACK_ROWS.filter((r) => String(r.slug) === q || String(r.prefix_3) === prefix3 || String(r.prefix_2) === prefix2 || String(r.slug).startsWith(q))
      .slice(0, Math.max(10, need))
      .map((r) => ({
        ...r,
        _match: String(r.slug) === q ? "EXACT" : "PREFIX",
      }));
  }

  const seen = new Set<string>();
  const combined: Array<{
    slug: string;
    kata: string;
    syllables: string;
    matchType: "EXACT" | "BAKU_REDIRECT" | "PREFIX" | "TYPO_CORRECTION" | "FTS";
    note?: string;
    preview: string;
  }> = [];

  for (const row of rows) {
    const redirectFrom = row.baku_RedirectFrom ?? row.baku_redirect_from ?? "";
    const targetSlug = redirectFrom ? slugify(String(row.kata)) : String(row.slug);
    if (seen.has(targetSlug)) continue;
    seen.add(targetSlug);

    const declared = String(row._match || "");
    const isBakuRedirect = Boolean(redirectFrom) || declared === "BAKU_REDIRECT";
    // Preview is plain prose: no bracket tags, no class labels (the tag is
    // rendered separately next to the headword).
    const cleanPrev = parseCleanSenseList(String(row.kata), String(row.makna_expanded || ""))
      .map((s) => s.text)
      .join(" · ");

    let matchType: "EXACT" | "BAKU_REDIRECT" | "PREFIX" | "TYPO_CORRECTION" | "FTS" = "PREFIX";
    if (isBakuRedirect) matchType = "BAKU_REDIRECT";
    else if (declared === "EXACT") matchType = "EXACT";
    else if (declared === "TYPO_CORRECTION") matchType = "TYPO_CORRECTION";
    else if (declared === "FTS") matchType = "FTS";

    let note: string | undefined;
    if (isBakuRedirect) {
      note = `Tidak baku — gunakan ${row.kata}`;
    } else if (declared === "TYPO_CORRECTION") {
      const pct = Math.round(Number(row.sim || 0) * 100);
      note = `Kemiripan ejaan: ${pct}%`;
    } else if (declared === "FTS") {
      note = "Cocok pada definisi";
    } else if (row.dasar_kata) {
      note = `Kata dasar: ${row.dasar_kata}`;
    }

    combined.push({
      slug: targetSlug,
      kata: String(row.kata),
      syllables: String(row.syllables || row.kata),
      matchType,
      note,
      preview: truncateAtWord(cleanPrev, 95),
    });
  }

  // Offline fallback: Levenshtein only when PostgreSQL is not reachable.
  if (combined.length === 0 && !fromDb && prefix2.length >= 2) {
    const scored = FALLBACK_ROWS.filter((r) => String(r.prefix_2) === prefix2)
      .map((row) => ({ row, dist: levenshtein(q, String(row.slug)) }))
      .filter((entry) => entry.dist <= 3)
      .sort((a, b) => a.dist - b.dist);

    for (const s of scored.slice(0, 5)) {
      const sSlug = String(s.row.slug);
      if (seen.has(sSlug)) continue;
      seen.add(sSlug);
      combined.push({
        slug: sSlug,
        kata: String(s.row.kata),
        syllables: String(s.row.syllables || s.row.kata),
        matchType: "TYPO_CORRECTION",
        note: "Ejaan dikoreksi",
        preview: truncateAtWord(
          String(s.row.makna_expanded || "")
            .replace(/\[[^\]]*\]/g, " ")
            .replace(/\s{2,}/g, " ")
            .trim(),
          95,
        ),
      });
    }
  }

  const window = combined.slice(offset, offset + limit);
  return {
    query: q,
    results: window,
    hasMore: combined.length > offset + limit,
  };
}

function paginateArray<T>(all: T[], page: number, pageSize: number): PaginatedResult<T> {
  const safeSize = Math.max(1, pageSize);
  const totalItems = all.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / safeSize));
  const currentPage = Math.min(Math.max(1, page || 1), totalPages);
  const start = (currentPage - 1) * safeSize;
  return {
    items: all.slice(start, start + safeSize),
    totalItems,
    totalPages,
    currentPage,
    pageSize: safeSize,
  };
}

export interface BakuVariant {
  slug: string;
  kata: string;
  pairSlug: string;
}

export interface BakuGroup {
  bakuSlug: string;
  bakuKata: string;
  syllables: string;
  maknaExpanded: string;
  variants: BakuVariant[];
}

/**
 * Singkatan/akronim seperti "3M" vs "TIGA M" bukan pasangan baku vs tidak baku.
 * Pasangan seperti itu dibuang dari indeks agar tabel tetap berisi ejaan yang
 * benar-benar dibandingkan KBBI.
 */
function isAbbreviationLike(text: string): boolean {
  return /\d/.test(text);
}

export async function getBakuPairsList(filterQuery = "", page = 1, pageSize = 20) {
  type BakuDbRow = {
    bakuSlug: string;
    bakuKata: string;
    syllables: string;
    maknaExpanded: string;
    variants: BakuVariant[] | string;
  };

  let all: BakuGroup[] = [];

  const pgRows = await withPgClient(async (client) => {
    const res = await client.query<BakuDbRow>(
      `SELECT b.baku_slug AS "bakuSlug",
              b.baku_kata AS "bakuKata",
              coalesce(l.syllables, b.baku_kata) AS syllables,
              coalesce(l.makna_expanded, '') AS "maknaExpanded",
              json_agg(
                json_build_object(
                  'slug', b.tidak_baku_slug,
                  'kata', b.tidak_baku_kata,
                  'pairSlug', b.pair_slug
                ) ORDER BY b.tidak_baku_kata
              ) AS variants
       FROM baku_map b
       LEFT JOIN lemmas l ON l.slug = b.baku_slug
       GROUP BY b.baku_slug, b.baku_kata, l.syllables, l.makna_expanded
       ORDER BY b.baku_slug ASC`,
    );
    return res.rows;
  });

  if (pgRows) {
    all = pgRows.map((row) => ({
      bakuSlug: row.bakuSlug,
      bakuKata: row.bakuKata,
      syllables: row.syllables,
      maknaExpanded: row.maknaExpanded,
      variants: parseJsonish<BakuVariant[]>(row.variants, []),
    }));
  }

  if (all.length === 0) {
    const grouped = new Map<string, BakuGroup>();
    for (const r of FALLBACK_ROWS.filter((x) => Number(x.is_tidak_baku) === 1)) {
      const bakuKata = String(r.kata);
      const key = slugify(bakuKata);
      const group = grouped.get(key) || {
        bakuSlug: key,
        bakuKata,
        syllables: String(r.syllables || ""),
        maknaExpanded: String(r.makna_expanded || ""),
        variants: [],
      };
      group.variants.push({
        slug: String(r.slug),
        kata: String(r.baku_RedirectFrom || r.kata),
        pairSlug: String(r.baku_PairSlug || ""),
      });
      grouped.set(key, group);
    }
    all = Array.from(grouped.values());
  }

  // Buang pasangan singkatan dan gabungkan varian ganda ke satu baris baku.
  const normalized = all
    .filter((group) => !isAbbreviationLike(group.bakuKata))
    .map((group) => ({
      ...group,
      variants: group.variants.filter((v) => !isAbbreviationLike(v.kata)),
    }))
    .filter((group) => group.variants.length > 0);

  const q = filterQuery.trim().toLowerCase();
  const filtered = q
    ? normalized.filter(
        (g) =>
          g.bakuKata.toLowerCase().includes(q) ||
          g.bakuSlug.includes(q) ||
          g.variants.some((v) => v.kata.toLowerCase().includes(q) || v.slug.includes(q)),
      )
    : normalized;

  return paginateArray(filtered, page, pageSize);
}

export async function getEntriesByRhyme(rawSuku: string, page = 1, pageSize = 20) {
  const suku = decodeURIComponent(rawSuku).trim().toLowerCase().replace(/^-/, "");
  const safeSize = Math.max(1, pageSize);
  if (!suku) return { suku, ...paginateArray([], page, safeSize) };

  type RhymeRow = {
    slug: string;
    kata: string;
    syllables: string;
    pelafalan: string;
    makna_expanded: string;
  };

  const dbResult = await withPgClient(async (client) => {
    const countRes = await client.query<{ total: number }>(
      `SELECT count(*)::int AS total FROM lemmas
       WHERE rhyme_suffix = $1 AND is_tidak_baku = FALSE`,
      [suku],
    );
    const total = Number(countRes.rows[0]?.total || 0);
    if (total === 0) return { rows: [] as RhymeRow[], total, currentPage: 1 };

    const totalPages = Math.max(1, Math.ceil(total / safeSize));
    const currentPage = Math.min(Math.max(1, page || 1), totalPages);
    const rowsRes = await client.query<RhymeRow>(
      `SELECT slug, kata, syllables, pelafalan, makna_expanded
       FROM lemmas
       WHERE rhyme_suffix = $1 AND is_tidak_baku = FALSE
       ORDER BY popularity_rank ASC, slug ASC
       LIMIT $2 OFFSET $3`,
      [suku, safeSize, (currentPage - 1) * safeSize],
    );
    return { rows: rowsRes.rows, total, currentPage };
  });

  if (dbResult && dbResult.total > 0) {
    return {
      suku,
      items: dbResult.rows,
      totalItems: dbResult.total,
      totalPages: Math.max(1, Math.ceil(dbResult.total / safeSize)),
      currentPage: dbResult.currentPage,
      pageSize: safeSize,
    };
  }

  const items = FALLBACK_ROWS.filter(
    (r) => String(r.rhyme_suffix) === suku && Number(r.is_tidak_baku) === 0,
  ).map((r) => ({
    slug: String(r.slug),
    kata: String(r.kata),
    syllables: String(r.syllables),
    pelafalan: String(r.pelafalan || ""),
    makna_expanded: String(r.makna_expanded),
  }));

  return { suku, ...paginateArray(items, page, safeSize) };
}

export async function getEntriesByBidang(rawTag: string, page = 1, pageSize = 20) {
  const resolved = resolveDomainQuery(rawTag);
  const safeSize = Math.max(1, pageSize);

  type BidangRow = {
    slug: string;
    kata: string;
    syllables: string;
    makna_expanded: string;
    tags_bidang_json: unknown;
  };

  // Satu bidang bisa punya beberapa kode (mis. Astronomi = astron/astro/
  // astronomi). Semua alias ikut dicocokkan agar jumlah entri konsisten.
  // PENTING: jangan pernah memakai `@> '[]'` sebagai fallback — array kosong
  // adalah subset dari SEMUA array sehingga seluruh 194k lema ikut cocok.
  const tokens = Array.from(
    new Set(
      [resolved.code, resolved.expanded, ...resolveDomainAliases(resolved.expanded)]
        .map((t) => String(t || "").trim())
        .filter(Boolean),
    ),
  );

  const normTokens = Array.from(new Set(tokens.map((t) => t.toLowerCase())));

  const dbResult = await withPgClient(async (client) => {
    const posLabelsExpr = `jsonb_path_query_array(senses_json, '$[*].pos_expanded ? (@ != "")')`;

    // Bentuk terikat (a-, ber-, -an, ...) tidak punya bidang ilmu; tag bidang
    // pada baris imbuhan di CSV sumber adalah derau (mis. a- bertag biologi).
    const notAffix = `NOT (
      ${posLabelsExpr} @> '["Bentuk Terikat"]'::jsonb
      OR tags_kelas_json @> '["Prefiks / Awalan"]'::jsonb
      OR tags_kelas_json @> '["Infiks / Sisipan"]'::jsonb
      OR tags_kelas_json @> '["Sufiks / Akhiran"]'::jsonb
      OR tags_kelas_json @> '["Konfiks / Imbuhan Gabung"]'::jsonb
    )`;

    const countRes = await client.query<{ total: number }>(
      `SELECT count(*)::int AS total FROM lemmas
       WHERE is_tidak_baku = FALSE AND bidang_norm && $1::text[] AND ${notAffix}`,
      [normTokens],
    );
    const total = Number(countRes.rows[0]?.total || 0);
    if (total === 0) return { rows: [] as BidangRow[], total, currentPage: 1 };

    const totalPages = Math.max(1, Math.ceil(total / safeSize));
    const currentPage = Math.min(Math.max(1, page || 1), totalPages);

    const rowsRes = await client.query<BidangRow>(
      `SELECT slug, kata, syllables, makna_expanded, tags_bidang_json
       FROM lemmas
       WHERE is_tidak_baku = FALSE AND bidang_norm && $1::text[] AND ${notAffix}
       ORDER BY popularity_rank ASC, slug ASC
       LIMIT $2 OFFSET $3`,
      [normTokens, safeSize, (currentPage - 1) * safeSize],
    );
    return { rows: rowsRes.rows, total, currentPage };
  });

  if (dbResult && dbResult.total > 0) {
    return {
      tag: resolved.code,
      expanded: resolved.expanded,
      items: dbResult.rows,
      totalItems: dbResult.total,
      totalPages: Math.max(1, Math.ceil(dbResult.total / safeSize)),
      currentPage: dbResult.currentPage,
      pageSize: safeSize,
    };
  }

  const tokenSet = new Set(tokens.map((t) => t.toLowerCase()));
  const items = FALLBACK_ROWS.filter((r) => {
    if (Number(r.is_tidak_baku) !== 0) return false;
    const tags = parseJsonish<string[]>(r.tags_bidang_json, []);
    return tags.some((t) => tokenSet.has(String(t).toLowerCase()));
  }).map((r) => ({
    slug: String(r.slug),
    kata: String(r.kata),
    syllables: String(r.syllables),
    makna_expanded: String(r.makna_expanded),
    tags_bidang_json: String(r.tags_bidang_json),
  }));

  return {
    tag: resolved.code,
    expanded: resolved.expanded,
    ...paginateArray(items, page, safeSize),
  };
}

export async function getEntriesByImbuhan(rawSlug: string, page = 1, pageSize = 20) {
  const clean = decodeURIComponent(rawSlug).trim().toLowerCase().replace(/^-|-$/g, "");
  const suffixMap: Record<string, string> = {
    isasi: "si",
    si: "si",
    tas: "tas",
    an: "an",
    kan: "an",
    i: "i",
    "ke-an": "an",
    "pen-an": "an",
    "per-an": "an",
    "se-nya": "an",
    klitika: "an",
    "serapan-arab": "wi",
    "serapan-sanskerta": "wan",
    "serapan-inggris": "if",
  };
  const isSuffix = Boolean(suffixMap[clean]);
  const sfx = suffixMap[clean] || clean;
  const p2 = clean === "ber" ? "be" : clean === "ter" ? "te" : clean === "per" ? "pe" : clean.slice(0, 2);
  const safeSize = Math.max(1, pageSize);
  const filterColumn = isSuffix ? "rhyme_suffix" : "prefix_2";
  const filterValue = isSuffix ? sfx : p2;

  type ImbuhanRow = {
    slug: string;
    kata: string;
    syllables: string;
    dasar_kata: string;
    makna_expanded: string;
  };

  const dbResult = await withPgClient(async (client) => {
    const countRes = await client.query<{ total: number }>(
      `SELECT count(*)::int AS total FROM lemmas
       WHERE ${filterColumn} = $1 AND is_tidak_baku = FALSE`,
      [filterValue],
    );
    const total = Number(countRes.rows[0]?.total || 0);
    if (total === 0) return { rows: [] as ImbuhanRow[], total, currentPage: 1 };

    const totalPages = Math.max(1, Math.ceil(total / safeSize));
    const currentPage = Math.min(Math.max(1, page || 1), totalPages);
    const rowsRes = await client.query<ImbuhanRow>(
      `SELECT slug, kata, syllables, dasar_kata, makna_expanded
       FROM lemmas
       WHERE ${filterColumn} = $1 AND is_tidak_baku = FALSE
       ORDER BY popularity_rank ASC, slug ASC
       LIMIT $2 OFFSET $3`,
      [filterValue, safeSize, (currentPage - 1) * safeSize],
    );
    return { rows: rowsRes.rows, total, currentPage };
  });

  if (dbResult && dbResult.total > 0) {
    return {
      slug: clean,
      type: isSuffix ? "Akhiran / Konfiks / Serapan" : "Awalan / Prefiks",
      items: dbResult.rows,
      totalItems: dbResult.total,
      totalPages: Math.max(1, Math.ceil(dbResult.total / safeSize)),
      currentPage: dbResult.currentPage,
      pageSize: safeSize,
    };
  }

  let items: ImbuhanRow[] = [];

  if (items.length === 0) {
    items = FALLBACK_ROWS.filter((r) => {
      if (Number(r.is_tidak_baku) !== 0) return false;
      if (clean === "serapan-arab") {
        return ["manusiawi", "alamiah"].includes(String(r.slug)) || String(r.rhyme_suffix) === "wi" || String(r.rhyme_suffix) === "ah";
      }
      if (clean === "serapan-sanskerta") {
        return ["wartawan", "budiman"].includes(String(r.slug)) || String(r.rhyme_suffix) === "wan" || String(r.rhyme_suffix) === "man";
      }
      if (clean === "serapan-inggris") {
        return (
          ["deskriptif", "integritas", "kualitas", "aktivitas"].includes(String(r.slug)) || String(r.rhyme_suffix) === "if" || String(r.rhyme_suffix) === "tas"
        );
      }
      return isSuffix ? String(r.rhyme_suffix) === sfx : String(r.prefix_2) === p2;
    }).map((r) => ({
      slug: String(r.slug),
      kata: String(r.kata),
      syllables: String(r.syllables),
      dasar_kata: String(r.dasar_kata || ""),
      makna_expanded: String(r.makna_expanded),
    }));
  }

  return {
    slug: clean,
    type: isSuffix ? "Akhiran / Konfiks / Serapan" : "Awalan / Prefiks",
    ...paginateArray(items, page, pageSize),
  };
}

/**
 * Kelas kata yang benar-benar dipakai sebagai hub indeks `/kelas/[slug]`.
 * Label morfologis seperti "Infiks Pembentuk Verba" TIDAK termasuk: entri
 * imbuhan tidak boleh muncul di indeks Verba/Nomina hanya karena namanya
 * mengandung kata "verba" atau "nomina".
 */
const CANONICAL_KELAS = new Set([
  "Nomina / Kata Benda",
  "Verba / Kata Kerja",
  "Adjektiva / Kata Sifat",
  "Adverbia / Kata Keterangan",
  "Numeralia / Kata Bilangan",
  "Pronomina / Kata Ganti",
  "Partikel / Kata Tugas",
  "Bentuk Terikat",
  "Klitik",
]);

type KelasRow = {
  slug: string;
  kata: string;
  syllables: string;
  dasar_kata: string;
  makna_expanded: string;
  tags_kelas_json: unknown;
};

function fallbackRowMatchesKelas(row: Record<string, unknown>, kelasLabel: string): boolean {
  if (Number(row.is_tidak_baku) !== 0) return false;
  const override = CURATED_POS_OVERRIDES[String(row.slug)];
  if (override) return override.includes(kelasLabel);
  const senses = parseJsonish<SenseItem[]>(row.senses_json, []);
  const senseLabels = senses.map((s) => String(s.pos_expanded || "").trim()).filter(Boolean);
  // Kelas kata pada indeks ditentukan oleh tag POS di dalam definisi (senses),
  // karena kolom `tags_kelas` pada ekspor CSV sering tidak akurat.
  if (senseLabels.length > 0) return senseLabels.includes(kelasLabel);
  const tags = parseJsonish<string[]>(row.tags_kelas_json, []);
  return tags.map((t) => expandWordClass(String(t))).includes(kelasLabel);
}

export async function getEntriesByKelas(rawSlug: string, page = 1, pageSize = 20) {
  const clean = decodeURIComponent(rawSlug).trim().toLowerCase().replace(/-/g, " ");
  const expandedClass = expandWordClass(clean) || clean;
  const safeSize = Math.max(1, pageSize);

  if (!CANONICAL_KELAS.has(expandedClass)) {
    return {
      slug: clean,
      items: [] as KelasRow[],
      totalItems: 0,
      totalPages: 1,
      currentPage: 1,
      pageSize: safeSize,
    };
  }

  // Lema dengan koreksi kelas kata manual: ditarik masuk ke kelas yang benar
  // dan dikeluarkan dari kelas yang salah tag di sumber data.
  const overrideIn = Object.entries(CURATED_POS_OVERRIDES)
    .filter(([, labels]) => labels.includes(expandedClass))
    .map(([slug]) => slug);
  const overrideOut = Object.entries(CURATED_POS_OVERRIDES)
    .filter(([, labels]) => !labels.includes(expandedClass))
    .map(([slug]) => slug);

  const dbResult = await withPgClient(async (client) => {
    // Kelas kata diambil dari tag POS di dalam definisi. Ekspresi di bawah
    // persis sama dengan `idx_lemmas_pos_exp_gin` agar bisa memakai GIN index
    // (jsonb_array_elements per baris terlalu lambat: >5 detik untuk 194k lema).
    const posArrayExpr = `jsonb_path_query_array(senses_json, '$[*].pos_expanded ? (@ != "")')`;
    const kelasFilter = `is_tidak_baku = FALSE
         AND jsonb_typeof(senses_json) = 'array'
         AND slug <> ALL($2::text[])
         AND (
           ${posArrayExpr} @> $1::jsonb
           OR (
             jsonb_array_length(${posArrayExpr}) = 0
             AND tags_kelas_json @> $1::jsonb
           )
           OR slug = ANY($3::text[])
         )`;
    const params = [JSON.stringify([expandedClass]), overrideOut, overrideIn];

    const countRes = await client.query<{ total: number }>(
      `SELECT count(*)::int AS total FROM lemmas WHERE ${kelasFilter}`,
      params,
    );
    const total = Number(countRes.rows[0]?.total || 0);
    if (total === 0) return { rows: [] as KelasRow[], total, currentPage: 1 };

    const totalPages = Math.max(1, Math.ceil(total / safeSize));
    const currentPage = Math.min(Math.max(1, page || 1), totalPages);
    const offset = (currentPage - 1) * safeSize;

    const rowsRes = await client.query<KelasRow>(
      `SELECT slug, kata, syllables, dasar_kata, makna_expanded, tags_kelas_json
       FROM lemmas
       WHERE ${kelasFilter}
       ORDER BY popularity_rank ASC, slug ASC
       LIMIT $4 OFFSET $5`,
      [...params, safeSize, offset],
    );
    return { rows: rowsRes.rows, total, currentPage };
  });

  if (dbResult && dbResult.total > 0) {
    return {
      slug: clean,
      items: dbResult.rows,
      totalItems: dbResult.total,
      totalPages: Math.max(1, Math.ceil(dbResult.total / safeSize)),
      currentPage: dbResult.currentPage,
      pageSize: safeSize,
    };
  }

  const items = FALLBACK_ROWS.filter((r) => fallbackRowMatchesKelas(r, expandedClass)).map((r) => ({
    slug: String(r.slug),
    kata: String(r.kata),
    syllables: String(r.syllables),
    dasar_kata: String(r.dasar_kata || ""),
    makna_expanded: String(r.makna_expanded),
    tags_kelas_json: String(r.tags_kelas_json),
  }));

  return {
    slug: clean,
    ...paginateArray(items, page, safeSize),
    totalPages: Math.max(1, Math.ceil(items.length / safeSize)),
  };
}
