import { permanentRedirect } from "next/navigation";
import type { Metadata } from "next";
import SearchBox from "@/components/SearchBox";
import Breadcrumbs from "@/components/Breadcrumbs";
import Pagination from "@/components/Pagination";
import SensePreview from "@/components/SensePreview";
import { getEntriesByKelas } from "@/lib/db";
import { WORD_CLASS_HUBS } from "@/lib/abbreviations";
import { pageMetadata } from "@/lib/seo";

interface KelasProps {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ page?: string }>;
}

export async function generateMetadata({ params, searchParams }: KelasProps): Promise<Metadata> {
  const { slug } = await params;
  const { page } = await searchParams;
  const decoded = decodeURIComponent(slug);
  const currentPage = Math.max(1, parseInt(page || "1", 10) || 1);
  return pageMetadata({
    title: `Daftar Kata Kelas ${decoded.toUpperCase()}`,
    description: `Daftar lengkap lema berkelas kata ${decoded} dalam Kamus Besar Bahasa Indonesia Edisi VI.`,
    path: `/kelas/${encodeURIComponent(decoded.toLowerCase())}${currentPage > 1 ? `?page=${currentPage}` : ""}`,
  });
}

export default async function KelasDetailPage({ params, searchParams }: KelasProps) {
  const { slug } = await params;
  const { page } = await searchParams;
  const currentPage = Math.max(1, parseInt(page || "1", 10) || 1);
  const data = await getEntriesByKelas(slug, currentPage, 15);

  if (slug !== data.slug) {
    permanentRedirect(`/kelas/${encodeURIComponent(data.slug)}`);
  }

  return (
    <article>
      <SearchBox />
      <Breadcrumbs
        items={[
          { name: "Beranda", href: "/" },
          { name: "Kelas Kata", href: "/kelas" },
          { name: data.slug.toUpperCase() },
        ]}
      />
      <h1 className="baku-banner">
        INDEKS KELAS KATA KBBI VI:{" "}
        <span className="tag-kelas" style={{ fontSize: "16px" }}>
          {data.slug.toUpperCase()}
        </span>{" "}
        ({data.totalItems} entri ditemukan)
      </h1>

      <section className="section-block" style={{ marginBottom: "16px" }}>
        <h2 className="section-title">PILIH KELAS KATA LAINNYA</h2>
        <div className="pill-grid">
          {WORD_CLASS_HUBS.map((c) => {
            const isAct = c.slug.replace(/-/g, " ") === data.slug;
            return (
              <a
                key={c.slug}
                href={`/kelas/${c.slug}`}
                className="tag-kelas"
                style={{
                  background: isAct ? "#DC2626" : "#FEF2F2",
                  color: isAct ? "#FFF" : "#DC2626",
                  fontWeight: 800,
                }}
              >
                {c.label}
              </a>
            );
          })}
        </div>
      </section>

      <Pagination
        currentPage={data.currentPage}
        totalPages={data.totalPages}
        totalItems={data.totalItems}
        pageSize={data.pageSize}
        basePath={`/kelas/${encodeURIComponent(slug)}`}
      />

      <section className="section-block">
        <h2 className="section-title">
          DAFTAR LEMA KELAS {data.slug.toUpperCase()} ({data.totalItems} ENTRI)
        </h2>
        <div style={{ display: "grid", gap: "10px" }}>
          {data.items.map((item) => (
            <div key={item.slug} style={{ border: "1px solid var(--border-soft)", borderRadius: "10px", background: "var(--bg-card)", padding: "12px 14px" }}>
              <div style={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap" }}>
                <strong>
                  <a href={`/${encodeURIComponent(item.slug)}`}>
                    {(item.kata || item.slug).toUpperCase()}
                  </a>
                </strong>
                <span className="syllables" style={{ fontSize: "14px" }}>
                  {item.syllables}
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
        basePath={`/kelas/${encodeURIComponent(slug)}`}
      />
    </article>
  );
}
