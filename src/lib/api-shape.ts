import type { DictionaryEntry, RelationItem } from "./db";

/**
 * Public representation of a dictionary entry.
 * Deliberately flat and stable: renaming internal fields must not break clients.
 */
export interface PublicRelation {
  slug: string;
  word: string;
  relation: "derived" | "compound" | "proverb" | "figurative" | "variant";
}

export interface PublicVerse {
  number: number;
  wordClass: string | null;
  domain: string | null;
  definition: string;
  examples: string[];
}

export interface PublicWord {
  slug: string;
  headword: string;
  syllables: string;
  pronunciation: string | null;
  etymology: string | null;
  root: { slug: string; word: string } | null;
  wordClasses: string[];
  domains: string[];
  registers: string[];
  originLanguages: string[];
  senses: PublicVerse[];
  relations: PublicRelation[];
  rhymes: Array<{ slug: string; headword: string; syllables: string }>;
  /** Present when the requested spelling is a non-standard form. */
  correction: {
    type: "nonstandard" | "typo" | "derived";
    input: string;
    canonical: string;
  } | null;
}

function relationKind(type: RelationItem["rel_type"]): PublicRelation["relation"] {
  switch (type) {
    case "turunan":
      return "derived";
    case "gabungan":
      return "compound";
    case "peribahasa":
      return "proverb";
    case "kiasan":
      return "figurative";
    default:
      return "variant";
  }
}

export function toPublicWord(entry: DictionaryEntry): PublicWord {
  const correction = entry.baku_RedirectFrom
    ? {
        type: "nonstandard" as const,
        input: entry.baku_RedirectFrom,
        canonical: entry.kata,
      }
    : entry.typo_ResolvedFrom
      ? {
          type: "typo" as const,
          input: entry.typo_ResolvedFrom,
          canonical: entry.kata,
        }
      : entry.sublemma_ResolvedFrom
        ? {
            type: "derived" as const,
            input: entry.sublemma_ResolvedFrom,
            canonical: entry.kata,
          }
        : null;

  return {
    slug: entry.slug,
    headword: entry.kata,
    syllables: entry.syllables,
    pronunciation: entry.pelafalan ? `/ ${entry.pelafalan} /`.replace(/\s+/g, "") : null,
    etymology: entry.etimologi || null,
    root: entry.dasar_kata
      ? { slug: entry.dasar_slug || entry.dasar_kata, word: entry.dasar_kata }
      : null,
    wordClasses: entry.tags_kelas.filter(Boolean),
    domains: entry.tags_bidang.map((tag) => tag.expanded).filter(Boolean),
    registers: entry.tags_ragam.map((tag) => tag.expanded).filter(Boolean),
    originLanguages: entry.tags_bahasa.map((tag) => tag.expanded).filter(Boolean),
    senses: entry.senses.map((sense) => ({
      number: sense.sense_num,
      wordClass: sense.pos_expanded || null,
      domain: sense.bidang_expanded || null,
      definition: sense.def_expanded,
      examples: sense.examples,
    })),
    relations: entry.relations.map((relation) => ({
      slug: relation.target_slug,
      word: relation.target_display,
      relation: relationKind(relation.rel_type),
    })),
    rhymes: entry.rhymes.map((rhyme) => ({
      slug: rhyme.slug,
      headword: rhyme.kata,
      syllables: rhyme.syllables,
    })),
    correction,
  };
}
