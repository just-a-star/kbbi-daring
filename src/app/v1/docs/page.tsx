import type { Metadata } from "next";
import Link from "next/link";
import Breadcrumbs from "@/components/Breadcrumbs";
import ApiPlayground from "@/components/ApiPlayground";
import { API_BASE } from "@/lib/api";
import { pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata({
  title: "API kamus KBBI VI",
  description:
    "API JSON gratis untuk Kamus Besar Bahasa Indonesia Edisi VI. 60 permintaan per menit per IP.",
  path: "/v1/docs",
});

const ENDPOINTS = [
  ["GET /v1", "Indeks."],
  ["GET /v1/words/{slug}", "Satu entri."],
  ["GET /v1/search?q=", "Pencarian."],
  ["GET /health", "Status."],
  ["GET /v1/openapi.json", "OpenAPI 3.1."],
];

const ERRORS = [
  ["400", "invalid_request", "Parameter kosong atau tidak valid."],
  ["400", "query_too_long", "Kueri lebih dari 64 karakter."],
  ["400", "invalid_cursor", "Kursor rusak atau bukan milik kueri ini."],
  ["404", "not_found", "Kata tidak ada di kamus."],
  ["405", "method_not_allowed", "Hanya GET dan OPTIONS."],
  ["429", "rate_limited", "Lewat 60 permintaan per menit."],
];

function Code({ children }: { children: React.ReactNode }) {
  return (
    <pre className="api-code">
      <code>{children}</code>
    </pre>
  );
}

export default function ApiDocsPage() {
  return (
    <article>
      <Breadcrumbs items={[{ name: "Beranda", href: "/" }, { name: "API" }]} />

      <header className="page-head">
        <h1>API kamus KBBI VI</h1>
        <p className="page-sub">
          <code className="api-inline">{API_BASE}</code> · 60 permintaan/menit per IP
        </p>
      </header>

      <p className="api-free">Gratis selamanya.</p>

      <ApiPlayground />

      <section className="section-block" aria-labelledby="endpoints-title">
        <h2 className="section-title" id="endpoints-title">
          Endpoint
        </h2>
        <div className="api-endpoints">
          {ENDPOINTS.map(([route, description]) => (
            <div key={route} className="api-endpoint">
              <code className="api-path">{route}</code>
              <span className="api-endpoint-desc">{description}</span>
            </div>
          ))}
        </div>
      </section>

      <section className="section-block" aria-labelledby="start-title">
        <h2 className="section-title" id="start-title">
          Mulai cepat
        </h2>
        <Code>{`curl "${API_BASE}/words/apotek"`}</Code>
        <Code>{`curl "${API_BASE}/search?q=intgritas&limit=10"`}</Code>
        <Code>{`const res = await fetch("${API_BASE}/words/integritas");
const { data } = await res.json();
console.log(data.senses[0].definition);`}</Code>
      </section>

      <section className="section-block" aria-labelledby="limits-title">
        <h2 className="section-title" id="limits-title">
          Batas
        </h2>
        <ul className="api-list">
          <li>60 permintaan/menit per IP.</li>
          <li>
            Lewat batas: <code>429</code> + <code>Retry-After</code>.
          </li>
          <li>
            <code>limit</code> 1–50, <code>q</code> 64 karakter, kursor 100 hasil.
          </li>
          <li>Tidak ada unduhan massal.</li>
        </ul>
      </section>

      <section className="section-block" aria-labelledby="cache-title">
        <h2 className="section-title" id="cache-title">
          Cache
        </h2>
        <ul className="api-list">
          <li>
            <code>max-age=86400</code>, <code>ETag</code>.
          </li>
          <li>
            <code>If-None-Match</code> → <code>304</code>.
          </li>
          <li>
            <code>/health</code>: <code>no-store</code>.
          </li>
        </ul>
        <Code>{`curl -i -H 'If-None-Match: "<etag>"' "${API_BASE}/words/apotek"`}</Code>
      </section>

      <section className="section-block" aria-labelledby="errors-title">
        <h2 className="section-title" id="errors-title">
          Error
        </h2>
        <div className="table-scroll">
          <table className="stack-table">
            <thead>
              <tr>
                <th>Status</th>
                <th>Kode</th>
                <th>Artinya</th>
              </tr>
            </thead>
            <tbody>
              {ERRORS.map(([status, code, meaning]) => (
                <tr key={code}>
                  <td data-label="Status">
                    <code>{status}</code>
                  </td>
                  <td data-label="Kode">
                    <code>{code}</code>
                  </td>
                  <td data-label="Artinya">{meaning}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="section-block" aria-labelledby="rules-title">
        <h2 className="section-title" id="rules-title">
          Aturan
        </h2>
        <ul className="api-list">
          <li>Bebas dipakai.</li>
          <li>
            User-Agent jelas, opsional.
          </li>
          <li>Data KBBI VI © Badan Pengembangan dan Pembinaan Bahasa.</li>
        </ul>
      </section>

      <p className="api-note">
        <Link href="/v1/openapi.json">/v1/openapi.json</Link> · <Link href="/v1">/v1</Link> ·{" "}
        <Link href="/health">/health</Link>
      </p>
    </article>
  );
}
