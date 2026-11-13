"use client";

import React, { useCallback, useEffect, useId, useRef, useState } from "react";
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
  s: string; // canonical target slug
  k: string; // headword (kata)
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

/** Examples double as the empty state: no filler label, just words worth trying. */
const EXAMPLES = ["bintang", "integritas", "apotik", "analisa", "intgritas", "ajar"];

function normalizeClean(input: string): string {
  const raw = (input || "").trim().toLowerCase().replace(/·/g, "");
  if (raw === "à") return "à";
  return raw
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9\-]+/g, "");
}

function SearchIcon() {
  return (
    <svg
      className="field-icon"
      viewBox="0 0 20 20"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      aria-hidden="true"
    >
      <circle cx="8.5" cy="8.5" r="5.25" />
      <path d="M12.4 12.4 16.5 16.5" />
    </svg>
  );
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
  const [loading, setLoading] = useState(false);
  const [active, setActive] = useState(-1);
  const inputRef = useRef<HTMLInputElement>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const router = useRouter();
  const listId = useId();

  useEffect(() => {
    setQuery(defaultValue);
  }, [defaultValue]);

  // "/" focuses search; Escape closes the list.
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = document.activeElement?.tagName;
      if (e.key === "/" && tag !== "INPUT" && tag !== "TEXTAREA") {
        e.preventDefault();
        inputRef.current?.focus();
        inputRef.current?.select();
      } else if (e.key === "Escape") {
        setOpen(false);
        setActive(-1);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  useEffect(() => {
    const onClickOutside = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) {
        setOpen(false);
        setActive(-1);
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
      setLoading(false);
      setActive(-1);
      return;
    }

    let cancelled = false;
    const prefix2 = clean.replace(/[^a-z0-9]/g, "").slice(0, 2);
    setLoading(true);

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
                  (item.b && item.b.toLowerCase().startsWith(clean)),
              )
              .slice(0, 8)
              .map(
                (item): SuggestionItem => ({
                  slug: item.s,
                  kata: item.k,
                  syllables: item.y || item.l || item.k,
                  matchType: item.b
                    ? "BAKU_REDIRECT"
                    : item.s === clean
                      ? "EXACT"
                      : "PREFIX",
                  note: item.b
                    ? `Tidak baku — gunakan ${item.k}`
                    : item.d
                      ? `Kata dasar: ${item.d}`
                      : undefined,
                  preview: item.p || item.m || "",
                }),
              );

            if (matched.length > 0 && !cancelled) {
              setSuggestions(matched);
              setOpen(document.activeElement === inputRef.current);
              setActive(-1);
              setLoading(false);
              return;
            }
          }
        }

        // Fallback: typo recovery, one-letter lookups, definition search.
        const res = await fetch(`/api/search?q=${encodeURIComponent(clean)}`);
        if (!res.ok || cancelled) return;
        const data = (await res.json()) as SearchApiResponse;
        if (!cancelled) {
          const results = (data.results ?? []).slice(0, 8);
          setSuggestions(results);
          setOpen(results.length > 0 && document.activeElement === inputRef.current);
          setActive(-1);
          setLoading(false);
        }
      } catch {
        if (!cancelled) setLoading(false);
      }
    }, 90);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [query]);

  const go = useCallback(
    (slug: string) => {
      setOpen(false);
      setActive(-1);
      router.push(`/${encodeURIComponent(slug)}`);
    },
    [router],
  );

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (active >= 0 && suggestions[active]) {
      go(suggestions[active].slug);
      return;
    }
    const clean = query.replace(/·/g, "").trim().toLowerCase();
    if (!clean) return;
    setOpen(false);
    router.push(`/${encodeURIComponent(clean)}`);
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!open || suggestions.length === 0) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActive((i) => (i + 1) % suggestions.length);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((i) => (i <= 0 ? suggestions.length - 1 : i - 1));
    } else if (e.key === "Enter" && active >= 0) {
      e.preventDefault();
      go(suggestions[active].slug);
    }
  };

  return (
    <div ref={wrapRef} className={docked ? "docked-search-wrap" : "search-bar"}>
      <form
        onSubmit={onSubmit}
        className={docked ? "docked-search-form" : "hero-search-form"}
        role="search"
        autoComplete="off"
      >
        <div className="search-field">
          <SearchIcon />
          <input
            ref={inputRef}
            type="text"
            name="q"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onFocus={() => suggestions.length > 0 && setOpen(true)}
            onKeyDown={onKeyDown}
            placeholder={docked ? "Cari kata" : "Cari kata, misalnya bintang"}
            className={docked ? "docked-search-input" : "hero-search-input"}
            aria-label="Cari kata di KBBI VI"
            role="combobox"
            aria-expanded={open && suggestions.length > 0}
            aria-controls={listId}
            aria-autocomplete="list"
            aria-activedescendant={active >= 0 ? `${listId}-${active}` : undefined}
            aria-busy={loading}
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
          />
          {loading && <span className="field-spinner" aria-hidden="true" />}
        </div>
        <button type="submit" className={docked ? "docked-search-btn" : "hero-search-btn"}>
          Cari
        </button>
      </form>

      {!docked && (
        <div className="search-examples">
          <span className="search-examples-label">Coba</span>
          {EXAMPLES.map((w) => (
            <a
              key={w}
              href={`/${encodeURIComponent(w)}`}
              className="chip chip-sm"
              onClick={() => setOpen(false)}
            >
              {w}
            </a>
          ))}
          <span className="search-kbd-hint">
            <kbd>/</kbd> untuk fokus
          </span>
        </div>
      )}

      {open && suggestions.length > 0 && (
        <div className="suggest-popover" id={listId} role="listbox" aria-label="Saran kata">
          {suggestions.map((item, idx) => (
            <a
              key={`${item.slug}-${idx}`}
              id={`${listId}-${idx}`}
              href={`/${encodeURIComponent(item.slug)}`}
              role="option"
              aria-selected={idx === active}
              onClick={() => setOpen(false)}
              onMouseEnter={() => setActive(idx)}
              className="suggest-row"
              style={{ ["--i" as string]: idx }}
            >
              <span className="suggest-text">
                <span className="suggest-headword">{item.kata}</span>
                <span className="suggest-syllables">{item.syllables}</span>
                {item.note && <span className="suggest-note">{item.note}</span>}
                {item.preview && (
                  <span className="suggest-preview">
                    {truncateAtWord(item.preview || "", 110)}
                  </span>
                )}
              </span>
            </a>
          ))}
        </div>
      )}
    </div>
  );
}
