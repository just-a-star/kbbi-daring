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
        <div style={{ fontFamily: "ui-monospace, monospace", fontSize: "12px", marginBottom: "4px" }}>
          PEMULIHAN SISTEM OTOMATIS &middot; ZERO-BLOAT ERROR BOUNDARY
        </div>
        <h1 style={{ fontSize: "22px", fontWeight: 900, marginBottom: "6px" }}>
          TERJADI KENDALA SAAT MEMUAT DATA HALAMAN
        </h1>
        <p style={{ fontSize: "14px", fontWeight: 400, marginBottom: "12px" }}>
          {error?.message ||
            "Pastikan koneksi database Cloudflare D1 lokal telah diinisialisasi dengan npm run d1:schema dan npm run d1:seed:local."}
        </p>
        <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
          <button type="button" onClick={() => reset()} className="btn">
            [COBA MUAT ULANG]
          </button>
          <a href="/" className="btn btn-outline">
            [KEMBALI KE BERANDA KAMUS]
          </a>
        </div>
      </div>
    </article>
  );
}
