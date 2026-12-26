import type { MetadataRoute } from "next";
import { getProducts, isLaunchEnabled } from "@/lib/products";
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = process.env.NEXT_PUBLIC_SITE_URL || "https://zerco.example";
  if (!isLaunchEnabled()) return [];
  const products = await getProducts();
  return [{ url: base, changeFrequency: "weekly", priority: 1 }, { url: `${base}/shop`, changeFrequency: "daily", priority: 0.9 }, ...products.map((product) => ({ url: `${base}/product/${product.slug}`, changeFrequency: "weekly" as const, priority: 0.7 }))];
}
