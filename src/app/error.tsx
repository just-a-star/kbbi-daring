"use client";

import React from "react";
import SearchBox from "@/components/SearchBox";

export default function GlobalErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <article>
      <SearchBox />
      <div className="baku-banner" role="alert">
        <h1 style={{ fontSize: "22px", fontWeight: 900, marginBottom: "6px" }}>
          TERJADI KENDALA SAAT MEMUAT DATA HALAMAN
        </h1>
        <p style={{ fontSize: "14px", fontWeight: 400, marginBottom: "12px" }}>
          Maaf, halaman ini gagal dimuat. Silakan coba muat ulang. Jika masalah berlanjut,
          laporkan ke{" "}
          <a href="mailto:bint.rahmatullah@gmail.com">bint.rahmatullah@gmail.com</a>.
        </p>
        <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
          <button type="button" onClick={() => reset()} className="btn">
            COBA MUAT ULANG
          </button>
          <a href="/" className="btn btn-outline">
            KEMBALI KE BERANDA KAMUS
          </a>
        </div>
      </div>
    </article>
  );
}
