import type { DictionaryEntry } from "./db";

export function buildWordJsonLd(entry: DictionaryEntry, siteUrl = "https://kamusdaring.web.id") {
  const canonicalUrl = `${siteUrl}/${encodeURIComponent(entry.slug)}`;
  const primaryDef =
    entry.senses[0]?.def_expanded ||
    `Definisi dan arti kata ${entry.kata} dalam Kamus Besar Bahasa Indonesia (KBBI) Edisi VI.`;

  const definedTerm = {
    "@context": "https://schema.org",
    "@type": "DefinedTerm",
    "@id": canonicalUrl,
    name: entry.kata,
    termCode: entry.syllables,
    description: primaryDef,
    inDefinedTermSet: {
      "@type": "DefinedTermSet",
      name: "Kamus Besar Bahasa Indonesia (KBBI) Edisi VI",
      url: siteUrl,
    },
  };

  const webPage = {
    "@context": "https://schema.org",
    "@type": "WebPage",
    "@id": `${canonicalUrl}#webpage`,
    url: canonicalUrl,
    name: `Arti Kata ${entry.kata} — KBBI VI`,
    inLanguage: "id-ID",
    mainEntity: {
      "@id": canonicalUrl,
    },
    isPartOf: {
      "@id": `${siteUrl}/#website`,
    },
  };

  return [definedTerm, webPage];
}
