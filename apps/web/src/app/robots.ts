import type { MetadataRoute } from "next";

export const dynamic = "force-static";

export default function robots(): MetadataRoute.Robots {
  const site = process.env.NEXT_PUBLIC_SITE_URL;
  // Without a configured public domain nothing is indexed. With one, only the public pages are.
  return site
    ? { rules: [{ userAgent: "*", allow: ["/", "/methodology", "/knowledge-map"], disallow: ["/app/", "/api/"] }] }
    : { rules: [{ userAgent: "*", disallow: "/" }] };
}
