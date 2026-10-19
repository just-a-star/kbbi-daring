import SearchBox from "@/components/SearchBox";
import { getD1Database } from "@/lib/cloudflare";
import { searchRecommendations, getEntryWithRelations } from "@/lib/db";
import { AFFIX_HUBS, CANONICAL_DOMAINS, WORD_CLASS_HUBS } from "@/lib/abbreviations";

interface HomeProps {
  searchParams: Promise<{ q?: string }>;
}

export default async function HomePage({ searchParams }: HomeProps) {
  const { q } = await searchParams;
  const query = (q || "").trim();

  let searchResult: Awaited<ReturnType<typeof searchRecommendations>> | null = null;
  let featuredEntry: Awaited<ReturnType<typeof getEntryWithRelations>> | null = null;

  try {
    const db = await getD1Database();
    if (query) {
      searchResult = await searchRecommendations(db, query);
    }
    featuredEntry = await getEntryWithRelations(db, query);
  } catch {
    // Fallback handled inside db.ts
  }

  return (
    <section>
      <SearchBox defaultValue={query} />

      {searchResult && searchResult.results.length > 0 && (
        <div className="section-block" style={{ marginBottom: "20px" }}>
          <h2 className="section-title">
            REKOMENDASI TERHUBUNG UNTUK &ldquo;{searchResult.query.toUpperCase()}&rdquo;
          </h2>
          <div className="pill-grid">
            {searchResult.results.map((item) => (
              <a key={item.slug} href={`/${encodeURIComponent(item.slug)}`} className="word-pill">
                <strong>{item.kata.toUpperCase()}</strong> [{item.matchType}]
                {item.note ? ` — ${item.note}` : ""}
              </a>
            ))}
          </div>
        </div>
      )}

      {featuredEntry ? (
        <div style={{ border: "2px solid #000", padding: "16px", marginBottom: "20px" }}>
          <div className="section-title">ENTRI PILIHAN KBBI VI (1 ROW READ &middot; 0.3ms)</div>
          <div className="headword-bar">
            <h1 className="lemma-title">
              <a href={`/${encodeURIComponent(featuredEntry.slug)}`}>{featuredEntry.kata}</a>
            </h1>
            <span className="syllables">{featuredEntry.syllables}</span>
          </div>
          <div className="meta-row">
            {featuredEntry.pelafalan && <span>Lafal: {featuredEntry.pelafalan}</span>}
            {featuredEntry.tags_kelas
              .filter((k) => k && k.trim())
              .map((k) => (
                <a
                  key={k}
                  href={`/kelas/${encodeURIComponent(k.split("/")[0].trim().toLowerCase())}`}
                  className="tag-kelas"
                >
                  [{k}]
                </a>
              ))}
            {featuredEntry.tags_bidang
              .filter((b) => b.expanded && b.expanded.trim())
              .map((b) => (
                <a
                  key={b.raw}
                  href={`/bidang/${encodeURIComponent(b.raw.toLowerCase())}`}
                  className="tag-box"
                >
                  [Bidang: {b.expanded}]
                </a>
              ))}
          </div>
          <ol className="def-list">
            {featuredEntry.senses.map((s) => (
              <li key={s.sense_num} className="def-item">
                <strong style={{ fontFamily: "ui-monospace, monospace", marginRight: "6px" }}>
                  {s.sense_num}.
                </strong>
                {s.pos_expanded && s.pos_expanded.trim() && (
                  <span className="tag-kelas" style={{ marginRight: "6px" }}>
                    [{s.pos_expanded}]
                  </span>
                )}
                {s.bidang_expanded && s.bidang_expanded.trim() && (
                  <a
                    href={`/bidang/${encodeURIComponent((s.bidang_code || s.bidang_expanded).toLowerCase())}`}
                    className="tag-box"
                    style={{ marginRight: "6px" }}
                  >
                    [Bidang: {s.bidang_expanded}]
                  </a>
                )}
                <span>{s.def_expanded}</span>
                {s.examples.length > 0 && (
                  <div className="example-box">
                    {s.examples.map((ex, i) => (
                      <div
                        key={i}
                        dangerouslySetInnerHTML={{ __html: `Contoh: &ldquo;${ex}&rdquo;` }}
                      />
                    ))}
                  </div>
                )}
              </li>
            ))}
          </ol>
          <a href={`/${encodeURIComponent(featuredEntry.slug)}`} className="btn">
            [BUKA HALAMAN ENTRI LENGKAP &amp; POHON MORFOLOGI &rarr;]
          </a>
        </div>
      ) : null}

      <div className="section-block">
        <h2 className="section-title">ENSIKLOPEDIA IMBUHAN (AFIKS) &amp; AKHIRAN POPULER</h2>
        <div className="pill-grid">
          {AFFIX_HUBS.map((h) => (
            <a key={h.slug} href={`/imbuhan/${h.slug}`} className="word-pill">
              [{h.label}]
            </a>
          ))}
          <a href="/imbuhan" className="word-pill" style={{ fontWeight: 700 }}>
            [BACA PANDUAN LENGKAP IMBUHAN &rarr;]
          </a>
        </div>
      </div>

      <div className="section-block">
        <h2 className="section-title">INDEKS KELAS KATA (TATA BAHASA BAKU)</h2>
        <div className="pill-grid">
          {WORD_CLASS_HUBS.map((c) => (
            <a key={c.slug} href={`/kelas/${c.slug}`} className="tag-kelas">
              [{c.label}]
            </a>
          ))}
        </div>
      </div>

      <div className="section-block">
        <h2 className="section-title">JELAJAHI BIDANG KEILMUAN KBBI VI</h2>
        <div className="pill-grid">
          {CANONICAL_DOMAINS.slice(0, 20).map((dom) => (
            <a
              key={dom.code}
              href={`/bidang/${encodeURIComponent(dom.code)}`}
              className="word-pill"
            >
              [{dom.label}]
            </a>
          ))}
          <a href="/bidang" className="word-pill" style={{ fontWeight: 700 }}>
            [LIHAT SEMUA BIDANG KEILMUAN &rarr;]
          </a>
        </div>
      </div>
    </section>
  );
}
