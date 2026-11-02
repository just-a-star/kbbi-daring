import type { Metadata } from "next";

export const SITE_URL = "https://kamusdaring.web.id";
export const SITE_NAME = "KBBI VI — Kamus Daring Independen";
export const SITE_TITLE = "KBBI VI — Kamus Besar Bahasa Indonesia Edisi Keenam";
export const DEFAULT_OG_IMAGE = "/og.png";

interface PageMetadataInput {
  title: string;
  description: string;
  path: string;
  noindex?: boolean;
  type?: "website" | "article";
}

/**
 * Builds consistent metadata (canonical, Open Graph, Twitter) for a page.
 * `path` must be the canonical, query-free path (e.g. "/baku" or "/apotek").
 */
export function pageMetadata({
  title,
  description,
  path,
  noindex = false,
  type = "website",
}: PageMetadataInput): Metadata {
  return {
    title,
    description,
    alternates: {
      canonical: path,
    },
    openGraph: {
      title,
      description,
      url: path,
      siteName: SITE_NAME,
      locale: "id_ID",
      type,
      images: [
        {
          url: DEFAULT_OG_IMAGE,
          width: 1200,
          height: 630,
          alt: title,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [DEFAULT_OG_IMAGE],
    },
    ...(noindex
      ? { robots: { index: false, follow: true } }
      : {
          robots: {
            index: true,
            follow: true,
            googleBot: {
              index: true,
              follow: true,
              "max-image-preview": "large",
              "max-snippet": -1,
              "max-video-preview": -1,
            },
          },
        }),
  };
}

export function websiteJsonLd() {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    "@id": `${SITE_URL}/#website`,
    url: SITE_URL,
    name: SITE_TITLE,
    description:
      "Kamus Besar Bahasa Indonesia Edisi VI dengan lebih dari 194.000 entri, pelafalan, etimologi, bidang ilmu, pohon morfologi, imbuhan, rima, dan pemeriksaan kata baku.",
    inLanguage: "id-ID",
    publisher: {
      "@type": "Organization",
      "@id": `${SITE_URL}/#organization`,
      name: SITE_NAME,
      url: SITE_URL,
      logo: {
        "@type": "ImageObject",
        url: `${SITE_URL}/Flag_of_Indonesia.svg.webp`,
      },
    },
    potentialAction: {
      "@type": "SearchAction",
      target: {
        "@type": "EntryPoint",
        urlTemplate: `${SITE_URL}/?q={search_term_string}`,
      },
      "query-input": "required name=search_term_string",
    },
  };
}
