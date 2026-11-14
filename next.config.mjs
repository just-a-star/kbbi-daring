import { initOpenNextCloudflareForDev } from "@opennextjs/cloudflare";

initOpenNextCloudflareForDev();

/** @type {import('next').NextConfig} */
const nextConfig = {
  poweredByHeader: false,
  compress: true,
  reactStrictMode: true,
  // `pg` uses pg-cloudflare for TCP sockets on Workers. Marking both as server
  // externals lets OpenNext copy the full workerd build of pg-cloudflare into
  // the worker bundle (otherwise only `dist/empty.js` is traced).
  serverExternalPackages: ["pg", "pg-cloudflare"],
  async headers() {
    return [
      {
        source: "/:kata",
        headers: [
          {
            key: "Cache-Control",
            value: "public, s-maxage=31536000, stale-while-revalidate=86400",
          },
        ],
      },
      {
        source: "/baku/:slug",
        headers: [
          {
            key: "Cache-Control",
            value: "public, s-maxage=31536000, stale-while-revalidate=86400",
          },
        ],
      },
      {
        source: "/rima/:suku",
        headers: [
          {
            key: "Cache-Control",
            value: "public, s-maxage=31536000, stale-while-revalidate=86400",
          },
        ],
      },
      {
        source: "/bidang/:tag",
        headers: [
          {
            key: "Cache-Control",
            value: "public, s-maxage=31536000, stale-while-revalidate=86400",
          },
        ],
      },
      {
        source: "/imbuhan/:slug",
        headers: [
          {
            key: "Cache-Control",
            value: "public, s-maxage=31536000, stale-while-revalidate=86400",
          },
        ],
      },
      {
        source: "/kelas/:slug",
        headers: [
          {
            key: "Cache-Control",
            value: "public, s-maxage=31536000, stale-while-revalidate=86400",
          },
        ],
      },
      {
        source: "/shards/:path*",
        headers: [
          {
            key: "Cache-Control",
            value: "public, max-age=31536000, immutable",
          },
        ],
      },
      // API routes are declared after "/:kata" so they win for their own paths.
      {
        source: "/v1",
        headers: [
          {
            key: "Cache-Control",
            value: "public, max-age=86400, s-maxage=2592000, stale-while-revalidate=604800",
          },
        ],
      },
      {
        // Enumerated on purpose: OpenNext's middleware parses these sources with
        // path-to-regexp v8, which rejects wildcard/custom-pattern syntax.
        source: "/v1/words/:slug",
        headers: [
          {
            key: "Cache-Control",
            value: "public, max-age=86400, s-maxage=2592000, stale-while-revalidate=604800",
          },
        ],
      },
      {
        source: "/v1/search",
        headers: [
          {
            key: "Cache-Control",
            value: "public, max-age=86400, s-maxage=2592000, stale-while-revalidate=604800",
          },
        ],
      },
      {
        source: "/v1/openapi.json",
        headers: [
          {
            key: "Cache-Control",
            value: "public, max-age=86400, s-maxage=2592000, stale-while-revalidate=604800",
          },
        ],
      },
      {
        source: "/v1/health",
        headers: [{ key: "Cache-Control", value: "no-store" }],
      },
      {
        source: "/health",
        headers: [{ key: "Cache-Control", value: "no-store" }],
      },
      {
        source: "/og.png",
        headers: [
          {
            key: "Cache-Control",
            value: "public, max-age=31536000, immutable",
          },
        ],
      },
    ];
  },
};

export default nextConfig;
