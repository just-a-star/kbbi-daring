import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/api/", "/shards/"],
    },
    sitemap: "https://kamusdaring.web.id/sitemap.xml",
  };
}
