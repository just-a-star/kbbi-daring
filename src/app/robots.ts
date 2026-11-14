import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: ["/", "/v1/docs"],
      // Keep crawlers off raw JSON and internal asset shards: they are for
      // applications, and crawling them would waste the public rate limit.
      disallow: ["/api/", "/shards/", "/v1/words/", "/v1/search"],
    },
    sitemap: "https://kamusdaring.web.id/sitemap.xml",
  };
}
