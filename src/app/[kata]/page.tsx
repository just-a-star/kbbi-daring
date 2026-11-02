import { notFound } from "next/navigation";
import type { Metadata } from "next";
import SearchBox from "@/components/SearchBox";
import Breadcrumbs from "@/components/Breadcrumbs";
import { getEntryWithRelationsCached } from "@/lib/db";
import { buildWordJsonLd } from "@/lib/schema-org";
import { pageMetadata } from "@/lib/seo";

interface PageProps {
  params: Promise<{ kata: string }>;
  searchParams: Promise<{ mode?: string }>;
}

export async function generateMetadata({ params, searchParams }: PageProps): Promise<Metadata> {
  const { kata } = await params;
  const { mode } = await searchParams;
  const decoded = decodeURIComponent(kata);
  const entry = await getEntryWithRelationsCached(decoded);
  const canonicalSlug = entry?.slug || decoded.toLowerCase();
  const displayKata = entry?.kata || decoded;
  const isVariant = Boolean(entry && decoded.toLowerCase() !== entry.kata.toLowerCase());

  const title = `Arti Kata ${displayKata.toUpperCase()} — Definisi, Ejaan Baku & Etimologi`;
  const description = isVariant
    ? `${decoded} adalah bentuk tidak baku dari ${displayKata}. Arti kata ${displayKata} dalam KBBI Edisi VI: definisi, pemenggalan, pelafalan, etimologi, dan kata turunan.`
    : `Arti kata ${displayKata} dalam KBBI Edisi VI: definisi, pemenggalan, pelafalan, etimologi, dan kata turunan.`;

  return pageMetadata({
    title,
    description,
    path: `/${encodeURIComponent(canonicalSlug)}`,
    noindex: mode === "raw",
    type: "article",
  });
}

