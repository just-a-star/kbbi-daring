import { permanentRedirect } from "next/navigation";
import type { Metadata } from "next";
import SearchBox from "@/components/SearchBox";
import Breadcrumbs from "@/components/Breadcrumbs";
import Pagination from "@/components/Pagination";
import SensePreview from "@/components/SensePreview";
import { getEntriesByImbuhan } from "@/lib/db";
import { AFFIX_HUBS } from "@/lib/abbreviations";
import { IMBUHAN_SECTIONS } from "@/lib/imbuhan-guide";
import { pageMetadata } from "@/lib/seo";

interface ImbuhanProps {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ page?: string }>;
}

export async function generateMetadata({ params, searchParams }: ImbuhanProps): Promise<Metadata> {
  const { slug } = await params;
  const { page } = await searchParams;
  const hub = AFFIX_HUBS.find((h) => h.slug === slug);
  const currentPage = Math.max(1, parseInt(page || "1", 10) || 1);
  return pageMetadata({
    title: `${hub ? hub.label : `Imbuhan ${slug}`} — Kaidah & Daftar Kata`,
    description:
      hub?.desc ||
      `Kaidah tata bahasa dan daftar kata berimbuhan ${slug} lengkap dengan kata dasar dan artinya dalam KBBI Edisi VI.`,
    path: `/imbuhan/${encodeURIComponent(slug.toLowerCase())}${currentPage > 1 ? `?page=${currentPage}` : ""}`,
  });
}

export default async function ImbuhanPage({ params, searchParams }: ImbuhanProps) {
  const { slug } = await params;
  const { page } = await searchParams;
  const currentPage = Math.max(1, parseInt(page || "1", 10) || 1);
  const data = await getEntriesByImbuhan(slug, currentPage, 15);
  const activeHub = AFFIX_HUBS.find((h) => h.slug === data.slug);
  const guideSection = IMBUHAN_SECTIONS.find(
    (s) => s.id === data.slug || (data.slug === "ke" && s.id === "ke-an")
  );

  if (slug !== data.slug) {
    permanentRedirect(`/imbuhan/${encodeURIComponent(data.slug)}`);
  }

  return (
    <article>
      <SearchBox />
      <Breadcrumbs
        items={[
          { name: "Beranda", href: "/" },
          { name: "Imbuhan", href: "/imbuhan" },
          { name: activeHub ? activeHub.label : data.slug },
        ]}
      />
      <header className="page-head">
        <h1>{activeHub ? activeHub.label : `Imbuhan ${data.slug}`}</h1>
        <p className="page-sub">{data.totalItems.toLocaleString("id-ID")} entri berimbuhan ini</p>
      </header>

      <section className="section-block" style={{ marginBottom: "16px" }}>
        <h2 className="section-title">Kategori lain</h2>
        <div className="pill-grid">
          {AFFIX_HUBS.map((h) => (
            <a
              key={h.slug}
              href={`/imbuhan/${h.slug}`}
              className="word-pill"
              style={{
                background: h.slug === data.slug ? "var(--brand-navy)" : "var(--bg-card)",
                color: h.slug === data.slug ? "#FFFFFF" : "var(--text-secondary)",
                borderColor: h.slug === data.slug ? "var(--brand-navy)" : "var(--border-soft)",
                fontWeight: h.slug === data.slug ? 700 : 500,
              }}
            >
              {h.label}
            </a>
          ))}
          <a href="/imbuhan" className="word-pill" style={{ fontWeight: 700 }}>
            Semua imbuhan &rarr;
          </a>
        </div>
      </section>

      {guideSection && (
        <section
          style={{
            border: "1px solid var(--border-soft)",
            borderRadius: "12px",
            background: "var(--bg-card)",
            padding: "18px 20px",
            marginBottom: "16px",
          }}
        >
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "baseline",
              flexWrap: "wrap",
              gap: "8px",
              marginBottom: "8px",
            }}
          >
            <h2 style={{ fontSize: "18px", fontWeight: 900 }}>{guideSection.title}</h2>
            <span className="tag-kelas">{guideSection.badge}</span>
          </div>
          <p style={{ fontSize: "14px", marginBottom: "8px" }}>{guideSection.summary}</p>
          {guideSection.rules && (
            <ul style={{ paddingLeft: "18px", fontSize: "13px", marginBottom: "8px", display: "grid", gap: "4px" }}>
              {guideSection.rules.map((r, i) => (
                <li key={i}>{r}</li>
              ))}
            </ul>
          )}
          {guideSection.meanings && (
            <ul style={{ paddingLeft: "18px", fontSize: "13px", marginBottom: "8px", display: "grid", gap: "4px" }}>
              {guideSection.meanings.map((m, i) => (
                <li key={i}>
                  <strong>{m.label}:</strong> <em>{m.examples}</em>
                </li>
              ))}
            </ul>
          )}
          {guideSection.notes && (
            <div style={{ border: "1px solid var(--pos-crimson-border)", borderRadius: "8px", padding: "10px 12px", background: "var(--pos-crimson-bg)", fontSize: "13px" }}>
              {guideSection.notes.map((n, i) => (
                <div key={i} style={{ fontWeight: i === 0 ? 800 : 400 }}>
                  {n}
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      <Pagination
        currentPage={data.currentPage}
        totalPages={data.totalPages}
        totalItems={data.totalItems}
        pageSize={data.pageSize}
        basePath={`/imbuhan/${encodeURIComponent(data.slug)}`}
      />

      <section className="section-block">
        <div className="section-head">
          <h2 className="section-title">Daftar kata</h2>
          <span className="section-count">{data.totalItems} entri</span>
        </div>
        {data.items.length > 0 ? (
          <div style={{ display: "grid", gap: "10px" }}>
            {data.items.map((item) => (
              <div key={item.slug} style={{ border: "1px solid var(--border-soft)", borderRadius: "10px", background: "var(--bg-card)", padding: "12px 14px" }}>
                <div style={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap" }}>
                  <div>
                    <strong>
                      <a href={`/${encodeURIComponent(item.slug)}`}>{item.kata.toUpperCase()}</a>
                    </strong>{" "}
                    {item.dasar_kata && (
                      <span className="tag-box" style={{ marginLeft: "6px" }}>
                        Kata Dasar: {item.dasar_kata}
                      </span>
                    )}
                  </div>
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
            Pilih kategori imbuhan populer di atas seperti <a href="/imbuhan/me">Awalan meN-</a>,{" "}
            <a href="/imbuhan/ber">Awalan ber-</a>, <a href="/imbuhan/pe">Awalan peN-</a>, atau{" "}
            <a href="/imbuhan/tas">Akhiran -tas</a>.
          </div>
        )}
      </section>

      <Pagination
        currentPage={data.currentPage}
        totalPages={data.totalPages}
        totalItems={data.totalItems}
        pageSize={data.pageSize}
        basePath={`/imbuhan/${encodeURIComponent(data.slug)}`}
      />
    </article>
  );
}
