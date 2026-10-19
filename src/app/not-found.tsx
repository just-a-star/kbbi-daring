"use client";

import React, { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import SearchBox from "@/components/SearchBox";
import { AFFIX_HUBS, CANONICAL_DOMAINS } from "@/lib/abbreviations";

interface ShardSuggestion {
  s: string;
  k: string;
  y?: string;
  l?: string;
  b?: string;
  p?: string;
  m?: string;
}

export default function NotFoundPage() {
  const pathname = usePathname() || "";
  const rawSegment = decodeURIComponent(
    pathname
      .split("/")
      .filter(Boolean)
      .pop() || ""
  )
    .replace(/·/g, "")
    .trim();

  const [suggestions, setSuggestions] = useState<ShardSuggestion[]>([]);

  // Extract word tokens if the missing slug is a multi-word phrase like `/bintang-kejora`
  const wordTokens = rawSegment
    .split(/[-_\s]+/)
    .map((t) => t.trim().toLowerCase())
    .filter((t) => t.length >= 2);

  useEffect(() => {
    const clean = rawSegment.toLowerCase().replace(/[^a-z0-9]/g, "");
    if (clean.length < 2) return;
    const prefix2 = clean.slice(0, 2);

    fetch(`/shards/${encodeURIComponent(prefix2)}.json`)
      .then((res) => (res.ok ? (res.json() as Promise<ShardSuggestion[]>) : []))
      .then((data) => {
        if (Array.isArray(data)) {
          setSuggestions(data.slice(0, 12));
        }
      })
      .catch(() => {
        // Ignore shard error
      });
  }, [rawSegment]);

  return (
    <article>
      <SearchBox defaultValue={rawSegment} />

      <div className="baku-banner" role="alert" style={{ borderWidth: "3px" }}>
        <div
          style={{
            fontFamily: "ui-monospace, monospace",
            fontSize: "12px",
            marginBottom: "4px",
          }}
        >
          STATUS HTTP 404 &middot; ENTRI ATAU HALAMAN TIDAK DITEMUKAN
        </div>
        <h1 style={{ fontSize: "24px", fontWeight: 900, textTransform: "uppercase" }}>
          {rawSegment
            ? `ENTRI "${rawSegment.toUpperCase()}" BELUM TERDAFTAR`
            : "HALAMAN TIDAK DITEMUKAN"}
        </h1>
        <p style={{ fontSize: "14px", fontWeight: 400, marginTop: "6px" }}>
          Kata atau alamat URL yang Anda tuju tidak ditemukan secara persis di tabel utama. Gunakan
          rekomendasi ejaan terdekat, telusuri komponen kata dasarnya, atau pilih salah satu indeks
          di bawah ini.
        </p>
      </div>

      {wordTokens.length > 1 && (
        <section className="section-block" style={{ marginBottom: "16px" }}>
          <h2 className="section-title">
            TELUSURI KOMPONEN KATA DARI FRASA &ldquo;{rawSegment.toUpperCase()}&rdquo;
          </h2>
          <div className="pill-grid">
            {wordTokens.map((tok) => (
              <a key={tok} href={`/${encodeURIComponent(tok)}`} className="btn btn-outline">
                [CARI LEMA: {tok.toUpperCase()} &rarr;]
              </a>
            ))}
          </div>
        </section>
      )}

      {suggestions.length > 0 && (
        <section className="section-block" style={{ marginBottom: "16px" }}>
          <h2 className="section-title">
            MUNGKIN MAKSUD ANDA (KATA BERAWALAN &ldquo;{rawSegment.slice(0, 2).toUpperCase()}&rdquo;):
          </h2>
          <div className="pill-grid">
            {suggestions.map((item, idx) => (
              <a
                key={`${item.s}-${idx}`}
                href={`/${encodeURIComponent(item.s)}`}
                className="word-pill"
              >
                <strong>{(item.b || item.k).toUpperCase()}</strong> ({item.y || item.l || item.k})
                {item.b ? ` → ${item.k.toUpperCase()}` : ""}
              </a>
            ))}
          </div>
        </section>
      )}

      <section className="section-block" style={{ marginBottom: "16px" }}>
        <h2 className="section-title">LEMA POPULER &amp; SERING DICARI DI KBBI VI</h2>
        <div className="pill-grid">
          {[
            "bintang",
            "integritas",
            "apotek",
            "analisis",
            "praktik",
            "risiko",
            "jadwal",
            "hierarki",
            "ijazah",
            "kuitansi",
            "nasihat",
            "objek",
            "subjek",
            "sistem",
            "teknik",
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
          ].map((w) => (
            <a key={w} href={`/${encodeURIComponent(w)}`} className="word-pill">
              [{w}]
            </a>
          ))}
        </div>
      </section>

      <section className="section-block" style={{ marginBottom: "16px" }}>
        <h2 className="section-title">INDEKS IMBUHAN &amp; MORFOLOGI</h2>
        <div className="pill-grid">
          {AFFIX_HUBS.map((h) => (
            <a key={h.slug} href={`/imbuhan/${h.slug}`} className="word-pill">
              [{h.label}]
            </a>
          ))}
        </div>
      </section>

      <section className="section-block">
        <h2 className="section-title">INDEKS BIDANG KEILMUAN KBBI VI</h2>
        <div className="pill-grid">
          {CANONICAL_DOMAINS.slice(0, 18).map((dom) => (
            <a
              key={dom.code}
              href={`/bidang/${encodeURIComponent(dom.code)}`}
              className="word-pill"
            >
              [{dom.label}]
            </a>
          ))}
          <a href="/bidang" className="word-pill" style={{ fontWeight: 700 }}>
            [SEMUA BIDANG &rarr;]
          </a>
        </div>
      </section>
    </article>
  );
}
