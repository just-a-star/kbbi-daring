export default function Loading() {
  return (
    <div className="page-skeleton" aria-busy="true" aria-live="polite">
      <span className="skeleton skeleton-title" />
      <span className="skeleton skeleton-line" />
      <span className="skeleton skeleton-line short" />
      <span className="skeleton skeleton-card" />
      <span className="skeleton skeleton-line" />
      <span className="skeleton skeleton-line short" />
      <span className="sr-only">Memuat halaman…</span>
    </div>
  );
}
