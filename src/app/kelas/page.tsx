import type { Metadata } from "next";
import SearchBox from "@/components/SearchBox";
import { WORD_CLASS_HUBS } from "@/lib/abbreviations";

export const metadata: Metadata = {
  title: "Indeks Kelas Kata Bahasa Indonesia (Nomina, Verba, Adjektiva) — KBBI VI",
  description:
    "Klasifikasi kata berdasarkan kelas kata tata bahasa baku bahasa Indonesia dalam KBBI Edisi VI: Nomina, Verba, Adjektiva, Adverbia, Numeralia, Pronomina, Partikel.",
};

export default function KelasKataDirectoryPage() {
  return (
    <article>
      <SearchBox />
      <div className="baku-banner">
        KLASIFIKASI KELAS KATA TATA BAHASA BAKU INDONESIA (KBBI VI)
      </div>

      <div style={{ display: "grid", gap: "12px" }}>
        {WORD_CLASS_HUBS.map((c) => (
          <div key={c.slug} style={{ border: "1px solid #000", padding: "12px 14px" }}>
            <h2 style={{ fontSize: "18px", fontWeight: 900, marginBottom: "4px" }}>
              <a href={`/kelas/${c.slug}`}>{c.label.toUpperCase()}</a>
            </h2>
            <p style={{ fontSize: "14px", marginBottom: "8px" }}>{c.desc}</p>
            <a
              href={`/kelas/${c.slug}`}
              className="btn btn-outline"
              style={{ padding: "4px 10px", fontSize: "12px" }}
            >
              [LIHAT DAFTAR KATA {c.slug.toUpperCase()} &rarr;]
            </a>
          </div>
        ))}
      </div>
    </article>
  );
}
