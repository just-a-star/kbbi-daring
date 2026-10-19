import type { Metadata } from "next";
import SearchBox from "@/components/SearchBox";
import { CANONICAL_DOMAINS } from "@/lib/abbreviations";

export const metadata: Metadata = {
  title: "Indeks Bidang Keilmuan & Istilah Teknis KBBI VI (v6.1.0)",
  description:
    "Direktori lengkap bidang ilmu dalam Kamus Besar Bahasa Indonesia Edisi Keenam (v6.1.0): Astronomi, Kedokteran, Hukum, Teknologi Informasi, Linguistik, Ekonomi, dan Fisika.",
};

export default function BidangDirectoryPage() {
  return (
    <article>
      <SearchBox />
      <div className="baku-banner">
        DIREKTORI BIDANG KEILMUAN &amp; ISTILAH TEKNIS KBBI VI ({CANONICAL_DOMAINS.length} kategori utama)
      </div>

      <p style={{ fontSize: "14px", marginBottom: "16px" }}>
        Pilih salah satu bidang keilmuan di bawah ini untuk melihat daftar istilah teknis beserta
        kode bidang resmi KBBI Edisi VI:
      </p>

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
              border: "1px solid #000",
              padding: "10px 12px",
              textDecoration: "none",
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              gap: "8px",
            }}
          >
            <span style={{ fontWeight: 700 }}>{dom.label}</span>
            <span className="tag-box">[{dom.code.toUpperCase()}]</span>
          </a>
        ))}
      </div>
    </article>
  );
}
