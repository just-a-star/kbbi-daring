import type { DictionaryEntry } from "./db";

export function buildWordJsonLd(entry: DictionaryEntry, siteUrl = "https://kbbi6.id") {
  const canonicalUrl = `${siteUrl}/${encodeURIComponent(entry.slug)}`;
  const primaryDef =
    entry.senses[0]?.def_expanded ||
    `Definisi dan arti kata ${entry.kata} dalam Kamus Besar Bahasa Indonesia (KBBI) Edisi VI (v6.1.0).`;

  const definedTerm = {
    "@context": "https://schema.org",
    "@type": "DefinedTerm",
    "@id": canonicalUrl,
    name: entry.kata,
    termCode: entry.syllables,
    description: primaryDef,
    inDefinedTermSet: {
      "@type": "DefinedTermSet",
      name: "Kamus Besar Bahasa Indonesia (KBBI) Edisi VI (v6.1.0)",
      url: siteUrl,
    },
  };

  const faqQuestions: Array<Record<string, unknown>> = [
    {
      "@type": "Question",
      name: `Apa arti kata ${entry.kata} dalam KBBI VI?`,
      acceptedAnswer: {
        "@type": "Answer",
        text: entry.senses
          .map((s) => `${s.sense_num}. [${s.pos_expanded || "Umum"}] ${s.def_expanded}`)
          .join(" "),
      },
    },
    {
      "@type": "Question",
      name: `Bagaimana pemenggalan suku kata dan pelafalan ${entry.kata}?`,
      acceptedAnswer: {
        "@type": "Answer",
        text: `Pemenggalan suku kata untuk "${entry.kata}" adalah ${entry.syllables}${
          entry.pelafalan ? ` dengan pelafalan ${entry.pelafalan}` : ""
        }.`,
      },
    },
  ];

  if (entry.baku_RedirectFrom) {
    faqQuestions.unshift({
      "@type": "Question",
      name: `Mana penulisan yang baku: ${entry.kata} atau ${entry.baku_RedirectFrom}?`,
      acceptedAnswer: {
        "@type": "Answer",
        text: `Penulisan yang baku menurut KBBI Edisi VI adalah "${entry.kata.toUpperCase()}". Bentuk "${entry.baku_RedirectFrom.toUpperCase()}" adalah bentuk tidak baku.`,
      },
    });
  }

  const faqPage = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqQuestions,
  };

  return [definedTerm, faqPage];
}
