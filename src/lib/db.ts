import {
  expandDomainTag,
  expandLanguageTag,
  expandRegisterTag,
  expandWordClass,
  resolveDomainQuery,
  WORD_CLASS_MAP,
  DOMAIN_TAG_MAP,
} from "./abbreviations";
import fallbackCorpusRaw from "./fallback-corpus.json";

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
  return (
    /^istilah\s+.*?\s+(dalam|dl)\s+bidang\s+.*?\s+(yang|yg)\s+berkaitan\s+(dengan|dng)\s+/i.test(t) ||
    /^makna\s+pokok\s+untuk\s+lema\s+/i.test(t)
  );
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
export function parseCleanSenseList(
  kata: string,
  rawMakna: string
): Array<{ posLabel: string; bidangLabel: string; text: string }> {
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
      "$1 ||| $2"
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

  return filtered.map(({ posLabel, bidangLabel, text }) => ({
    posLabel,
    bidangLabel,
    text,
  }));
}

function sanitizeEntrySenses(
  kata: string,
  rawSenses: SenseItem[],
  rawMaknaExpanded: string
): SenseItem[] {
  const expandedList: SenseItem[] = [];

  for (const s of rawSenses) {
    const cleanDefExp = (s.def_expanded || "")
      .replace(/\[\s*\]/g, "")
      .replace(/(?:\s*\|\s*(?:\[[^\]]+\]\s*)+)+$/g, "")
      .trim();

    // Check if this sense contains merged homographs (e.g. "...golongan menengah [Nomina / Kata Benda] isyarat...")
    const subParts = parseCleanSenseList(
      kata,
      `${s.pos_expanded ? `[${s.pos_expanded}] ` : ""}${cleanDefExp}`
    );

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
        def_raw: (s.def_raw || sp.text).replace(/\[\s*\]/g, "").replace(/(?:\s*\|\s*(?:\[[^\]]+\]\s*)+)+$/g, "").trim(),
        def_expanded: sp.text,
        examples: s.examples || [],
      });
    }
  }

  // Filter out synthetic placeholder senses if real senses exist
  const hasReal = expandedList.some((item) => !isSyntheticPlaceholderSense(item.def_expanded));
  const finalSenses = (
    hasReal
      ? expandedList.filter((item) => !isSyntheticPlaceholderSense(item.def_expanded))
      : expandedList
  ).map((item, idx) => ({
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

function hydrateEntryRow(
  lemmaRow: Record<string, unknown>,
  options?: { typoFrom?: string; sublemmaFrom?: string }
): DictionaryEntry {
  const rawBidangList: string[] = JSON.parse(String(lemmaRow.tags_bidang_json || "[]"));
  const rawBahasaList: string[] = JSON.parse(String(lemmaRow.tags_bahasa_json || "[]"));
  const rawRagamList: string[] = JSON.parse(String(lemmaRow.tags_ragam_json || "[]"));
  const rawKelasList: string[] = JSON.parse(String(lemmaRow.tags_kelas_json || "[]"));

  const redirectFrom = String(lemmaRow.baku_RedirectFrom || "");
  const pairSlug = String(lemmaRow.baku_PairSlug || "");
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

  const cleanKelas = Array.from(
    new Set(
      rawKelasList
        .map((k) => expandWordClass(String(k || "")))
        .filter(Boolean)
    )
  );

  const rawSenses: SenseItem[] = JSON.parse(String(lemmaRow.senses_json || "[]"));
  const rawMaknaExpanded = String(lemmaRow.makna_expanded || "");
  const cleanSenses = sanitizeEntrySenses(kata, rawSenses, rawMaknaExpanded);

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
    tags_bahasa: rawBahasaList
      .filter((r) => String(r || "").trim())
      .map((raw) => ({ raw, expanded: expandLanguageTag(raw) })),
    tags_bidang: bidangTags,
    tags_ragam: rawRagamList
      .filter((r) => String(r || "").trim())
      .map((raw) => ({ raw, expanded: expandRegisterTag(raw) })),
    senses: cleanSenses,
    relations: JSON.parse(String(lemmaRow.relations_json || "[]")),
    rhymes: JSON.parse(String(lemmaRow.rhymes_json || "[]")),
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

export async function getEntryWithRelations(
  db: D1Database | null,
  rawSlug: string
): Promise<DictionaryEntry | null> {
  const decoded = decodeURIComponent(rawSlug).trim();
  const slug = decoded === "à" ? "à" : slugify(decoded.replace(/·/g, ""));
  if (!slug) return null;

  if (db) {
    try {
      const lemmaRow = await db
        .prepare(`SELECT * FROM lemmas WHERE slug = ?1 LIMIT 1`)
        .bind(slug)
        .first<Record<string, unknown>>();

      if (lemmaRow) {
        return hydrateEntryRow(lemmaRow);
      }

      const rootCandidates = deriveCandidateRootSlugs(slug);
      for (const cand of rootCandidates) {
        const rootRow = await db
          .prepare(`SELECT * FROM lemmas WHERE slug = ?1 LIMIT 1`)
          .bind(cand)
          .first<Record<string, unknown>>();
        if (rootRow) {
          return hydrateEntryRow(rootRow, { sublemmaFrom: decoded.replace(/-/g, " ") });
        }
      }

      const prefix2 = slug.replace(/[^a-z0-9]/g, "").slice(0, 2);
      if (prefix2.length >= 2) {
        const candidates = await db
          .prepare(
            `SELECT slug FROM lemmas WHERE prefix_2 = ?1 ORDER BY popularity_rank ASC LIMIT 80`
          )
          .bind(prefix2)
          .all<{ slug: string }>();

        let bestSlug = "";
        let bestDist = 99;
        for (const c of candidates.results || []) {
          const d = levenshtein(slug, c.slug);
          if (d < bestDist && d <= 2) {
            bestDist = d;
            bestSlug = c.slug;
          }
        }

        if (bestSlug) {
          const recoveredRow = await db
            .prepare(`SELECT * FROM lemmas WHERE slug = ?1 LIMIT 1`)
            .bind(bestSlug)
            .first<Record<string, unknown>>();
          if (recoveredRow) {
            return hydrateEntryRow(recoveredRow, { typoFrom: decoded });
          }
        }
      }
    } catch {
      // Fall through to embedded fallback corpus
    }
  }

  return lookupFallbackEntry(slug, decoded);
}

export async function searchRecommendations(db: D1Database | null, rawQuery: string) {
  const q = rawQuery.trim().toLowerCase().replace(/·/g, "");
  if (!q) return { query: q, results: [] };

  const prefix3 = q.replace(/[^a-z0-9]/g, "").slice(0, 3);
  const prefix2 = q.replace(/[^a-z0-9]/g, "").slice(0, 2);

  let rows: any[] = [];
  if (db) {
    try {
      const [exactRes, prefixRes] = await db.batch([
        db
          .prepare(
            `SELECT slug, kata, syllables, dasar_kata, baku_RedirectFrom, makna_expanded
             FROM lemmas WHERE slug = ?1 LIMIT 1`
          )
          .bind(q),
        db
          .prepare(
            `SELECT slug, kata, syllables, dasar_kata, baku_RedirectFrom, makna_expanded
             FROM lemmas WHERE prefix_3 = ?1
             ORDER BY popularity_rank ASC, slug ASC LIMIT 8`
          )
          .bind(prefix3),
      ]);
      rows = [...((exactRes.results || []) as any[]), ...((prefixRes.results || []) as any[])];
    } catch {
      rows = [];
    }
  }

  if (rows.length === 0) {
    rows = FALLBACK_ROWS.filter(
      (r) => String(r.slug) === q || String(r.prefix_3) === prefix3 || String(r.slug).startsWith(q)
    ).slice(0, 10);
  }

  const seen = new Set<string>();
  const combined: Array<{
    slug: string;
    kata: string;
    syllables: string;
    matchType: "EXACT" | "BAKU_REDIRECT" | "PREFIX" | "TYPO_CORRECTION";
    note?: string;
    preview: string;
  }> = [];

  for (const row of rows) {
    const targetSlug = row.baku_RedirectFrom ? slugify(String(row.kata)) : String(row.slug);
    if (!seen.has(targetSlug)) {
      seen.add(targetSlug);
      const isBakuRedirect = Boolean(row.baku_RedirectFrom);
      const cleanPrev = parseCleanSenseList(String(row.kata), String(row.makna_expanded || ""))
        .map((s) => `${s.posLabel ? `[${s.posLabel}] ` : ""}${s.text}`)
        .join(" · ");
      combined.push({
        slug: targetSlug,
        kata: String(row.kata),
        syllables: String(row.syllables || row.kata),
        matchType: isBakuRedirect
          ? "BAKU_REDIRECT"
          : String(row.slug) === q
          ? "EXACT"
          : "PREFIX",
        note: isBakuRedirect
          ? `"${row.baku_RedirectFrom}" adalah bentuk tidak baku dari "${row.kata}"`
          : row.dasar_kata
          ? `Kata dasar: ${row.dasar_kata}`
          : undefined,
        preview: cleanPrev.slice(0, 95),
      });
    }
  }

  if (combined.length === 0 && prefix2.length >= 2) {
    let candidates: any[] = [];
    if (db) {
      try {
        const res = await db
          .prepare(
            `SELECT slug, kata, syllables, makna_expanded
             FROM lemmas WHERE prefix_2 = ?1
             ORDER BY popularity_rank ASC LIMIT 60`
          )
          .bind(prefix2)
          .all();
        candidates = res.results || [];
      } catch {
        candidates = [];
      }
    }
    if (candidates.length === 0) {
      candidates = FALLBACK_ROWS.filter((r) => String(r.prefix_2) === prefix2);
    }

    const scored = candidates
      .map((c) => ({ ...c, dist: levenshtein(q, String(c.slug)) }))
      .filter((c) => c.dist <= 3)
      .sort((a, b) => a.dist - b.dist);

    for (const s of scored.slice(0, 5)) {
      const sSlug = String(s.slug);
      if (!seen.has(sSlug)) {
        seen.add(sSlug);
        combined.push({
          slug: sSlug,
          kata: String(s.kata),
          syllables: String(s.syllables || s.kata),
          matchType: "TYPO_CORRECTION",
          note: `Koreksi ejaan terdekat (jarak Levenshtein: ${s.dist})`,
          preview: String(s.makna_expanded || "").replace(/\[\s*\]/g, "").slice(0, 95),
        });
      }
    }
  }

  return { query: q, results: combined.slice(0, 10) };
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

export async function getBakuPairsList(
  db: D1Database | null,
  filterQuery = "",
  page = 1,
  pageSize = 20
) {
  let all: Array<{
    slug: string;
    kata: string;
    syllables: string;
    baku_RedirectFrom: string;
    baku_PairSlug: string;
    makna_expanded: string;
  }> = [];

  if (db) {
    try {
      const res = await db
        .prepare(
          `SELECT slug, kata, syllables, baku_RedirectFrom, baku_PairSlug, makna_expanded
           FROM lemmas
           WHERE is_tidak_baku = 1
           ORDER BY slug ASC LIMIT 500`
        )
        .all<{
          slug: string;
          kata: string;
          syllables: string;
          baku_RedirectFrom: string;
          baku_PairSlug: string;
          makna_expanded: string;
        }>();
      all = res.results || [];
    } catch {
      all = [];
    }
  }

  if (all.length === 0) {
    all = FALLBACK_ROWS.filter((r) => Number(r.is_tidak_baku) === 1).map((r) => ({
      slug: String(r.slug),
      kata: String(r.kata),
      syllables: String(r.syllables),
      baku_RedirectFrom: String(r.baku_RedirectFrom),
      baku_PairSlug: String(r.baku_PairSlug),
      makna_expanded: String(r.makna_expanded),
    }));
  }

  const q = filterQuery.trim().toLowerCase();
  const filtered = q
    ? all.filter(
        (p) =>
          p.kata.toLowerCase().includes(q) ||
          p.baku_RedirectFrom.toLowerCase().includes(q) ||
          p.slug.toLowerCase().includes(q)
      )
    : all;

  return paginateArray(filtered, page, pageSize);
}

export async function getEntriesByRhyme(
  db: D1Database | null,
  rawSuku: string,
  page = 1,
  pageSize = 20
) {
  const suku = decodeURIComponent(rawSuku).trim().toLowerCase().replace(/^-/, "");
  if (!suku) return { suku, ...paginateArray([], page, pageSize) };
  let items: Array<{
    slug: string;
    kata: string;
    syllables: string;
    pelafalan: string;
    makna_expanded: string;
  }> = [];

  if (db) {
    try {
      const res = await db
        .prepare(
          `SELECT slug, kata, syllables, pelafalan, makna_expanded
           FROM lemmas
           WHERE rhyme_suffix = ?1 AND is_tidak_baku = 0
           ORDER BY popularity_rank ASC, slug ASC LIMIT 400`
        )
        .bind(suku)
        .all<{
          slug: string;
          kata: string;
          syllables: string;
          pelafalan: string;
          makna_expanded: string;
        }>();
      items = res.results || [];
    } catch {
      items = [];
    }
  }

  if (items.length === 0) {
    items = FALLBACK_ROWS.filter(
      (r) => String(r.rhyme_suffix) === suku && Number(r.is_tidak_baku) === 0
    ).map((r) => ({
      slug: String(r.slug),
      kata: String(r.kata),
      syllables: String(r.syllables),
      pelafalan: String(r.pelafalan || ""),
      makna_expanded: String(r.makna_expanded),
    }));
  }

  return { suku, ...paginateArray(items, page, pageSize) };
}

export async function getEntriesByBidang(
  db: D1Database | null,
  rawTag: string,
  page = 1,
  pageSize = 20
) {
  const resolved = resolveDomainQuery(rawTag);
  let items: Array<{
    slug: string;
    kata: string;
    syllables: string;
    makna_expanded: string;
    tags_bidang_json: string;
  }> = [];

  if (db) {
    try {
      const t0 = `%${resolved.code}%`;
      const t1 = `%${resolved.expanded}%`;
      const t2 = `%${resolved.searchTokens[2] || resolved.code}%`;
      const res = await db
        .prepare(
          `SELECT slug, kata, syllables, makna_expanded, tags_bidang_json
           FROM lemmas
           WHERE is_tidak_baku = 0
             AND (tags_bidang_json LIKE ?1 OR tags_bidang_json LIKE ?2 OR tags_bidang_json LIKE ?3)
           ORDER BY popularity_rank ASC, slug ASC LIMIT 400`
        )
        .bind(t0, t1, t2)
        .all<{
          slug: string;
          kata: string;
          syllables: string;
          makna_expanded: string;
          tags_bidang_json: string;
        }>();
      items = res.results || [];
    } catch {
      items = [];
    }
  }

  if (items.length === 0) {
    const cLow = resolved.code.toLowerCase();
    const eLow = resolved.expanded.toLowerCase();
    items = FALLBACK_ROWS.filter((r) => {
      if (Number(r.is_tidak_baku) !== 0 || Number(r.popularity_rank) >= 70) return false;
      const bStr = String(r.tags_bidang_json || "").toLowerCase();
      return bStr.includes(cLow) || bStr.includes(eLow);
    }).map((r) => ({
      slug: String(r.slug),
      kata: String(r.kata),
      syllables: String(r.syllables),
      makna_expanded: String(r.makna_expanded),
      tags_bidang_json: String(r.tags_bidang_json),
    }));
  }

  return {
    tag: resolved.code,
    expanded: resolved.expanded,
    ...paginateArray(items, page, pageSize),
  };
}

export async function getEntriesByImbuhan(
  db: D1Database | null,
  rawSlug: string,
  page = 1,
  pageSize = 20
) {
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
  const p2 =
    clean === "ber"
      ? "be"
      : clean === "ter"
      ? "te"
      : clean === "per"
      ? "pe"
      : clean.slice(0, 2);

  let items: Array<{
    slug: string;
    kata: string;
    syllables: string;
    dasar_kata: string;
    makna_expanded: string;
  }> = [];

  if (db) {
    try {
      if (isSuffix) {
        const res = await db
          .prepare(
            `SELECT slug, kata, syllables, dasar_kata, makna_expanded
             FROM lemmas
             WHERE rhyme_suffix = ?1 AND is_tidak_baku = 0
             ORDER BY popularity_rank ASC, slug ASC LIMIT 400`
          )
          .bind(sfx)
          .all<{
            slug: string;
            kata: string;
            syllables: string;
            dasar_kata: string;
            makna_expanded: string;
          }>();
        items = res.results || [];
      } else {
        const res = await db
          .prepare(
            `SELECT slug, kata, syllables, dasar_kata, makna_expanded
             FROM lemmas
             WHERE prefix_2 = ?1 AND is_tidak_baku = 0
             ORDER BY popularity_rank ASC, slug ASC LIMIT 400`
          )
          .bind(p2)
          .all<{
            slug: string;
            kata: string;
            syllables: string;
            dasar_kata: string;
            makna_expanded: string;
          }>();
        items = res.results || [];
      }
    } catch {
      items = [];
    }
  }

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
        return ["deskriptif", "integritas", "kualitas", "aktivitas"].includes(String(r.slug)) || String(r.rhyme_suffix) === "if" || String(r.rhyme_suffix) === "tas";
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

export async function getEntriesByKelas(
  db: D1Database | null,
  rawSlug: string,
  page = 1,
  pageSize = 20
) {
  const clean = decodeURIComponent(rawSlug).trim().toLowerCase().replace(/-/g, " ");
  let items: Array<{
    slug: string;
    kata: string;
    syllables: string;
    dasar_kata: string;
    makna_expanded: string;
    tags_kelas_json: string;
  }> = [];

  if (db) {
    try {
      const res = await db
        .prepare(
          `SELECT slug, kata, syllables, dasar_kata, makna_expanded, tags_kelas_json
           FROM lemmas
           WHERE is_tidak_baku = 0 AND tags_kelas_json LIKE ?1
           ORDER BY popularity_rank ASC, slug ASC LIMIT 400`
        )
        .bind(`%${clean}%`)
        .all<{
          slug: string;
          kata: string;
          syllables: string;
          dasar_kata: string;
          makna_expanded: string;
          tags_kelas_json: string;
        }>();
      items = res.results || [];
    } catch {
      items = [];
    }
  }

  if (items.length === 0) {
    items = FALLBACK_ROWS.filter(
      (r) =>
        Number(r.is_tidak_baku) === 0 &&
        Number(r.popularity_rank) < 70 &&
        String(r.tags_kelas_json || "").toLowerCase().includes(clean)
    ).map((r) => ({
      slug: String(r.slug),
      kata: String(r.kata),
      syllables: String(r.syllables),
      dasar_kata: String(r.dasar_kata || ""),
      makna_expanded: String(r.makna_expanded),
      tags_kelas_json: String(r.tags_kelas_json),
    }));
  }

  return { slug: clean, ...paginateArray(items, page, pageSize) };
}
