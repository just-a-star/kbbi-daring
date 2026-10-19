import type { Metadata } from "next";
import SearchBox from "@/components/SearchBox";
import Pagination from "@/components/Pagination";
import SensePreview from "@/components/SensePreview";
import { getD1Database } from "@/lib/cloudflare";
import { getBakuPairsList, slugify } from "@/lib/db";

export const metadata: Metadata = {
  title: "Daftar Kata Baku vs Tidak Baku Lengkap (KBBI VI v6.1.0)",
  description:
    "Tabel perbandingan kata baku dan tidak baku dalam Kamus Besar Bahasa Indonesia (KBBI) Edisi Keenam (v6.1.0): apotek vs apotik, analisis vs analisa, praktik vs praktek.",
};

interface BakuIndexProps {
  searchParams: Promise<{ q?: string; page?: string }>;
}

export default async function BakuIndexPage({ searchParams }: BakuIndexProps) {
  const { q, page } = await searchParams;
  const filterQuery = (q || "").trim();
  const currentPage = Math.max(1, parseInt(page || "1", 10) || 1);
  const db = await getD1Database();
  const paged = await getBakuPairsList(db, filterQuery, currentPage, 15);

  return (
    <article>
      <SearchBox />
      <div className="baku-banner">
        INDEKS PERBANDINGAN KATA BAKU VS. TIDAK BAKU KBBI VI ({paged.totalItems} pasangan ditemukan)
      </div>

      <form method="GET" action="/baku" className="search-row" style={{ marginBottom: "16px" }}>
        <input
          type="text"
          name="q"
          defaultValue={filterQuery}
          placeholder="Saring pasangan kata baku / tidak baku (mis. apotik, analisa, praktek, kwitansi)..."
          className="search-input"
          style={{ fontSize: "15px", padding: "8px 12px" }}
        />
        <button type="submit" className="btn">
          [SARING TABEL]
        </button>
        {filterQuery && (
          <a href="/baku" className="btn btn-outline">
            [RESET]
          </a>
        )}
      </form>

      <Pagination
        currentPage={paged.currentPage}
        totalPages={paged.totalPages}
        totalItems={paged.totalItems}
        pageSize={paged.pageSize}
        basePath="/baku"
        extraParams={{ q: filterQuery || undefined }}
      />

      <table
        style={{
          width: "100%",
          borderCollapse: "collapse",
          border: "1px solid #000",
          marginBottom: "16px",
          fontSize: "14px",
        }}
      >
        <thead>
          <tr style={{ borderBottom: "2px solid #000", textAlign: "left" }}>
            <th style={{ padding: "8px 10px", borderRight: "1px solid #000" }}>
              BENTUK BAKU (BENAR)
            </th>
            <th style={{ padding: "8px 10px", borderRight: "1px solid #000" }}>
              BENTUK TIDAK BAKU (SALAH)
            </th>
            <th style={{ padding: "8px 10px", borderRight: "1px solid #000" }}>
              RINGKASAN DEFINISI &amp; KELAS KATA
            </th>
            <th style={{ padding: "8px 10px" }}>HALAMAN PERBANDINGAN</th>
          </tr>
        </thead>
        <tbody>
          {paged.items.map((p) => {
            const bakuSlug = slugify(p.kata);
            return (
              <tr key={p.slug} style={{ borderBottom: "1px solid #000" }}>
                <td style={{ padding: "8px 10px", borderRight: "1px solid #000", fontWeight: 800 }}>
                  <a href={`/${encodeURIComponent(bakuSlug)}`}>{p.kata.toUpperCase()}</a> (
                  {p.syllables})
                </td>
                <td
                  style={{
                    padding: "8px 10px",
                    borderRight: "1px solid #000",
                    textDecoration: "line-through",
                  }}
                >
                  <a href={`/${encodeURIComponent(p.slug)}`}>
                    {p.baku_RedirectFrom.toUpperCase()}
                  </a>
                </td>
                <td style={{ padding: "8px 10px", borderRight: "1px solid #000" }}>
                  <SensePreview kata={p.kata} maknaExpanded={p.makna_expanded} maxSenses={2} />
                </td>
                <td style={{ padding: "8px 10px" }}>
                  <a href={`/baku/${p.baku_PairSlug}`} className="word-pill">
                    [/baku/{p.baku_PairSlug}]
                  </a>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>

      <Pagination
        currentPage={paged.currentPage}
        totalPages={paged.totalPages}
        totalItems={paged.totalItems}
        pageSize={paged.pageSize}
        basePath="/baku"
        extraParams={{ q: filterQuery || undefined }}
      />
    </article>
  );
}
