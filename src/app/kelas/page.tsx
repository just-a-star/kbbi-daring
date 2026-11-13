import type { Metadata } from "next";
import SearchBox from "@/components/SearchBox";
import Breadcrumbs from "@/components/Breadcrumbs";
import { WORD_CLASS_HUBS } from "@/lib/abbreviations";
import { pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata({
  title: "Indeks Kelas Kata Bahasa Indonesia (Nomina, Verba, Adjektiva)",
  description:
    "Klasifikasi kata berdasarkan kelas kata tata bahasa baku bahasa Indonesia dalam KBBI Edisi VI: Nomina, Verba, Adjektiva, Adverbia, Numeralia, Pronomina, Partikel.",
  path: "/kelas",
});

export default function KelasKataDirectoryPage() {
  return (
    <article>
      <SearchBox />
      <Breadcrumbs items={[{ name: "Beranda", href: "/" }, { name: "Kelas Kata" }]} />
      <header className="page-head">
        <h1>Kelas kata</h1>
        <p className="page-sub">
          {WORD_CLASS_HUBS.length} kelas kata dalam tata bahasa baku Indonesia
        </p>
      </header>

      <div style={{ display: "grid", gap: "12px" }}>
        {WORD_CLASS_HUBS.map((c) => (
          <div key={c.slug} style={{ border: "1px solid var(--border-soft)", borderRadius: "12px", background: "var(--bg-card)", padding: "16px 18px" }}>
            <h2 style={{ fontSize: "17px", fontWeight: 700, marginBottom: "4px" }}>
              <a href={`/kelas/${c.slug}`}>{c.label}</a>
            </h2>
            <p style={{ fontSize: "14px", marginBottom: "8px" }}>{c.desc}</p>
            <a
              href={`/kelas/${c.slug}`}
              className="btn btn-outline"
              style={{ padding: "4px 10px", fontSize: "12px" }}
            >
              Lihat daftar kata &rarr;
            </a>
          </div>
        ))}
      </div>
    </article>
  );
}
