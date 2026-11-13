import { permanentRedirect } from "next/navigation";
import type { Metadata } from "next";
import SearchBox from "@/components/SearchBox";
import Breadcrumbs from "@/components/Breadcrumbs";
import Pagination from "@/components/Pagination";
import SensePreview from "@/components/SensePreview";
import { getEntriesByRhyme } from "@/lib/db";
import { pageMetadata } from "@/lib/seo";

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

export async function generateMetadata({ params, searchParams }: RimaProps): Promise<Metadata> {
  const { suku } = await params;
  const { page } = await searchParams;
  const clean = decodeURIComponent(suku).replace(/^-/, "");
  const currentPage = Math.max(1, parseInt(page || "1", 10) || 1);
  return pageMetadata({
    title: `Kata Berima Akhir -${clean} (Pencari Sajak & Puisi)`,
    description: `Daftar lengkap kata bahasa Indonesia dengan persamaan bunyi suku kata akhir -${clean} dalam KBBI Edisi VI untuk penulisan puisi, pantun, dan lirik.`,
    path: `/rima/${encodeURIComponent(clean.toLowerCase())}${currentPage > 1 ? `?page=${currentPage}` : ""}`,
  });
}

export default async function RimaSukuPage({ params, searchParams }: RimaProps) {
  const { suku } = await params;
  const { page } = await searchParams;
  const currentPage = Math.max(1, parseInt(page || "1", 10) || 1);
  const data = await getEntriesByRhyme(suku, currentPage, 15);

  if (suku !== data.suku) {
    permanentRedirect(`/rima/${encodeURIComponent(data.suku)}`);
  }

  return (
    <article>
      <SearchBox />
      <Breadcrumbs
        items={[
          { name: "Beranda", href: "/" },
          { name: "Rima / Sajak", href: "/rima" },
          { name: `-${data.suku}` },
        ]}
      />
      <header className="page-head">
        <h1>Rima akhiran -{data.suku}</h1>
        <p className="page-sub">{data.totalItems.toLocaleString("id-ID")} kata berakhiran sama</p>
      </header>

      <section className="section-block" style={{ marginBottom: "16px" }}>
        <h2 className="section-title">Akhiran populer</h2>
        <div className="pill-grid">
          {POPULAR_RHYMES.map((r) => (
            <a
              key={r}
              href={`/rima/${r}`}
              className="word-pill"
              style={{
                background: r === data.suku ? "var(--brand-navy)" : "var(--bg-card)",
                color: r === data.suku ? "#FFFFFF" : "var(--text-secondary)",
                borderColor: r === data.suku ? "var(--brand-navy)" : "var(--border-soft)",
                fontWeight: r === data.suku ? 700 : 500,
              }}
            >
              -{r}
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
        ) : (
          <div style={{ border: "1px solid var(--border-soft)", borderRadius: "10px", background: "var(--bg-card)", padding: "14px", fontSize: "14px" }}>
            Belum ada lema berakhiran <strong>-{data.suku}</strong> pada sampel aktif. Silakan pilih
            suku kata rima populer di atas (seperti <a href="/rima/tas">-tas</a>,{" "}
            <a href="/rima/ang">-ang</a>, atau <a href="/rima/an">-an</a>).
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
