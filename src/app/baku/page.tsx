import type { Metadata } from "next";
import SearchBox from "@/components/SearchBox";
import Breadcrumbs from "@/components/Breadcrumbs";
import Pagination from "@/components/Pagination";
import SensePreview from "@/components/SensePreview";
import { getBakuPairsList, slugify } from "@/lib/db";
import { pageMetadata } from "@/lib/seo";

interface BakuIndexProps {
  searchParams: Promise<{ q?: string; page?: string }>;
}

export async function generateMetadata({ searchParams }: BakuIndexProps): Promise<Metadata> {
  const { q, page } = await searchParams;
  const filterQuery = (q || "").trim();
  const currentPage = Math.max(1, parseInt(page || "1", 10) || 1);
  const canonicalPath = filterQuery
    ? "/baku"
    : currentPage > 1
      ? `/baku?page=${currentPage}`
      : "/baku";
  return pageMetadata({
    title: "Daftar Kata Baku vs Tidak Baku Lengkap",
    description:
      "Tabel perbandingan kata baku dan tidak baku dalam Kamus Besar Bahasa Indonesia (KBBI) Edisi Keenam: apotek vs apotik, analisis vs analisa, praktik vs praktek.",
    path: canonicalPath,
    noindex: Boolean(filterQuery),
  });
}

export default async function BakuIndexPage({ searchParams }: BakuIndexProps) {
  const { q, page } = await searchParams;
  const filterQuery = (q || "").trim();
  const currentPage = Math.max(1, parseInt(page || "1", 10) || 1);
  const paged = await getBakuPairsList(filterQuery, currentPage, 15);

  return (
    <article>
      <SearchBox />
      <Breadcrumbs items={[{ name: "Beranda", href: "/" }, { name: "Baku vs Tidak Baku" }]} />
      <header className="page-head">
        <h1>Kata baku &amp; tidak baku</h1>
        <p className="page-sub">
          {paged.totalItems.toLocaleString("id-ID")} pasangan kata, dirujuk dari KBBI
          Edisi VI
        </p>
      </header>

      <form method="GET" action="/baku" className="search-row" style={{ marginBottom: "16px" }}>
        <input
          type="text"
          name="q"
          defaultValue={filterQuery}
          placeholder="Saring pasangan baku (mis. apotik)"
          className="search-input"
          style={{ fontSize: "15px", padding: "8px 12px" }}
        />
        <button type="submit" className="btn">
          Saring
        </button>
        {filterQuery && (
          <a href="/baku" className="btn btn-outline">
            Atur ulang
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

      <div className="table-scroll">
        <table
          className="stack-table"
          style={{
            width: "100%",
            marginBottom: "16px",
            fontSize: "14px",
          }}
        >
          <thead>
            <tr style={{ textAlign: "left" }}>
              <th style={{ padding: "10px 12px", borderRight: "1px solid var(--border-soft)" }}>
                Bentuk baku
              </th>
              <th style={{ padding: "10px 12px", borderRight: "1px solid var(--border-soft)" }}>
                Tidak baku
              </th>
              <th style={{ padding: "10px 12px", borderRight: "1px solid var(--border-soft)" }}>
                Definisi
              </th>
              <th style={{ padding: "10px 12px" }}>Perbandingan</th>
            </tr>
          </thead>
          <tbody>
            {paged.items.map((p) => {
              const bakuSlug = slugify(p.bakuKata);
              return (
                <tr key={p.bakuSlug}>
                  <td
                    data-label="Bentuk baku"
                    style={{ padding: "10px 12px", borderRight: "1px solid var(--border-soft)", fontWeight: 700 }}
                  >
                    <a href={`/${encodeURIComponent(bakuSlug)}`}>{p.bakuKata.toUpperCase()}</a> (
                    {p.syllables})
                  </td>
                  <td
                    data-label="Bentuk tidak baku"
                    style={{
                      padding: "10px 12px",
                      borderRight: "1px solid var(--border-soft)",
                      textDecoration: "line-through",
                    }}
                  >
                    {p.variants.map((v, idx) => (
                      <span key={v.slug}>
                        {idx > 0 && ", "}
                        <a href={`/${encodeURIComponent(v.slug)}`}>{v.kata.toUpperCase()}</a>
                      </span>
                    ))}
                  </td>
                  <td
                    data-label="Ringkasan definisi"
                    style={{ padding: "10px 12px", borderRight: "1px solid var(--border-soft)" }}
                  >
                    <SensePreview kata={p.bakuKata} maknaExpanded={p.maknaExpanded} maxSenses={2} />
                  </td>
                  <td data-label="Halaman perbandingan" style={{ padding: "10px 12px" }}>
                    {p.variants.map((v) => (
                      <a
                        key={v.pairSlug}
                        href={`/baku/${v.pairSlug}`}
                        className="word-pill"
                        style={{ marginRight: "6px", display: "inline-block", marginBottom: "4px" }}
                      >
                        Bandingkan
                      </a>
                    ))}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
</div>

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
