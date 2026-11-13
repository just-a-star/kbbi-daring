import type { Metadata } from "next";
import SearchBox from "@/components/SearchBox";
import Breadcrumbs from "@/components/Breadcrumbs";
import { CANONICAL_DOMAINS } from "@/lib/abbreviations";
import { pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata({
  title: "Indeks Bidang Keilmuan & Istilah Teknis",
  description:
    "Direktori lengkap bidang ilmu dalam Kamus Besar Bahasa Indonesia Edisi Keenam: Astronomi, Kedokteran, Hukum, Teknologi Informasi, Linguistik, Ekonomi, dan Fisika.",
  path: "/bidang",
});

export default function BidangDirectoryPage() {
  return (
    <article>
      <SearchBox />
      <Breadcrumbs items={[{ name: "Beranda", href: "/" }, { name: "Bidang Ilmu" }]} />
      <header className="page-head">
        <h1>Bidang keilmuan</h1>
        <p className="page-sub">
          {CANONICAL_DOMAINS.length} bidang, dari astronomi sampai zoologi
        </p>
      </header>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fill, minmax(250px, 1fr))",
          gap: "10px",
        }}
      >
        {CANONICAL_DOMAINS.map((dom) => (
          <a
            key={dom.code}
            href={`/bidang/${encodeURIComponent(dom.code)}`}
            style={{
              border: "1px solid var(--border-soft)",
              borderRadius: "10px",
              background: "var(--bg-card)",
              padding: "12px 14px",
              textDecoration: "none",
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              gap: "8px",
            }}
          >
            <span style={{ fontWeight: 700 }}>{dom.label}</span>
            <span className="tag-box">{dom.code.toUpperCase()}</span>
          </a>
        ))}
      </div>
    </article>
  );
}