export default async function KataPage({ params, searchParams }: PageProps) {
  const { kata } = await params;
  const { mode } = await searchParams;
  const isRawMode = mode === "raw";

  const entry = await getEntryWithRelationsCached(kata);

  if (!entry) {
    notFound();
  }

  const jsonLd = buildWordJsonLd(entry);

  const turunanList = entry.relations.filter((r) => r.rel_type === "turunan");
  const gabunganList = entry.relations.filter((r) => r.rel_type === "gabungan");
  const peribahasaList = entry.relations.filter((r) => r.rel_type === "peribahasa");
  const kiasanList = entry.relations.filter((r) => r.rel_type === "kiasan");
  const varianList = entry.relations.filter((r) => r.rel_type === "varian");

  return (
    <article>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <SearchBox defaultValue={entry.syllables || entry.kata} docked />
      <Breadcrumbs items={[{ name: "Beranda", href: "/" }, { name: entry.kata }]} />

      {entry.baku_RedirectFrom && (
        <div className="baku-banner" role="status">
          <strong>{entry.baku_RedirectFrom.toUpperCase()}</strong> adalah bentuk tidak baku dari{" "}
          <u>{entry.kata.toUpperCase()}</u>.{" "}
          {entry.baku_PairSlug && (
            <a href={`/baku/${entry.baku_PairSlug}`} style={{ marginLeft: "8px" }}>
              Bandingkan bentuk baku
            </a>
          )}
        </div>
      )}

      {entry.sublemma_ResolvedFrom && (
        <div className="baku-banner" role="status">
          KATA TURUNAN TERHUBUNG: Entri{" "}
          <strong>&ldquo;{entry.sublemma_ResolvedFrom.toUpperCase()}&rdquo;</strong> berakar pada
          lema induk <u>{entry.kata.toUpperCase()}</u>.
        </div>
      )}

      {entry.typo_ResolvedFrom && (
        <div className="baku-banner" role="status">
          KOREKSI EJAAN OTOMATIS: &ldquo;{entry.typo_ResolvedFrom}&rdquo; diarahkan ke lema{" "}
          <u>{entry.kata.toUpperCase()}</u>.
        </div>
      )}

      {!entry.baku_RedirectFrom && varianList.length > 0 && (
        <div
          className="baku-banner"
          style={{
            display: "flex",
            justifyContent: "space-between",
            flexWrap: "wrap",
            gap: "8px",
          }}
        >
          <span>
            <strong>BENTUK BAKU TERVERIFIKASI:</strong> Penulisan yang benar adalah{" "}
            <u>{entry.kata.toUpperCase()}</u> (bentuk tidak baku:{" "}
            <span style={{ textDecoration: "line-through" }}>
              {varianList.map((v) => v.target_display).join(", ")}
            </span>
            ).
          </span>
          <a href={`/baku/${entry.slug}-atau-${varianList[0].target_slug}`}>
            Bandingkan bentuk baku
          </a>
        </div>
      )}

      <div className="headword-bar">
        <h1 className="lemma-title">{entry.kata}</h1>
        <span className="syllables">{entry.syllables}</span>
      </div>

      <div className="meta-row">
        {entry.pelafalan && <span>Lafal: /{entry.pelafalan.replace(/^\/|\/$/g, "")}/</span>}
        {entry.tags_kelas
          .filter((t) => t && t.trim())
          .slice(0, 6)
          .map((t) => (
            <a
              key={t}
              href={`/kelas/${encodeURIComponent(t.split("/")[0].trim().toLowerCase())}`}
              className="tag-kelas"
            >
              {t}
            </a>
          ))}
        {entry.tags_bidang
          .filter((b) => (isRawMode ? b.raw : b.expanded)?.trim())
          .map((b) => (
            <a
              key={b.raw}
              href={`/bidang/${encodeURIComponent(b.raw.toLowerCase())}`}
              className="tag-box"
            >
              Bidang: {isRawMode ? b.raw : b.expanded}
            </a>
          ))}
        {entry.tags_ragam
          .filter((r) => (isRawMode ? r.raw : r.expanded)?.trim())
          .map((r) => (
            <span key={r.raw} className="tag-box">
              Ragam: {isRawMode ? r.raw : r.expanded}
            </span>
          ))}
        {entry.dasar_kata && (
          <a href={`/${encodeURIComponent(entry.dasar_slug)}`} className="tag-box">
            Kata Dasar: {entry.dasar_kata.toUpperCase()} &rarr;
          </a>
        )}
        <a
          href={`/${encodeURIComponent(entry.slug)}${isRawMode ? "" : "?mode=raw"}`}
          className="btn btn-outline"
          rel="nofollow"
          style={{ marginLeft: "auto", padding: "2px 8px", fontSize: "12px" }}
        >
          {isRawMode ? "Mode: Singkatan Asli KBBI" : "Mode: Terbuka / Manusiawi"}
        </a>
      </div>

      <ol className="def-list">
        {entry.senses.map((sense) => {
          const posText = (isRawMode ? sense.pos_code || sense.pos_expanded : sense.pos_expanded || sense.pos_code).trim();
          const bidangText = (isRawMode ? sense.bidang_code || sense.bidang_expanded : sense.bidang_expanded || sense.bidang_code).trim();
          const defText = (isRawMode ? sense.def_raw : sense.def_expanded).replace(/\[\s*\]/g, "").trim();

          return (
            <li key={sense.sense_num} className="def-item">
              <strong style={{ fontFamily: "ui-monospace, monospace", marginRight: "8px" }}>
                {sense.sense_num}.
              </strong>
              {posText && (
                <a
                  href={`/kelas/${encodeURIComponent((sense.pos_expanded || posText).split("/")[0].trim().toLowerCase())}`}
                  className="tag-kelas"
                  style={{ marginRight: "6px" }}
                >
                  {posText}
                </a>
              )}
              {bidangText && (
                <a
                  href={`/bidang/${encodeURIComponent((sense.bidang_code || sense.bidang_expanded).toLowerCase())}`}
                  className="tag-box"
                  style={{ marginRight: "6px", textDecoration: "none" }}
                >
                  Bidang: {bidangText}
                </a>
              )}
              <span>{defText}</span>
              {sense.examples.length > 0 && (
                <div className="example-box">
                  {sense.examples.map((ex, i) => (
                    <div
                      key={i}
                      dangerouslySetInnerHTML={{ __html: `Contoh: &ldquo;${ex}&rdquo;` }}
                    />
                  ))}
                </div>
              )}
            </li>
          );
        })}
      </ol>

      {(entry.etimologi || entry.tags_bahasa.length > 0) && (
        <section className="section-block">
          <h2 className="section-title">ETIMOLOGI &amp; BAHASA ASAL</h2>
          {entry.etimologi && (
            <p style={{ marginBottom: "6px" }}>
              Bahasa Asal: <strong>{entry.etimologi}</strong>
            </p>
          )}
          {entry.tags_bahasa.length > 0 && (
            <div className="pill-grid">
              {entry.tags_bahasa.map((lang) => (
                <span key={lang.raw} className="tag-box">
                  {isRawMode ? lang.raw : `${lang.expanded} (${lang.raw})`}
                </span>
              ))}
            </div>
          )}
        </section>
      )}

      {(entry.dasar_kata ||
        turunanList.length > 0 ||
        gabunganList.length > 0 ||
        peribahasaList.length > 0 ||
        kiasanList.length > 0 ||
        varianList.length > 0) && (
          <section className="section-block">
            <h2 className="section-title">POHON MORFOLOGI &amp; JARINGAN RELASI LEKSIKAL</h2>

            {entry.dasar_kata && (
              <div style={{ marginBottom: "10px" }}>
                <div style={{ fontSize: "12px", fontWeight: 700, marginBottom: "4px" }}>
                  KATA DASAR (ROOT):
                </div>
                <a href={`/${encodeURIComponent(entry.dasar_slug)}`} className="word-pill">
                  {entry.dasar_kata}
                </a>
              </div>
            )}

            {turunanList.length > 0 && (
              <div style={{ marginBottom: "10px" }}>
                <div style={{ fontSize: "12px", fontWeight: 700, marginBottom: "4px" }}>
                  KATA TURUNAN BERIMBUHAN ({turunanList.length}):
                </div>
                <div className="pill-grid">
                  {turunanList.map((rel, idx) => (
                    <a
                      key={`${rel.target_slug}-${idx}`}
                      href={`/${encodeURIComponent(rel.target_slug)}`}
                      className="word-pill"
                    >
                      {rel.target_display}
                    </a>
                  ))}
                </div>
              </div>
            )}

            {gabunganList.length > 0 && (
              <div style={{ marginBottom: "10px" }}>
                <div style={{ fontSize: "12px", fontWeight: 700, marginBottom: "4px" }}>
                  GABUNGAN KATA / FRASA MAJEMUK ({gabunganList.length}):
                </div>
                <div className="pill-grid">
                  {gabunganList.map((rel, idx) => (
                    <a
                      key={`${rel.target_slug}-${idx}`}
                      href={`/${encodeURIComponent(rel.target_slug)}`}
                      className="word-pill"
                    >
                      {rel.target_display}
                    </a>
                  ))}
                </div>
              </div>
            )}

            {peribahasaList.length > 0 && (
              <div style={{ marginBottom: "10px" }}>
                <div style={{ fontSize: "12px", fontWeight: 700, marginBottom: "4px" }}>
                  PERIBAHASA ({peribahasaList.length}):
                </div>
                {peribahasaList.map((rel, idx) => (
                  <div key={idx} className="example-box">
                    &ldquo;{rel.target_display}&rdquo;
                  </div>
                ))}
              </div>
            )}

            {kiasanList.length > 0 && (
              <div style={{ marginBottom: "10px" }}>
                <div style={{ fontSize: "12px", fontWeight: 700, marginBottom: "4px" }}>
                  MAKNA KIASAN / UNGKAPAN:
                </div>
                <div className="pill-grid">
                  {kiasanList.map((rel, idx) => (
                    <span key={idx} className="tag-box">
                      {rel.target_display}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {varianList.length > 0 && (
              <div>
                <div style={{ fontSize: "12px", fontWeight: 700, marginBottom: "4px" }}>
                  BENTUK TIDAK BAKU / VARIAN EJAAN (TERHUBUNG DUA ARAH):
                </div>
                <div className="pill-grid">
                  {varianList.map((rel, idx) => (
                    <a
                      key={idx}
                      href={`/${encodeURIComponent(rel.target_slug)}`}
                      className="word-pill"
                    >
                      {rel.target_display} &rarr; {entry.kata}
                    </a>
                  ))}
                </div>
              </div>
            )}
          </section>
        )}

      {entry.rhyme_suffix && (
        <section className="section-block">
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              flexWrap: "wrap",
              gap: "8px",
              marginBottom: "8px",
            }}
          >
            <h2 className="section-title" style={{ marginBottom: 0 }}>
              KATA TERKAIT &amp; RIMA AKHIR (-{entry.rhyme_suffix})
            </h2>
            <a
              href={`/rima/${encodeURIComponent(entry.rhyme_suffix)}`}
              className="word-pill"
              style={{ fontSize: "12px", fontWeight: 700 }}
            >
              BUKA PENCARI SAJAK -{entry.rhyme_suffix.toUpperCase()} &rarr;
            </a>
          </div>
          {entry.rhymes.length > 0 ? (
            <div className="pill-grid">
              {entry.rhymes.map((r) => (
                <a key={r.slug} href={`/${encodeURIComponent(r.slug)}`} className="word-pill">
                  {r.kata}
                </a>
              ))}
            </div>
          ) : (
            <p style={{ fontSize: "14px" }}>
              Lihat daftar lengkap kata berakhiran{" "}
              <a href={`/rima/${encodeURIComponent(entry.rhyme_suffix)}`}>
                -{entry.rhyme_suffix}
              </a>
              .
            </p>
          )}
        </section>
      )}
    </article>
  );
}
