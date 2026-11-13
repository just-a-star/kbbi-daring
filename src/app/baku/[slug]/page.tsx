import { notFound, permanentRedirect } from "next/navigation";
import type { Metadata } from "next";
import SearchBox from "@/components/SearchBox";
import Breadcrumbs from "@/components/Breadcrumbs";
import { getEntryWithRelationsCached, slugify } from "@/lib/db";
import { buildWordJsonLd } from "@/lib/schema-org";
import { pageMetadata } from "@/lib/seo";

interface BakuPageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: BakuPageProps): Promise<Metadata> {
  const { slug } = await params;
  const decoded = decodeURIComponent(slug);
  const parts = decoded.split("-atau-");
  if (parts.length !== 2) return { title: "Perbandingan Kata Baku vs Tidak Baku" };

  let entry = await getEntryWithRelationsCached(parts[0]);
  if (!entry) entry = await getEntryWithRelationsCached(parts[1]);
  if (!entry) return { title: "Perbandingan Kata Baku vs Tidak Baku" };

  const bakuWord = entry.kata;
  const tidakBakuWord = slugify(parts[0]) === slugify(bakuWord) ? parts[1] : parts[0];
  const canonicalPath = `/baku/${slugify(bakuWord)}-atau-${slugify(tidakBakuWord)}`;

  return pageMetadata({
    title: `${bakuWord.toUpperCase()} atau ${tidakBakuWord.toUpperCase()} — Mana Kata Baku Menurut KBBI?`,
    description: `Jawaban cepat menurut KBBI Edisi VI: penulisan yang benar dan baku antara ${bakuWord} atau ${tidakBakuWord} beserta arti lengkap dan contoh kalimatnya.`,
    path: canonicalPath,
    type: "article",
  });
}

export default async function BakuComparisonPage({ params }: BakuPageProps) {
  const { slug } = await params;
  const decoded = decodeURIComponent(slug);
  const parts = decoded.split("-atau-");
  if (parts.length !== 2) notFound();

  // Support both `/baku/apotek-atau-apotik` AND reversed `/baku/apotik-atau-apotek`
  let entry = await getEntryWithRelationsCached(parts[0]);
  if (!entry) {
    entry = await getEntryWithRelationsCached(parts[1]);
  }
  if (!entry) notFound();

  const bakuWord = entry.kata;
  const canonicalBakuSlug = slugify(bakuWord);
  const tidakBakuWord =
    slugify(parts[0]) === canonicalBakuSlug ? parts[1] : parts[0];
  const canonicalPairSlug = `${canonicalBakuSlug}-atau-${slugify(tidakBakuWord)}`;

  if (decoded !== canonicalPairSlug) {
    permanentRedirect(`/baku/${canonicalPairSlug}`);
  }

  const jsonLd = buildWordJsonLd({ ...entry, baku_RedirectFrom: tidakBakuWord });

  return (
    <article>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <SearchBox defaultValue={bakuWord} />
      <Breadcrumbs
        items={[
          { name: "Beranda", href: "/" },
          { name: "Baku vs Tidak Baku", href: "/baku" },
          { name: `${bakuWord} atau ${tidakBakuWord}` },
        ]}
      />

      <h1 className="baku-banner">
        JAWABAN CEPAT KBBI VI: Penulisan yang baku dan benar adalah{" "}
        <u>{bakuWord.toUpperCase()}</u> (pemenggalan: <code>{entry.syllables}</code>), sedangkan{" "}
        <span style={{ textDecoration: "line-through" }}>{tidakBakuWord.toUpperCase()}</span> adalah
        bentuk tidak baku.
      </h1>

      <div className="table-scroll">
        <table
          style={{
            width: "100%",
            marginBottom: "16px",
          }}
        >
          <thead>
            <tr style={{ textAlign: "left" }}>
              <th style={{ padding: "10px 12px", borderRight: "1px solid var(--border-soft)" }}>
                BENTUK BAKU (SESUAI KBBI VI)
              </th>
              <th style={{ padding: "10px 12px" }}>BENTUK TIDAK BAKU (SALAH KAPRAH)</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td style={{ padding: "12px", borderRight: "1px solid var(--border-soft)", fontWeight: 700 }}>
                <a href={`/${encodeURIComponent(canonicalBakuSlug)}`}>{bakuWord.toUpperCase()}</a> (
                {entry.syllables})
              </td>
              <td style={{ padding: "12px", textDecoration: "line-through" }}>
                {tidakBakuWord.toUpperCase()}
              </td>
            </tr>
          </tbody>
        </table>
</div>

      <h2 className="section-title">DEFINISI LENGKAP {bakuWord.toUpperCase()} MENURUT KBBI VI</h2>
      <ol className="def-list">
        {entry.senses.map((s) => (
          <li key={s.sense_num} className="def-item">
            {s.pos_expanded && <strong>{s.pos_expanded} </strong>}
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

      <p style={{ marginTop: "12px" }}>
        <a href={`/${encodeURIComponent(canonicalBakuSlug)}`} className="btn">
          BUKA HALAMAN ENTRI UTAMA: {bakuWord.toUpperCase()} &rarr;
        </a>{" "}
        <a href="/baku" className="btn btn-outline" style={{ marginLeft: "8px" }}>
          LIHAT SEMUA DAFTAR BAKU VS TIDAK BAKU
        </a>
      </p>
    </article>
  );
}
