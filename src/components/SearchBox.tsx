"use client";

import React, { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { truncateAtWord } from "@/lib/text";

interface SuggestionItem {
  slug: string;
  kata: string;
  syllables: string;
  matchType: "EXACT" | "BAKU_REDIRECT" | "PREFIX" | "MORPHOLOGY" | "FTS" | "TYPO_CORRECTION";
  note?: string;
  preview: string;
}

interface ShardItem {
  s: string;  // canonical target slug
  k: string;  // headword (kata)
  y?: string; // syllables
  l?: string; // syllables (legacy alias)
  c?: string; // word class
  d?: string; // dasar_kata
  b?: string; // tidak baku variant (if alias)
  p?: string; // short preview
  m?: string; // short preview (legacy alias)
}
interface SearchApiResponse {
  results?: SuggestionItem[];
}
const SHARD_CACHE = new Map<string, ShardItem[]>();

function normalizeClean(input: string): string {
  const raw = (input || "").trim().toLowerCase().replace(/·/g, "");
  if (raw === "à") return "à";
  return raw
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9\-]+/g, "");
}

export default function SearchBox({
  defaultValue = "",
  docked = false,
}: {
  defaultValue?: string;
  docked?: boolean;
}) {
  const [query, setQuery] = useState(defaultValue);
  const [suggestions, setSuggestions] = useState<SuggestionItem[]>([]);
  const [open, setOpen] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const router = useRouter();

  useEffect(() => {
    setQuery(defaultValue);
  }, [defaultValue]);

  // Keyboard shortcut: press '/' anywhere to focus the search input
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.key === "/" &&
        document.activeElement?.tagName !== "INPUT" &&
        document.activeElement?.tagName !== "TEXTAREA"
      ) {
        e.preventDefault();
        inputRef.current?.focus();
        inputRef.current?.select();
      } else if (e.key === "Escape") {
        setOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  // Close dropdown on click outside
  useEffect(() => {
    const onClickOutside = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", onClickOutside);
    return () => document.removeEventListener("mousedown", onClickOutside);
  }, []);

  useEffect(() => {
    const clean = normalizeClean(query);
    if (!clean) {
      setSuggestions([]);
      setOpen(false);
      return;
    }

    let cancelled = false;
    const prefix2 = clean.replace(/[^a-z0-9]/g, "").slice(0, 2);

    const timer = setTimeout(async () => {
      try {
        if (prefix2.length >= 2) {
          let shard = SHARD_CACHE.get(prefix2);
          if (!shard) {
            const shardRes = await fetch(`/shards/${encodeURIComponent(prefix2)}.json`);
            if (shardRes.ok) {
              shard = (await shardRes.json()) as ShardItem[];
              SHARD_CACHE.set(prefix2, shard);
            }
          }

          if (shard && shard.length > 0) {
            const matched = shard
              .filter(
                (item) =>
                  item.s.startsWith(clean) ||
                  item.k.toLowerCase().startsWith(clean) ||
                  (item.b && item.b.toLowerCase().startsWith(clean))
              )
              .slice(0, 10)
              .map((item): SuggestionItem => {
                const syl = item.y || item.l || item.k;
                const prev = item.p || item.m || "";
                const isBakuAlias = Boolean(item.b);
                return {
                  slug: item.s,
                  kata: item.k,
                  syllables: syl,
                  matchType: isBakuAlias
                    ? "BAKU_REDIRECT"
                    : item.s === clean
                      ? "EXACT"
                      : "PREFIX",
                  note: isBakuAlias
                    ? `"${item.b}" tidak baku → ${item.k.toUpperCase()}`
                    : item.d
                      ? `Kata dasar: ${item.d}`
                      : undefined,
                  preview: prev,
                };
              });

            if (matched.length > 0 && !cancelled) {
              setSuggestions(matched);
              // Only show the dropdown while the user is actually interacting
              // with the field (prevents it from covering a word page on load).
              setOpen(document.activeElement === inputRef.current);
              return;
            }
          }
        }

        // Fallback to the PostgreSQL API when the prefix shard has 0 matches
        // (typo recovery, 1-letter lookup, definition full-text search).
        const res = await fetch(`/api/search?q=${encodeURIComponent(clean)}`);
        if (!res.ok || cancelled) return;
        const data = (await res.json()) as SearchApiResponse;
        if (!cancelled) {
          const results = data.results ?? [];
          setSuggestions(results);
          setOpen(results.length > 0 && document.activeElement === inputRef.current);
        }
      } catch {
        // Ignore network errors during rapid typing
      }
    }, 85);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [query]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = query.replace(/·/g, "").trim().toLowerCase();
    if (!clean) return;
    setOpen(false);
    router.push(`/${encodeURIComponent(clean)}`);
  };

  return (
    <div ref={wrapRef} className={docked ? "docked-search-wrap" : "search-bar"}>
      <form
        onSubmit={handleSubmit}
        className={docked ? "docked-search-form" : "hero-search-form"}
        autoComplete="off"
      >
        <input
          ref={inputRef}
          type="text"
          name="q"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onFocus={() => suggestions.length > 0 && setOpen(true)}
          placeholder={
            docked
              ? "Cari kata di KBBI VI..."
              : "Cari kata: bintang, apotik"
          }
          className={docked ? "docked-search-input" : "hero-search-input"}
          aria-label="Cari kata di KBBI VI"
        />
        <button type="submit" className={docked ? "docked-search-btn" : "hero-search-btn"}>
          Cari
        </button>
      </form>

      <div className="search-quick-row">
        <span className="search-quick-label">Coba cepat:</span>
        <span className="search-quick-links">
          {["bintang", "integritas", "apotik", "analisa", "intgritas", "ajar", "a-", "à"].map((w) => (
            <a
              key={w}
              href={`/${encodeURIComponent(w)}`}
              onClick={() => setOpen(false)}
            >
              {w}
            </a>
          ))}
        </span>
        {!docked && (
          <span className="search-kbd-hint">
            Tekan <kbd>/</kbd> untuk mencari
          </span>
        )}
      </div>

      {open && suggestions.length > 0 && (
        <div className="suggest-popover" role="listbox">
          <div className="suggest-group-label">Rekomendasi instan KBBI VI</div>
          {suggestions.map((item, idx) => (
            <a
              key={`${item.slug}-${idx}`}
              href={`/${encodeURIComponent(item.slug)}`}
              onClick={() => setOpen(false)}
              className="suggest-row"
            >
              <div>
                <span className="suggest-headword">{item.kata}</span>{" "}
                <span className="suggest-syllables">({item.syllables})</span>
                {item.note && <span className="suggest-note">{item.note}</span>}
                {item.preview && (
                  <span className="suggest-preview">{truncateAtWord(item.preview || "", 95)}</span>
                )}
              </div>
            </a>
          ))}
        </div>
      )}
    </div>
  );
}
