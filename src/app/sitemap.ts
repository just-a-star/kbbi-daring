import type { MetadataRoute } from "next";
import { AFFIX_HUBS, CANONICAL_DOMAINS, WORD_CLASS_HUBS } from "@/lib/abbreviations";

export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl = "https://kbbi6.id";
  const coreWords = [
    "aba",
    "tentang",
    "integritas",
    "bintang",
    "apotek",
    "analisis",
    "praktik",
    "risiko",
    "jadwal",
    "kualitas",
    "aktivitas",
    "efektivitas",
    "otoritas",
    "realitas",
    "ajar",
    "tulis",
    "hukum",
    "kamus",
    "kata",
    "bahasa",
    "sajak",
    "rima",
  ];

  const entries: MetadataRoute.Sitemap = [
    { url: baseUrl, lastModified: new Date(), changeFrequency: "weekly", priority: 1.0 },
    { url: `${baseUrl}/tentang-kamus`, lastModified: new Date(), changeFrequency: "monthly", priority: 0.9 },
    { url: `${baseUrl}/baku`, lastModified: new Date(), changeFrequency: "weekly", priority: 0.9 },
    { url: `${baseUrl}/rima`, lastModified: new Date(), changeFrequency: "weekly", priority: 0.9 },
    { url: `${baseUrl}/bidang`, lastModified: new Date(), changeFrequency: "weekly", priority: 0.9 },
    { url: `${baseUrl}/imbuhan`, lastModified: new Date(), changeFrequency: "weekly", priority: 0.9 },
    { url: `${baseUrl}/kelas`, lastModified: new Date(), changeFrequency: "weekly", priority: 0.9 },
  ];

  for (const w of coreWords) {
    entries.push({
      url: `${baseUrl}/${w}`,
      lastModified: new Date(),
      changeFrequency: "monthly",
      priority: 0.9,
    });
  }

  for (const h of AFFIX_HUBS) {
    entries.push({
      url: `${baseUrl}/imbuhan/${h.slug}`,
      lastModified: new Date(),
      changeFrequency: "monthly",
      priority: 0.8,
    });
  }

  for (const c of WORD_CLASS_HUBS) {
    entries.push({
      url: `${baseUrl}/kelas/${c.slug}`,
      lastModified: new Date(),
      changeFrequency: "monthly",
      priority: 0.8,
    });
  }

  for (const dom of CANONICAL_DOMAINS) {
    entries.push({
      url: `${baseUrl}/bidang/${encodeURIComponent(dom.code)}`,
      lastModified: new Date(),
      changeFrequency: "monthly",
      priority: 0.8,
    });
  }

  return entries;
}
