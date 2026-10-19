import React from "react";

interface PaginationProps {
  currentPage: number;
  totalPages: number;
  totalItems: number;
  pageSize: number;
  basePath: string;
  extraParams?: Record<string, string | undefined>;
}

function buildPageUrl(
  basePath: string,
  page: number,
  extraParams?: Record<string, string | undefined>
): string {
  const params = new URLSearchParams();
  if (extraParams) {
    for (const [k, v] of Object.entries(extraParams)) {
      if (v && v.trim()) params.set(k, v.trim());
    }
  }
  if (page > 1) {
    params.set("page", String(page));
  }
  const qs = params.toString();
  return qs ? `${basePath}?${qs}` : basePath;
}

export default function Pagination({
  currentPage,
  totalPages,
  totalItems,
  pageSize,
  basePath,
  extraParams,
}: PaginationProps) {
  if (totalItems === 0) return null;

  const startItem = (currentPage - 1) * pageSize + 1;
  const endItem = Math.min(totalItems, currentPage * pageSize);

  const pages: number[] = [];
  const startPage = Math.max(1, currentPage - 2);
  const endPage = Math.min(totalPages, currentPage + 2);
  for (let p = startPage; p <= endPage; p++) {
    pages.push(p);
  }

  return (
    <nav className="pagination-bar" aria-label="Navigasi Halaman">
      <div>
        Halaman <strong>{currentPage}</strong> dari <strong>{Math.max(1, totalPages)}</strong> &middot;
        Menampilkan <strong>{startItem}&ndash;{endItem}</strong> dari <strong>{totalItems}</strong> entri
      </div>

      {totalPages > 1 && (
        <div style={{ display: "flex", gap: "4px", flexWrap: "wrap", alignItems: "center" }}>
          <a
            href={buildPageUrl(basePath, 1, extraParams)}
            className={`page-btn ${currentPage <= 1 ? "page-btn-disabled" : ""}`}
            aria-disabled={currentPage <= 1}
          >
            [&laquo; Awal]
          </a>
          <a
            href={buildPageUrl(basePath, Math.max(1, currentPage - 1), extraParams)}
            className={`page-btn ${currentPage <= 1 ? "page-btn-disabled" : ""}`}
            aria-disabled={currentPage <= 1}
          >
            [&lsaquo; Sebelumnya]
          </a>

          {startPage > 1 && (
            <>
              <a href={buildPageUrl(basePath, 1, extraParams)} className="page-btn">
                1
              </a>
              {startPage > 2 && <span style={{ padding: "0 4px" }}>&hellip;</span>}
            </>
          )}

          {pages.map((p) => (
            <a
              key={p}
              href={buildPageUrl(basePath, p, extraParams)}
              className={`page-btn ${p === currentPage ? "page-btn-active" : ""}`}
              aria-current={p === currentPage ? "page" : undefined}
            >
              {p}
            </a>
          ))}

          {endPage < totalPages && (
            <>
              {endPage < totalPages - 1 && <span style={{ padding: "0 4px" }}>&hellip;</span>}
              <a href={buildPageUrl(basePath, totalPages, extraParams)} className="page-btn">
                {totalPages}
              </a>
            </>
          )}

          <a
            href={buildPageUrl(basePath, Math.min(totalPages, currentPage + 1), extraParams)}
            className={`page-btn ${currentPage >= totalPages ? "page-btn-disabled" : ""}`}
            aria-disabled={currentPage >= totalPages}
          >
            [Berikutnya &rsaquo;]
          </a>
          <a
            href={buildPageUrl(basePath, totalPages, extraParams)}
            className={`page-btn ${currentPage >= totalPages ? "page-btn-disabled" : ""}`}
            aria-disabled={currentPage >= totalPages}
          >
            [Akhir &raquo;]
          </a>
        </div>
      )}
    </nav>
  );
}
