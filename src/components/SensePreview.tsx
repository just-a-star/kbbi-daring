import React from "react";
import { parseCleanSenseList } from "@/lib/db";

interface SensePreviewProps {
  kata: string;
  maknaExpanded: string;
  maxSenses?: number;
}

/**
 * Merender daftar makna pada kartu indeks (/bidang, /rima, /imbuhan, /kelas, /baku)
 * secara rapi, tanpa tanda kurung kosong `[]`, tanpa ekor `| [Nomina...]`, dan
 * menampilkan label Kelas Kata dalam kotak merah (`.tag-kelas`) agar mudah dibaca.
 */
export default function SensePreview({
  kata,
  maknaExpanded,
  maxSenses = 4,
}: SensePreviewProps) {
  const parsed = parseCleanSenseList(kata, maknaExpanded).slice(0, maxSenses);

  if (parsed.length === 0) {
    return null;
  }

  return (
    <div style={{ marginTop: "6px", display: "grid", gap: "4px" }}>
      {parsed.map((s, idx) => (
        <div key={idx} style={{ fontSize: "14px", lineHeight: "1.5" }}>
          {parsed.length > 1 && (
            <strong style={{ fontFamily: "ui-monospace, monospace", marginRight: "6px" }}>
              {idx + 1}.
            </strong>
          )}
          {s.posLabel && (
            <span
              className="tag-kelas"
              style={{
                fontSize: "11px",
                padding: "1px 6px",
                marginRight: "6px",
              }}
            >
              [{s.posLabel}]
            </span>
          )}
          {s.bidangLabel && (
            <span
              className="tag-box"
              style={{
                fontSize: "11px",
                padding: "1px 6px",
                marginRight: "6px",
              }}
            >
              [{s.bidangLabel}]
            </span>
          )}
          <span>{s.text}</span>
        </div>
      ))}
    </div>
  );
}
