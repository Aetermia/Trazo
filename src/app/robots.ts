import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  const base = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

  return {
    // Drafts and (app) pages carry noindex per page; crawl public pages only.
    rules: { userAgent: "*", allow: "/", disallow: ["/recorrer/", "/crear/", "/cuenta/"] },
    sitemap: `${base}/sitemap.xml`,
  };
}
