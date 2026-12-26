import type { MetadataRoute } from "next";
import { isLaunchEnabled } from "@/lib/products";
export default function robots(): MetadataRoute.Robots {
  const base = process.env.NEXT_PUBLIC_SITE_URL || "https://zerco.example";
  const ready = isLaunchEnabled();
  return { rules: ready ? [{ userAgent: "*", allow: "/", disallow: ["/admin", "/account", "/checkout", "/api/"] }] : [{ userAgent: "*", disallow: "/" }], sitemap: `${base}/sitemap.xml` };
}
