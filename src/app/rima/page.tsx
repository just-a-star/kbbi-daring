import type { Metadata } from "next";
import SearchBox from "@/components/SearchBox";
import Pagination from "@/components/Pagination";
import SensePreview from "@/components/SensePreview";
import { getD1Database } from "@/lib/cloudflare";
import { getEntriesByRhyme } from "@/lib/db";

export const metadata: Metadata = {
  title: "Pencari Rima & Sajak Suku Kata Akhir (KBBI VI v6.1.0)",
  description:
    "Temukan kata-kata bahasa Indonesia yang berima atau bersajak akhir sama berdasarkan pemenggalan suku kata resmi KBBI Edisi VI (v6.1.0) untuk puisi, pantun, dan lirik lagu.",
};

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

interface RimaHubProps {
  searchParams: Promise<{ suku?: string; page?: string }>;
}

export default async function RimaIndexPage({ searchParams }: RimaHubProps) {
  const { suku, page } = await searchParams;
  const activeSuku = (suku || "tas").trim().toLowerCase().replace(/^-/, "");
  const currentPage = Math.max(1, parseInt(page || "1", 10) || 1);
  const db = await getD1Database();
  const data = await getEntriesByRhyme(db, activeSuku, currentPage, 15);

  return (
    <article>
      <SearchBox />
      <div className="baku-banner">
        INDEKS PENCARI RIMA &amp; SAJAK AKHIR SUKU KATA KBBI VI (Suku Aktif:{" "}
        <u>-{data.suku.toUpperCase()}</u> &middot; {data.totalItems} entri)
      </div>

      <form method="GET" action="/rima" className="search-row" style={{ marginBottom: "16px" }}>
        <input
          type="text"
          name="suku"
          defaultValue={activeSuku}
          placeholder="Ketik akhiran suku kata rima (mis. tas, ang, an, si, ar, ik, um)..."
          className="search-input"
          style={{ fontSize: "15px", padding: "8px 12px" }}
        />
        <button type="submit" className="btn">
          [CARI RIMA]
        </button>
      </form>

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
        basePath="/rima"
        extraParams={{ suku: data.suku }}
      />

      <section className="section-block">
        <h2 className="section-title">
          DAFTAR LEMA BERAKHIRAN -{data.suku.toUpperCase()} ({data.totalItems} ENTRI)
        </h2>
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
      </section>

      <Pagination
        currentPage={data.currentPage}
        totalPages={data.totalPages}
        totalItems={data.totalItems}
        pageSize={data.pageSize}
        basePath="/rima"
        extraParams={{ suku: data.suku }}
      />
    </article>
  );
}
