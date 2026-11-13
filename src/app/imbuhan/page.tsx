import type { Metadata } from "next";
import SearchBox from "@/components/SearchBox";
import Breadcrumbs from "@/components/Breadcrumbs";
import { AFFIX_HUBS } from "@/lib/abbreviations";
import { IMBUHAN_OVERVIEW, IMBUHAN_SECTIONS } from "@/lib/imbuhan-guide";
import { pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata({
  title: "Ensiklopedia & Indeks Imbuhan (Afiks) Bahasa Indonesia",
  description:
    "Panduan lengkap imbuhan bahasa Indonesia: awalan, sisipan, akhiran, apitan, klitika, dan imbuhan serapan asing beserta kaidah dan contohnya.",
  path: "/imbuhan",
});

export default function ImbuhanDirectoryPage() {
  return (
    <article>
      <SearchBox />
      <Breadcrumbs items={[{ name: "Beranda", href: "/" }, { name: "Imbuhan" }]} />
      <h1 className="baku-banner">
        ENSIKLOPEDIA &amp; INDEKS IMBUHAN (AFIKS) BAHASA INDONESIA ({AFFIX_HUBS.length} KATEGORI)
      </h1>

      {/* Bagian 1: Pengertian & Jenis Posisi Imbuhan */}
      <section className="section-block" style={{ borderTop: "none", paddingTop: 0, marginTop: 0 }}>
        <h2 style={{ fontSize: "24px", fontWeight: 900, marginBottom: "8px" }}>
          Pengertian Imbuhan (Afiks)
        </h2>
        <p style={{ fontSize: "16px", lineHeight: "1.65", marginBottom: "14px" }}>
          {IMBUHAN_OVERVIEW.definition}
        </p>

        <h2 className="section-title">
          JENIS-JENIS IMBUHAN MENURUT POSISINYA (4 BENTUK UTAMA)
        </h2>
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))",
            gap: "10px",
            marginBottom: "16px",
          }}
        >
          {IMBUHAN_OVERVIEW.positions.map((pos) => (
            <div key={pos.name} style={{ border: "1px solid var(--border-soft)", borderRadius: "10px", background: "var(--bg-card)", padding: "12px 14px" }}>
              <div style={{ fontWeight: 800, marginBottom: "4px" }}>
                <a href={`/imbuhan/${pos.slug}`}>{pos.name}</a>
              </div>
              <p style={{ fontSize: "14px" }}>{pos.examples}</p>
            </div>
          ))}
        </div>

        <h2 className="section-title">IMBUHAN SERAPAN DARI BAHASA ASING (ARAB, SANSKERTA, INGGRIS)</h2>
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))",
            gap: "10px",
            marginBottom: "16px",
          }}
        >
          {IMBUHAN_OVERVIEW.foreignAffixes.map((fa) => (
            <div key={fa.origin} style={{ border: "1px solid var(--border-soft)", borderRadius: "10px", background: "var(--bg-card)", padding: "12px 14px" }}>
              <div style={{ display: "flex", justifyContent: "space-between", gap: "8px" }}>
                <strong>
                  <a href={`/imbuhan/${fa.slug}`}>Dari {fa.origin}</a>
                </strong>
                <span className="tag-kelas" style={{ fontSize: "11px", padding: "1px 6px" }}>
                  {fa.affixes}
                </span>
              </div>
              <p style={{ fontSize: "13px", marginTop: "4px" }}>{fa.functionDesc}</p>
              <p style={{ fontSize: "13px", marginTop: "4px" }}>
                <em>Contoh:</em> {fa.examples}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Bagian 2: Fungsi Imbuhan Mengubah Kelas Kata */}
      <section className="section-block">
        <h2 className="section-title">FUNGSI IMBUHAN DALAM MENGUBAH &amp; MEMBENTUK KELAS KATA</h2>
        <p style={{ fontSize: "14px", marginBottom: "8px" }}>
          Pemakaian imbuhan dapat mengubah kelas kata dasar (misalnya dari kata benda menjadi kata
          sifat, atau kata kerja menjadi kata benda):
        </p>
        <div className="pill-grid" style={{ marginBottom: "12px" }}>
          {IMBUHAN_OVERVIEW.classChanges.map((cc, i) => (
            <span key={i} className="tag-box">
              {cc.from} &rarr; <strong>{cc.to}</strong>
            </span>
          ))}
        </div>

        <div className="table-scroll">
          <table
            className="stack-table"
            style={{
              width: "100%",
              fontSize: "14px",
              marginBottom: "16px",
            }}
          >
            <thead>
              <tr style={{ textAlign: "left" }}>
                <th style={{ padding: "10px 12px", borderRight: "1px solid var(--border-soft)" }}>Fungsi Pembentukan</th>
                <th style={{ padding: "10px 12px", borderRight: "1px solid var(--border-soft)" }}>Imbuhan Penanda</th>
                <th style={{ padding: "10px 12px" }}>Contoh Kata</th>
              </tr>
            </thead>
            <tbody>
              {IMBUHAN_OVERVIEW.functionsByTargetClass.map((fn) => (
                <tr key={fn.targetClass}>
                  <td
                    data-label="Fungsi pembentukan"
                    style={{ padding: "10px 12px", borderRight: "1px solid var(--border-soft)", fontWeight: 700 }}
                  >
                    <span className="tag-kelas" style={{ fontSize: "12px", padding: "1px 6px" }}>
                      {fn.targetClass}
                    </span>
                  </td>
                  <td
                    data-label="Imbuhan penanda"
                    style={{ padding: "10px 12px", borderRight: "1px solid var(--border-soft)", fontFamily: "var(--font-mono)" }}
                  >
                    {fn.affixes}
                  </td>
                  <td data-label="Contoh kata" style={{ padding: "10px 12px" }}>
                    {fn.examples}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
</div>
      </section>

      {/* Bagian 3: Direktori Kategori Imbuhan (Klik untuk lihat daftar kata KBBI VI) */}
      <section className="section-block">
        <h2 className="section-title">
          JELAJAHI DAFTAR KATA KBBI VI BERDASARKAN KATEGORI IMBUHAN ({AFFIX_HUBS.length} HUB)
        </h2>
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fill, minmax(270px, 1fr))",
            gap: "10px",
            marginBottom: "16px",
          }}
        >
          {AFFIX_HUBS.map((h) => (
            <div key={h.slug} style={{ border: "1px solid var(--border-soft)", borderRadius: "10px", background: "var(--bg-card)", padding: "12px 14px" }}>
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "baseline",
                  gap: "6px",
                }}
              >
                <strong style={{ fontSize: "15px" }}>
                  <a href={`/imbuhan/${h.slug}`}>{h.label}</a>
                </strong>
                <span className="tag-box" style={{ fontSize: "11px" }}>
                  {h.type.toUpperCase()}
                </span>
              </div>
              <p style={{ fontSize: "13px", marginTop: "4px", marginBottom: "8px" }}>{h.desc}</p>
              <a
                href={`/imbuhan/${h.slug}`}
                className="btn btn-outline"
                style={{ padding: "3px 8px", fontSize: "11px" }}
              >
                LIHAT KAIDAH &amp; DAFTAR KATA &rarr;
              </a>
            </div>
          ))}
        </div>
      </section>

      {/* Bagian 4: Kaidah Lengkap Tiap Imbuhan */}
      <section className="section-block">
        <h2 style={{ fontSize: "20px", fontWeight: 900, marginBottom: "12px" }}>
          Pedoman Lengkap Kaidah &amp; Makna Imbuhan Bahasa Indonesia
        </h2>
        <div style={{ display: "grid", gap: "16px" }}>
          {IMBUHAN_SECTIONS.map((sec) => (
            <div key={sec.id} id={`kaidah-${sec.id}`} style={{ border: "1px solid var(--border-soft)", borderRadius: "12px", background: "var(--bg-card)", padding: "16px 18px" }}>
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "baseline",
                  flexWrap: "wrap",
                  gap: "8px",
                  borderBottom: "1px solid var(--border-soft)",
                  paddingBottom: "8px",
                  marginBottom: "10px",
                }}
              >
                <h3 style={{ fontSize: "18px", fontWeight: 900 }}>
                  <a href={`/imbuhan/${sec.id}`}>{sec.title}</a>
                </h3>
                <span className="tag-kelas">{sec.badge}</span>
              </div>

              <p style={{ fontSize: "15px", marginBottom: "10px" }}>{sec.summary}</p>

              {sec.rules && sec.rules.length > 0 && (
                <div style={{ marginBottom: "10px" }}>
                  <div className="section-title" style={{ marginBottom: "4px" }}>
                    KAIDAH PEMBENTUKAN &amp; PELULUHAN FONEM:
                  </div>
                  <ul style={{ paddingLeft: "18px", fontSize: "14px", display: "grid", gap: "4px" }}>
                    {sec.rules.map((r, i) => (
                      <li key={i}>{r}</li>
                    ))}
                  </ul>
                </div>
              )}

              {sec.meanings && sec.meanings.length > 0 && (
                <div style={{ marginBottom: "10px" }}>
                  <div className="section-title" style={{ marginBottom: "4px" }}>
                    MAKNA YANG DIKANDUNG:
                  </div>
                  <ul style={{ paddingLeft: "18px", fontSize: "14px", display: "grid", gap: "4px" }}>
                    {sec.meanings.map((m, i) => (
                      <li key={i}>
                        <strong>{m.label}:</strong> <em>{m.examples}</em>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {sec.notes && sec.notes.length > 0 && (
                <div
                  style={{
                    border: "1px solid var(--pos-crimson-border)",
                    borderRadius: "8px",
                    padding: "10px 12px",
                    background: "var(--pos-crimson-bg)",
                    fontSize: "13px",
                  }}
                >
                  {sec.notes.map((n, i) => (
                    <div key={i} style={{ fontWeight: i === 0 ? 800 : 400, marginTop: i > 0 ? "4px" : 0 }}>
                      {n}
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      </section>
    </article>
  );
}
