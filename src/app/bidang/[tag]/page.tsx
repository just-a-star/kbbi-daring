import type { Metadata } from "next";
import SearchBox from "@/components/SearchBox";
import Pagination from "@/components/Pagination";
import SensePreview from "@/components/SensePreview";
import { getD1Database } from "@/lib/cloudflare";
import { getEntriesByBidang } from "@/lib/db";
import { CANONICAL_DOMAINS, resolveDomainQuery } from "@/lib/abbreviations";

interface BidangTagProps {
  params: Promise<{ tag: string }>;
  searchParams: Promise<{ page?: string }>;
}

export async function generateMetadata({ params }: BidangTagProps): Promise<Metadata> {
  const { tag } = await params;
  const resolved = resolveDomainQuery(tag);
  return {
    title: `Istilah Bidang ${resolved.expanded} (${resolved.code.toUpperCase()}) — KBBI VI`,
    description: `Daftar lengkap kosakata dan istilah teknis dalam bidang ${resolved.expanded} menurut Kamus Besar Bahasa Indonesia Edisi VI (v6.1.0).`,
  };
}

export default async function BidangTagPage({ params, searchParams }: BidangTagProps) {
  const { tag } = await params;
  const { page } = await searchParams;
  const currentPage = Math.max(1, parseInt(page || "1", 10) || 1);
  const db = await getD1Database();
  const data = await getEntriesByBidang(db, tag, currentPage, 15);

  return (
    <article>
      <SearchBox />
      <div className="baku-banner">
        INDEKS ISTILAH BIDANG ILMU: <u>{data.expanded.toUpperCase()}</u> [Kode:{" "}
        {data.tag.toUpperCase()}] ({data.totalItems} entri ditemukan)
      </div>

      <section className="section-block" style={{ marginBottom: "16px" }}>
        <h2 className="section-title">JELAJAHI BIDANG ILMU LAINNYA</h2>
        <div className="pill-grid">
          {CANONICAL_DOMAINS.slice(0, 18).map((dom) => {
            const isActive =
              dom.code.toLowerCase() === data.tag.toLowerCase() ||
              dom.label.toLowerCase() === data.expanded.toLowerCase();
            return (
              <a
                key={dom.code}
                href={`/bidang/${encodeURIComponent(dom.code)}`}
                className="word-pill"
                style={{
                  background: isActive ? "#000" : "#FFF",
                  color: isActive ? "#FFF" : "#000",
                  fontWeight: isActive ? 800 : 400,
                }}
              >
                [{dom.label}]
              </a>
            );
          })}
          <a href="/bidang" className="word-pill" style={{ fontWeight: 700 }}>
            [SEMUA BIDANG &rarr;]
          </a>
        </div>
      </section>

      <Pagination
        currentPage={data.currentPage}
        totalPages={data.totalPages}
        totalItems={data.totalItems}
        pageSize={data.pageSize}
        basePath={`/bidang/${encodeURIComponent(data.tag)}`}
      />

      <section className="section-block">
        <h2 className="section-title">
          DAFTAR LEMA BIDANG {data.expanded.toUpperCase()} ({data.totalItems} ENTRI)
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
                    {item.syllables}
                  </span>
                </div>
                <SensePreview kata={item.kata} maknaExpanded={item.makna_expanded} />
              </div>
            ))}
          </div>
        ) : (
          <div style={{ border: "1px solid #000", padding: "12px", fontSize: "14px" }}>
            Belum ada entri untuk bidang <strong>{data.expanded}</strong> di sampel lokal saat ini.
            Coba pilih bidang populer seperti{" "}
            <a href="/bidang/astron">[Astronomi]</a>,{" "}
            <a href="/bidang/pendidikan">[Pendidikan]</a>,{" "}
            <a href="/bidang/hukum">[Hukum]</a>,{" "}
            <a href="/bidang/ti">[Teknologi Informasi]</a>, atau{" "}
            <a href="/bidang/dok">[Kedokteran]</a>.
          </div>
        )}
      </section>

      <Pagination
        currentPage={data.currentPage}
        totalPages={data.totalPages}
        totalItems={data.totalItems}
        pageSize={data.pageSize}
        basePath={`/bidang/${encodeURIComponent(data.tag)}`}
      />
    </article>
  );
}
