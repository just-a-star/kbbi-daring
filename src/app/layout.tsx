import type { Metadata } from "next";
import "./globals.css";
import Image from 'next/image'

export const metadata: Metadata = {
  title: {
    default: "KBBI VI - Kamus Besar Bahasa Indonesia Edisi Keenam (v6.1.0)",
    template: "%s | KBBI VI - Kamus Besar Bahasa Indonesia Resmi",
  },
  description:
    "Kamus Besar Bahasa Indonesia Edisi VI (v6.1.0) tercepat tanpa iklan: 194.000+ entri, pelafalan, etimologi, bidang ilmu, pohon morfologi, ensiklopedia imbuhan, rima akhir, dan cek kata baku vs tidak baku.",
  icons: {
    icon: "/Flag_of_Indonesia.svg.webp",
    apple: "/Flag_of_Indonesia.svg.webp",
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id">
      <body>
        <main className="shell">
          <header className="topbar">
            <div style={{ background: "black", color: "white", display: "flex", alignItems: "center", gap: "10px", flexWrap: "wrap", padding: "5px" }}>
              <a
                href="/"
                className="brand reverse"
                style={{ display: "inline-flex", alignItems: "center", gap: "10px" }}
              >
                KBBI VI
                <Image
                  src="/Flag_of_Indonesia.svg.webp"
                  width={20}
                  height={15}
                  alt="Flag of Indonesia"
                />
              </a>
              <span style={{ fontFamily: "ui-monospace, monospace", fontSize: "12px", fontWeight: 700 }}>
                v6.1.0 &middot; Kamus Besar Bahasa Indonesia
              </span>
            </div>
            <span style={{ fontFamily: "ui-monospace, monospace", fontSize: "12px" }}>
              [ / ] Tekan untuk cari &middot; 194.000+ Entri
            </span>
          </header>

          <nav
            aria-label="Navigasi Kamus"
            style={{
              display: "flex",
              flexWrap: "wrap",
              gap: "6px",
              paddingBottom: "12px",
              marginBottom: "16px",
              borderBottom: "1px solid #000",
            }}
          >
            <a href="/" className="word-pill" style={{ fontWeight: 700 }}>
              1. KAMUS
            </a>
            <a href="/baku" className="word-pill" style={{ fontWeight: 700 }}>
              2. BAKU VS TIDAK BAKU
            </a>
            <a href="/rima" className="word-pill" style={{ fontWeight: 700 }}>
              3. RIMA / SAJAK
            </a>
            <a href="/bidang" className="word-pill" style={{ fontWeight: 700 }}>
              4. BIDANG ILMU
            </a>
            <a href="/imbuhan" className="word-pill" style={{ fontWeight: 700 }}>
              5. IMBUHAN &amp; KAIDAH
            </a>
            <a href="/kelas" className="word-pill" style={{ fontWeight: 700 }}>
              6. KELAS KATA
            </a>
            <a href="/tentang-kamus" className="word-pill" style={{ fontWeight: 700 }}>
              7. TENTANG KAMUS
            </a>
          </nav>

          {children}

          <footer
            style={{
              borderTop: "3px double #000",
              marginTop: "32px",
              paddingTop: "12px",
              fontSize: "12px",
              fontFamily: "ui-monospace, monospace",
              display: "flex",
              justifyContent: "space-between",
              flexWrap: "wrap",
              gap: "8px",
            }}
          >
            <span>
              KBBI Edisi VI (v6.1.0) &middot; Lapor masalah:{" "}
              <a href="mailto:bint.rahmatullah@gmail.com">bint.rahmatullah@gmail.com</a>
            </span>
            <div>
              <a href="/tentang-kamus" style={{ marginRight: "10px" }}>
                Tentang Kamus
              </a>
              <a href="/baku" style={{ marginRight: "10px" }}>
                Baku vs Tidak Baku
              </a>
              <a href="/imbuhan" style={{ marginRight: "10px" }}>
                Panduan Imbuhan
              </a>
              <a href="/rima" style={{ marginRight: "10px" }}>
                Sajak &amp; Rima
              </a>
              <a href="/bidang" style={{ marginRight: "10px" }}>
                Bidang Ilmu
              </a>
              <a href="/sitemap.xml">Sitemap XML</a>
            </div>
          </footer>
        </main>
      </body>
    </html>
  );
}
