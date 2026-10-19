"use client";

import React, { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";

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

export default function SearchBox({ defaultValue = "" }: { defaultValue?: string }) {
  const [query, setQuery] = useState(defaultValue);
  const [suggestions, setSuggestions] = useState<SuggestionItem[]>([]);
  const [open, setOpen] = useState(false);
  const [sourceMode, setSourceMode] = useState<"EDGE_SHARD" | "D1_API">("EDGE_SHARD");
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
              setSourceMode("EDGE_SHARD");
              setSuggestions(matched);
              setOpen(true);
              return;
            }
          }
        }

        // Fallback to D1 API when prefix shard has 0 matches (typo recovery or 1-letter lookup)
        const res = await fetch(`/api/search?q=${encodeURIComponent(clean)}`);
        if (!res.ok || cancelled) return;
        const data = (await res.json()) as SearchApiResponse;
        if (!cancelled) {
          const results = data.results ?? [];
          setSourceMode("D1_API");
          setSuggestions(results);
          setOpen(results.length > 0);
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
    <div ref={wrapRef} className="search-bar" style={{ position: "relative", marginBottom: "16px" }}>
      <form onSubmit={handleSubmit} className="search-row" style={{ marginBottom: "6px" }} autoComplete="off">
        <input
          ref={inputRef}
          type="text"
          name="q"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onFocus={() => suggestions.length > 0 && setOpen(true)}
          placeholder="Ketik kata baku/tidak baku (bintang, apotik, analisa) atau tekan '/'..."
          className="search-input"
          aria-label="Cari kata di KBBI VI"
        />
        <button type="submit" className="btn">
          [CARI]
        </button>
      </form>

      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          flexWrap: "wrap",
          gap: "6px",
          fontFamily: "ui-monospace, monospace",
          fontSize: "12px",
        }}
      >
        <div>
          Coba cepat:{" "}
          {["bintang", "integritas", "apotik", "analisa", "intgritas", "ajar", "a-", "à"].map((w) => (
            <a
              key={w}
              href={`/${encodeURIComponent(w)}`}
              style={{ marginRight: "8px" }}
              onClick={() => setOpen(false)}
            >
              [{w}]
            </a>
          ))}
        </div>
        {/* <span>
          {sourceMode === "EDGE_SHARD"
            ? "[EDGE SHARD · 0 D1 READS]"
            : "[D1 FALLBACK · FTS/TRIGRAM]"}
        </span> */}
      </div>

      {open && suggestions.length > 0 && (
        <div
          style={{
            border: "2px solid #000000",
            background: "#FFFFFF",
            marginTop: "6px",
          }}
          role="listbox"
        >
          <div
            style={{
              padding: "4px 12px",
              borderBottom: "1px solid #000000",
              fontSize: "11px",
              fontFamily: "ui-monospace, monospace",
              fontWeight: 700,
              display: "flex",
              justifyContent: "space-between",
            }}
          >
            <span>REKOMENDASI INSTAN KBBI VI</span>
            {/* <span>
              {sourceMode === "EDGE_SHARD"
                ? "[EDGE SHARD · 0 D1 READS]"
                : "[D1 FALLBACK · FTS/TRIGRAM]"}
            </span> */}
          </div>
          {suggestions.map((item, idx) => (
            <a
              key={`${item.slug}-${idx}`}
              href={`/${encodeURIComponent(item.slug)}`}
              onClick={() => setOpen(false)}
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "baseline",
                gap: "12px",
                padding: "8px 12px",
                borderBottom: idx < suggestions.length - 1 ? "1px solid #000000" : "none",
                textDecoration: "none",
              }}
            >
              <div>
                <strong>{item.kata.toUpperCase()}</strong>{" "}
                <span style={{ fontFamily: "ui-monospace, monospace", fontSize: "13px" }}>
                  ({item.syllables})
                </span>
                {item.note && (
                  <span style={{ fontSize: "12px", marginLeft: "8px", fontWeight: 700 }}>
                    [{item.note}]
                  </span>
                )}
                <div style={{ fontSize: "12px", marginTop: "2px" }}>
                  {(item.preview || "").slice(0, 95)}
                </div>
              </div>
              <span className="tag-box" style={{ whiteSpace: "nowrap" }}>
                [{item.matchType}]
              </span>
            </a>
          ))}
        </div>
      )}
    </div>
  );
}
