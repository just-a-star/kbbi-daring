import { permanentRedirect } from "next/navigation";
import type { Metadata } from "next";
import SearchBox from "@/components/SearchBox";
import Breadcrumbs from "@/components/Breadcrumbs";
import Pagination from "@/components/Pagination";
import SensePreview from "@/components/SensePreview";
import { getEntriesByBidang } from "@/lib/db";
import { CANONICAL_DOMAINS, resolveDomainQuery } from "@/lib/abbreviations";
import { pageMetadata } from "@/lib/seo";

interface BidangTagProps {
  params: Promise<{ tag: string }>;
  searchParams: Promise<{ page?: string }>;
}

export async function generateMetadata({ params, searchParams }: BidangTagProps): Promise<Metadata> {
  const { tag } = await params;
  const { page } = await searchParams;
  const resolved = resolveDomainQuery(tag);
  const currentPage = Math.max(1, parseInt(page || "1", 10) || 1);
  return pageMetadata({
    title: `Istilah Bidang ${resolved.expanded} (${resolved.code.toUpperCase()})`,
    description: `Daftar lengkap kosakata dan istilah teknis dalam bidang ${resolved.expanded} menurut Kamus Besar Bahasa Indonesia Edisi VI.`,
    path: `/bidang/${encodeURIComponent(resolved.code)}${currentPage > 1 ? `?page=${currentPage}` : ""}`,
  });
}

export default async function BidangTagPage({ params, searchParams }: BidangTagProps) {
  const { tag } = await params;
  const { page } = await searchParams;
  const currentPage = Math.max(1, parseInt(page || "1", 10) || 1);
  const data = await getEntriesByBidang(tag, currentPage, 15);

  if (tag !== data.tag) {
    permanentRedirect(`/bidang/${encodeURIComponent(data.tag)}`);
  }

  return (
    <article>
      <SearchBox />
      <Breadcrumbs
        items={[
          { name: "Beranda", href: "/" },
          { name: "Bidang Ilmu", href: "/bidang" },
          { name: data.expanded },
        ]}
      />
      <header className="page-head">
        <h1>Istilah bidang {data.expanded}</h1>
        <p className="page-sub">{data.totalItems.toLocaleString("id-ID")} entri dalam KBBI Edisi VI</p>
      </header>

      <section className="section-block" style={{ marginBottom: "16px" }}>
        <h2 className="section-title">Bidang lain</h2>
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
                  background: isActive ? "var(--brand-navy)" : "var(--bg-card)",
                  color: isActive ? "#FFFFFF" : "var(--text-secondary)",
                  borderColor: isActive ? "var(--brand-navy)" : "var(--border-soft)",
                  fontWeight: isActive ? 700 : 500,
                }}
              >
                {dom.label}
              </a>
            );
          })}
          <a href="/bidang" className="word-pill" style={{ fontWeight: 700 }}>
            SEMUA BIDANG &rarr;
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
              <div key={item.slug} style={{ border: "1px solid var(--border-soft)", borderRadius: "10px", background: "var(--bg-card)", padding: "12px 14px" }}>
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
          <div style={{ border: "1px solid var(--border-soft)", borderRadius: "10px", background: "var(--bg-card)", padding: "14px", fontSize: "14px" }}>
            Belum ada entri untuk bidang <strong>{data.expanded}</strong> di sampel lokal saat ini.
            Coba pilih bidang populer seperti{" "}
            <a href="/bidang/astron">Astronomi</a>,{" "}
            <a href="/bidang/pendidikan">Pendidikan</a>,{" "}
            <a href="/bidang/hukum">Hukum</a>,{" "}
            <a href="/bidang/ti">Teknologi Informasi</a>, atau{" "}
            <a href="/bidang/dok">Kedokteran</a>.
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
