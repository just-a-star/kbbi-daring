import type { Metadata } from "next";
import SearchBox from "@/components/SearchBox";
import Pagination from "@/components/Pagination";
import SensePreview from "@/components/SensePreview";
import { getD1Database } from "@/lib/cloudflare";
import { getEntriesByKelas } from "@/lib/db";
import { WORD_CLASS_HUBS } from "@/lib/abbreviations";

interface KelasProps {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ page?: string }>;
}

export async function generateMetadata({ params }: KelasProps): Promise<Metadata> {
  const { slug } = await params;
  const decoded = decodeURIComponent(slug);
  return {
    title: `Daftar Kata Kelas ${decoded.toUpperCase()} — KBBI VI`,
    description: `Daftar lengkap lema berkelas kata ${decoded} dalam Kamus Besar Bahasa Indonesia Edisi VI (v6.1.0).`,
  };
}

export default async function KelasDetailPage({ params, searchParams }: KelasProps) {
  const { slug } = await params;
  const { page } = await searchParams;
  const currentPage = Math.max(1, parseInt(page || "1", 10) || 1);
  const db = await getD1Database();
  const data = await getEntriesByKelas(db, slug, currentPage, 15);

  return (
    <article>
      <SearchBox />
      <div className="baku-banner">
        INDEKS KELAS KATA KBBI VI:{" "}
        <span className="tag-kelas" style={{ fontSize: "16px" }}>
          [{data.slug.toUpperCase()}]
        </span>{" "}
        ({data.totalItems} entri ditemukan)
      </div>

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
                [{c.label}]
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
            <div key={item.slug} style={{ border: "1px solid #000", padding: "10px 12px" }}>
              <div style={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap" }}>
                <strong>
                  <a href={`/${encodeURIComponent(item.slug)}`}>{item.kata.toUpperCase()}</a>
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
