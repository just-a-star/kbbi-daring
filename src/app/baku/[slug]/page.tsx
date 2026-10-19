import { notFound } from "next/navigation";
import type { Metadata } from "next";
import SearchBox from "@/components/SearchBox";
import { getD1Database } from "@/lib/cloudflare";
import { getEntryWithRelations, slugify } from "@/lib/db";
import { buildWordJsonLd } from "@/lib/schema-org";

interface BakuPageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: BakuPageProps): Promise<Metadata> {
  const { slug } = await params;
  const decoded = decodeURIComponent(slug);
  const parts = decoded.split("-atau-");
  if (parts.length !== 2) return { title: "Perbandingan Kata Baku vs Tidak Baku" };
  const [a, b] = parts;
  return {
    title: `${a.toUpperCase()} atau ${b.toUpperCase()} — Mana Kata Baku Menurut KBBI VI?`,
    description: `Jawaban cepat menurut KBBI Edisi VI (v6.1.0): penulisan yang benar dan baku antara ${a} atau ${b} beserta arti lengkap dan contoh kalimatnya.`,
  };
}

export default async function BakuComparisonPage({ params }: BakuPageProps) {
  const { slug } = await params;
  const decoded = decodeURIComponent(slug);
  const parts = decoded.split("-atau-");
  if (parts.length !== 2) notFound();

  const db = await getD1Database();
  // Support both `/baku/apotek-atau-apotik` AND reversed `/baku/apotik-atau-apotek`
  let entry = await getEntryWithRelations(db, parts[0]);
  if (!entry) {
    entry = await getEntryWithRelations(db, parts[1]);
  }
  if (!entry) notFound();

  const bakuWord = entry.kata;
  const canonicalBakuSlug = slugify(bakuWord);
  const tidakBakuWord =
    slugify(parts[0]) === canonicalBakuSlug ? parts[1] : parts[0];
  const jsonLd = buildWordJsonLd({ ...entry, baku_RedirectFrom: tidakBakuWord });

  return (
    <article>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <SearchBox defaultValue={bakuWord} />

      <div className="baku-banner">
        JAWABAN CEPAT KBBI VI: Penulisan yang baku dan benar adalah{" "}
        <u>{bakuWord.toUpperCase()}</u> (pemenggalan: <code>{entry.syllables}</code>), sedangkan{" "}
        <span style={{ textDecoration: "line-through" }}>{tidakBakuWord.toUpperCase()}</span> adalah
        bentuk tidak baku.
      </div>

      <table
        style={{
          width: "100%",
          borderCollapse: "collapse",
          border: "1px solid #000",
          marginBottom: "16px",
        }}
      >
        <thead>
          <tr style={{ borderBottom: "2px solid #000", textAlign: "left" }}>
            <th style={{ padding: "10px", borderRight: "1px solid #000" }}>
              BENTUK BAKU (SESUAI KBBI VI)
            </th>
            <th style={{ padding: "10px" }}>BENTUK TIDAK BAKU (SALAH KAPRAH)</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td style={{ padding: "12px", borderRight: "1px solid #000", fontWeight: 800 }}>
              <a href={`/${encodeURIComponent(canonicalBakuSlug)}`}>{bakuWord.toUpperCase()}</a> (
              {entry.syllables})
            </td>
            <td style={{ padding: "12px", textDecoration: "line-through" }}>
              {tidakBakuWord.toUpperCase()}
            </td>
          </tr>
        </tbody>
      </table>

      <h2 className="section-title">DEFINISI LENGKAP {bakuWord.toUpperCase()} MENURUT KBBI VI</h2>
      <ol className="def-list">
        {entry.senses.map((s) => (
          <li key={s.sense_num} className="def-item">
            {s.pos_expanded && <strong>[{s.pos_expanded}] </strong>}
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
          [BUKA HALAMAN ENTRI UTAMA: {bakuWord.toUpperCase()} &rarr;]
        </a>{" "}
        <a href="/baku" className="btn btn-outline" style={{ marginLeft: "8px" }}>
          [LIHAT SEMUA DAFTAR BAKU VS TIDAK BAKU]
        </a>
      </p>
    </article>
  );
}
