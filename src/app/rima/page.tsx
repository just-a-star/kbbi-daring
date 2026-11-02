import type { Metadata } from "next";
import SearchBox from "@/components/SearchBox";
import Breadcrumbs from "@/components/Breadcrumbs";
import Pagination from "@/components/Pagination";
import SensePreview from "@/components/SensePreview";
import { getEntriesByRhyme } from "@/lib/db";
import { pageMetadata } from "@/lib/seo";

interface RimaHubProps {
  searchParams: Promise<{ suku?: string; page?: string }>;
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

export async function generateMetadata({ searchParams }: RimaHubProps): Promise<Metadata> {
  const { suku, page } = await searchParams;
  const activeSuku = (suku || "tas").trim().toLowerCase().replace(/^-/, "");
  const currentPage = Math.max(1, parseInt(page || "1", 10) || 1);
  const path = suku
    ? `/rima/${encodeURIComponent(activeSuku)}${currentPage > 1 ? `?page=${currentPage}` : ""}`
    : "/rima";
  return pageMetadata({
    title: "Pencari Rima & Sajak Suku Kata Akhir",
    description:
      "Temukan kata-kata bahasa Indonesia yang berima atau bersajak akhir sama berdasarkan pemenggalan suku kata resmi KBBI Edisi VI untuk puisi, pantun, dan lirik lagu.",
    path,
  });
}

export default async function RimaIndexPage({ searchParams }: RimaHubProps) {
  const { suku, page } = await searchParams;
  const activeSuku = (suku || "").trim().toLowerCase().replace(/^-/, "");
  const currentPage = Math.max(1, parseInt(page || "1", 10) || 1);
  const data = activeSuku
    ? await getEntriesByRhyme(activeSuku, currentPage, 15)
    : null;

  return (
    <article>
      <SearchBox />
      <Breadcrumbs
        items={[
          { name: "Beranda", href: "/" },
          { name: "Rima / Sajak", href: "/rima" },
          ...(data ? [{ name: `-${data.suku}` }] : []),
        ]}
      />
      <h1 className="baku-banner">
        {data ? (
          <>
            PENCARI RIMA &amp; SAJAK AKHIR SUKU KATA KBBI VI (Suku Aktif:{" "}
            <u>-{data.suku.toUpperCase()}</u> &middot; {data.totalItems} entri)
          </>
        ) : (
          <>PENCARI RIMA &amp; SAJAK SUKU KATA AKHIR KBBI VI</>
        )}
      </h1>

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
          CARI RIMA
        </button>
      </form>

      {!data && (
        <p style={{ fontSize: "14px", marginBottom: "16px", color: "var(--text-secondary)" }}>
          Ketik akhiran suku kata atau pilih salah satu rima populer di bawah ini.
        </p>
      )}

      <section className="section-block" style={{ marginBottom: "16px" }}>
        <h2 className="section-title">PILIH RIMA SUKU KATA AKHIR POPULER</h2>
        <div className="pill-grid">
          {POPULAR_RHYMES.map((r) => (
            <a
              key={r}
              href={`/rima/${r}`}
              className="word-pill"
              style={{
                background: r === data?.suku ? "var(--brand-navy)" : "var(--bg-card)",
                color: r === data?.suku ? "#FFFFFF" : "var(--text-secondary)",
                borderColor: r === data?.suku ? "var(--brand-navy)" : "var(--border-soft)",
                fontWeight: r === data?.suku ? 700 : 500,
              }}
            >
              -{r}
            </a>
          ))}
        </div>
      </section>

      {data && (
        <>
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
            <div style={{ display: "grid", gap: "10px" }}>
              {data.items.map((item) => (
                <div key={item.slug} style={{ border: "1px solid var(--border-soft)", borderRadius: "10px", background: "var(--bg-card)", padding: "12px 14px" }}>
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
            basePath={`/rima/${encodeURIComponent(data.suku)}`}
          />
        </>
      )}
    </article>
  );
}
