import type { Metadata, Viewport } from "next";
import "./globals.css";
import Image from "next/image";
import {
  DEFAULT_OG_IMAGE,
  SITE_NAME,
  SITE_TITLE,
  SITE_URL,
  websiteJsonLd,
} from "@/lib/seo";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: SITE_TITLE,
    // Jangan memakai kata "Resmi": situs ini adalah cermin independen dari
    // data KBBI VI, bukan layanan resmi Badan Pengembangan dan Pembinaan Bahasa.
    template: "%s | KBBI VI",
  },
  description:
    "Kamus Besar Bahasa Indonesia Edisi VI: 194.000+ entri, arti kata, pelafalan, etimologi, morfologi, imbuhan, rima, dan kata baku.",
  applicationName: "KBBI VI",
  authors: [{ name: "KBBI VI" }],
  creator: "KBBI VI",
  publisher: "KBBI VI",
  category: "reference",
  keywords: [
    "KBBI",
    "KBBI VI",
    "Kamus Besar Bahasa Indonesia",
    "kamus daring",
    "arti kata",
    "ejaan baku",
    "kata baku",
    "etimologi",
    "rima",
    "imbuhan",
  ],
  openGraph: {
    type: "website",
    locale: "id_ID",
    url: "/",
    siteName: SITE_NAME,
    title: SITE_TITLE,
    description:
      "Kamus Besar Bahasa Indonesia Edisi VI dengan lebih dari 194.000 entri: arti kata, ejaan baku, etimologi, morfologi, dan rima.",
    images: [
      {
        url: DEFAULT_OG_IMAGE,
        width: 1200,
        height: 630,
        alt: SITE_TITLE,
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: SITE_TITLE,
    description:
      "Kamus Besar Bahasa Indonesia Edisi VI dengan lebih dari 194.000 entri: arti kata, ejaan baku, etimologi, morfologi, dan rima.",
    images: [DEFAULT_OG_IMAGE],
  },
  icons: {
    icon: "/Flag_of_Indonesia.svg.webp",
    apple: "/Flag_of_Indonesia.svg.webp",
  },
  formatDetection: {
    telephone: false,
    email: false,
    address: false,
  },
};

export const viewport: Viewport = {
  themeColor: "#1e3a8a",
  colorScheme: "light",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id">
      <body>
        <a href="#main" className="skip-link">
          Lewati ke konten utama
        </a>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(websiteJsonLd()) }}
        />
        <header className="top-navbar">
          <div className="top-navbar-inner">
            <a href="/" className="brand-logo">
              <span className="brand-badge">KBBI VI</span>
              <Image
                src="/Flag_of_Indonesia.svg.webp"
                width={20}
                height={15}
                alt="Bendera Indonesia"
              />
              <span className="brand-meta">Edisi Keenam</span>
            </a>

            <nav aria-label="Navigasi Kamus" className="nav-links">
              <a href="/" className="nav-pill">
                Kamus
              </a>
              <a href="/baku" className="nav-pill">
                Baku vs Tidak Baku
              </a>
              <a href="/rima" className="nav-pill">
                Rima / Sajak
              </a>
              <a href="/bidang" className="nav-pill">
                Bidang Ilmu
              </a>
              <a href="/imbuhan" className="nav-pill">
                Imbuhan
              </a>
              <a href="/kelas" className="nav-pill">
                Kelas Kata
              </a>
              <a href="/tentang-kamus" className="nav-pill">
                Tentang
              </a>
            </nav>

            <span className="nav-shortcut">
              Tekan <kbd>/</kbd> untuk mencari &middot; 194.000+ entri
            </span>
          </div>
        </header>

        <main id="main" className="app-shell">
          {children}
        </main>

        <footer className="site-footer" style={{ paddingTop: 0 }}>
          <div
            className="site-footer-inner"
            style={{ maxWidth: "960px", margin: "0 auto", padding: "18px 20px 28px" }}
          >
            <span>
              KBBI Edisi VI &middot; Lapor masalah:{" "}
              <a href="mailto:bint.rahmatullah@gmail.com">bint.rahmatullah@gmail.com</a>
            </span>
            <nav aria-label="Tautan footer" className="footer-links">
              <a href="/tentang-kamus">Tentang Kamus</a>
              <a href="/baku">Baku vs Tidak Baku</a>
              <a href="/imbuhan">Panduan Imbuhan</a>
              <a href="/rima">Sajak &amp; Rima</a>
              <a href="/bidang">Bidang Ilmu</a>
              <a href="/sitemap.xml">Sitemap XML</a>
            </nav>
          </div>
        </footer>
      </body>
    </html>
  );
}
