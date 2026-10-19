import type { Metadata } from "next";
import SearchBox from "@/components/SearchBox";
import Pagination from "@/components/Pagination";
import SensePreview from "@/components/SensePreview";
import { getD1Database } from "@/lib/cloudflare";
import { getEntriesByRhyme } from "@/lib/db";

interface RimaProps {
  params: Promise<{ suku: string }>;
  searchParams: Promise<{ page?: string }>;
}

const POPULAR_RHYMES = [
  "tas",
  "ang",
  "an",
  "si",
  "ar",
  "is",
  "ik",
  "um",
  "us",
  "ak",
  "ma",
  "gi",
  "ek",
  "ko",
  "al",
  "ki",
  "ah",
  "at",
];

export async function generateMetadata({ params }: RimaProps): Promise<Metadata> {
  const { suku } = await params;
  const clean = decodeURIComponent(suku).replace(/^-/, "");
  return {
    title: `Kata Berima Akhir -${clean} (Pencari Sajak & Puisi KBBI VI)`,
    description: `Daftar lengkap kata bahasa Indonesia dengan persamaan bunyi suku kata akhir -${clean} dalam KBBI Edisi VI (v6.1.0) untuk penulisan puisi, pantun, dan lirik.`,
  };
}

export default async function RimaSukuPage({ params, searchParams }: RimaProps) {
  const { suku } = await params;
  const { page } = await searchParams;
  const currentPage = Math.max(1, parseInt(page || "1", 10) || 1);
  const db = await getD1Database();
  const data = await getEntriesByRhyme(db, suku, currentPage, 15);

  return (
    <article>
      <SearchBox />
      <div className="baku-banner">
        PENCARI RIMA &amp; SAJAK SUKU KATA AKHIR: <u>-{data.suku.toUpperCase()}</u> (
        {data.totalItems} kata ditemukan)
      </div>

      <section className="section-block" style={{ marginBottom: "16px" }}>
        <h2 className="section-title">PILIH RIMA SUKU KATA AKHIR POPULER</h2>
        <div className="pill-grid">
          {POPULAR_RHYMES.map((r) => (
            <a
              key={r}
              href={`/rima/${r}`}
              className="word-pill"
              style={{
                background: r === data.suku ? "#000" : "#FFF",
                color: r === data.suku ? "#FFF" : "#000",
                fontWeight: r === data.suku ? 800 : 400,
              }}
            >
              [-{r}]
            </a>
          ))}
        </div>
      </section>

      <Pagination
        currentPage={data.currentPage}
        totalPages={data.totalPages}
        totalItems={data.totalItems}
        pageSize={data.pageSize}
        basePath={`/rima/${encodeURIComponent(data.suku)}`}
      />

      <section className="section-block">
        <h2 className="section-title">
          DAFTAR LEMA BERAKHIRAN -{data.suku.toUpperCase()} ({data.totalItems} ENTRI)
        </h2>
        {data.items.length > 0 ? (
          <div style={{ display: "grid", gap: "10px" }}>
            {data.items.map((item) => (
              <div key={item.slug} style={{ border: "1px solid #000", padding: "10px 12px" }}>
                <div style={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap" }}>
                  <strong>
                    <a href={`/${encodeURIComponent(item.slug)}`}>{item.kata.toUpperCase()}</a>
                  </strong>
                  <span className="syllables" style={{ fontSize: "14px" }}>
                    {item.syllables} {item.pelafalan ? `· ${item.pelafalan}` : ""}
                  </span>
                </div>
                <SensePreview kata={item.kata} maknaExpanded={item.makna_expanded} />
              </div>
            ))}
          </div>
        ) : (
          <div style={{ border: "1px solid #000", padding: "12px", fontSize: "14px" }}>
            Belum ada lema berakhiran <strong>-{data.suku}</strong> pada sampel aktif. Silakan pilih
            suku kata rima populer di atas (seperti <a href="/rima/tas">[-tas]</a>,{" "}
            <a href="/rima/ang">[-ang]</a>, atau <a href="/rima/an">[-an]</a>).
          </div>
        )}
      </section>

      <Pagination
        currentPage={data.currentPage}
        totalPages={data.totalPages}
        totalItems={data.totalItems}
        pageSize={data.pageSize}
        basePath={`/rima/${encodeURIComponent(data.suku)}`}
      />
    </article>
  );
}
