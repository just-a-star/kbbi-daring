import type { Metadata } from "next";
import SearchBox from "@/components/SearchBox";
import { searchRecommendations, getEntryWithRelations } from "@/lib/db";
import { AFFIX_HUBS, CANONICAL_DOMAINS, WORD_CLASS_HUBS } from "@/lib/abbreviations";
import { pageMetadata } from "@/lib/seo";

interface HomeProps {
  searchParams: Promise<{ q?: string }>;
}

export async function generateMetadata({ searchParams }: HomeProps): Promise<Metadata> {
  const { q } = await searchParams;
  const query = (q || "").trim();
  if (query) {
    return pageMetadata({
      title: `Hasil pencarian “${query}”`,
      description: `Hasil pencarian kata “${query}” di Kamus Besar Bahasa Indonesia Edisi VI.`,
      path: "/",
      noindex: true,
    });
  }
  return pageMetadata({
    title: "Kamus Besar Bahasa Indonesia Edisi Keenam",
    description:
      "Arti kata, ejaan baku, pelafalan, dan rima dari 194.000+ lema KBBI Edisi VI. Cari kata baku maupun tidak baku dalam satu tempat.",
    path: "/",
  });
}

export default async function HomePage({ searchParams }: HomeProps) {
  const { q } = await searchParams;
  const query = (q || "").trim();

  let searchResult: Awaited<ReturnType<typeof searchRecommendations>> | null = null;
  let featuredEntry: Awaited<ReturnType<typeof getEntryWithRelations>> | null = null;

  try {
    if (query) {
      searchResult = await searchRecommendations(query);
    }
    // Always show a real entry, so the page demonstrates the product.
    featuredEntry = await getEntryWithRelations(query || "integritas");
  } catch {
    // db.ts falls back to the bundled corpus.
  }

  return (
    <section>
      <h1 className="home-title">Kamus Besar Bahasa Indonesia, Edisi VI</h1>
      <p className="home-sub">
        Arti kata, ejaan baku, pelafalan, dan rima dari 194.000+ lema.
      </p>

      <SearchBox defaultValue={query} />

      {searchResult && searchResult.results.length > 0 && (
        <section className="section-block" aria-labelledby="results-title">
          <div className="section-head">
            <h2 className="section-title" id="results-title">
              Hasil untuk “{searchResult.query}”
            </h2>
            <span className="section-count">{searchResult.results.length} kata</span>
          </div>
          <div className="pill-grid">
            {searchResult.results.map((item) => (
              <a
                key={item.slug}
                href={`/${encodeURIComponent(item.slug)}`}
                className="word-pill"
              >
                <strong>{item.kata}</strong>
                {item.note ? ` — ${item.note}` : ""}
              </a>
            ))}
          </div>
        </section>
      )}

      {featuredEntry ? (
        <section className="section-block" aria-labelledby="featured-title">
          <div className="section-head">
            <h2 className="section-title" id="featured-title">
              {query ? `Entri “${query}”` : "Contoh entri"}
            </h2>
            <span className="section-count">KBBI Edisi VI</span>
          </div>

          <div className="card">
            <div className="headword-bar">
              <h3 className="lemma-title">
                <a href={`/${encodeURIComponent(featuredEntry.slug)}`}>{featuredEntry.kata}</a>
              </h3>
              <span className="syllables">{featuredEntry.syllables}</span>
            </div>

            <div className="meta-row">
              {featuredEntry.pelafalan && <span>Lafal /{featuredEntry.pelafalan}/</span>}
              {featuredEntry.tags_kelas
                .filter((k) => k && k.trim())
                .map((k) => (
                  <a
                    key={k}
                    href={`/kelas/${encodeURIComponent(k.split("/")[0].trim().toLowerCase())}`}
                    className="tag-kelas"
                  >
                    {k}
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
                    {b.expanded}
                  </a>
                ))}
            </div>

            <ol className="def-list">
              {featuredEntry.senses.slice(0, 2).map((s) => (
                <li key={s.sense_num} className="def-item">
                  <span className="def-num">{s.sense_num}.</span>
                  <span>{s.def_expanded}</span>
                </li>
              ))}
            </ol>

            <p style={{ marginTop: "var(--sp-4)" }}>
              <a href={`/${encodeURIComponent(featuredEntry.slug)}`}>
                Buka entri lengkap {featuredEntry.kata} →
              </a>
            </p>
          </div>
        </section>
      ) : null}

      <section className="section-block" aria-labelledby="affix-title">
        <div className="section-head">
          <h2 className="section-title" id="affix-title">
            Imbuhan &amp; akhiran
          </h2>
          <span className="section-count">{AFFIX_HUBS.length} kategori</span>
        </div>
        <div className="pill-grid">
          {AFFIX_HUBS.map((h) => (
            <a key={h.slug} href={`/imbuhan/${h.slug}`} className="word-pill">
              {h.label}
            </a>
          ))}
          <a href="/imbuhan" className="word-pill" style={{ fontWeight: 600 }}>
            Panduan lengkap →
          </a>
        </div>
      </section>

      <section className="section-block" aria-labelledby="kelas-title">
        <div className="section-head">
          <h2 className="section-title" id="kelas-title">
            Kelas kata
          </h2>
          <span className="section-count">{WORD_CLASS_HUBS.length} kelas</span>
        </div>
        <div className="pill-grid">
          {WORD_CLASS_HUBS.map((c) => (
            <a key={c.slug} href={`/kelas/${c.slug}`} className="tag-kelas">
              {c.label}
            </a>
          ))}
        </div>
      </section>

      <section className="section-block" aria-labelledby="bidang-title">
        <div className="section-head">
          <h2 className="section-title" id="bidang-title">
            Bidang keilmuan
          </h2>
          <span className="section-count">{CANONICAL_DOMAINS.length} bidang</span>
        </div>
        <div className="pill-grid">
          {CANONICAL_DOMAINS.slice(0, 18).map((dom) => (
            <a
              key={dom.code}
              href={`/bidang/${encodeURIComponent(dom.code)}`}
              className="word-pill"
            >
              {dom.label}
            </a>
          ))}
          <a href="/bidang" className="word-pill" style={{ fontWeight: 600 }}>
            Semua bidang →
          </a>
        </div>
      </section>
    </section>
  );
}
