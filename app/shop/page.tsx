import type { Metadata } from "next";
import { CollectionBrowser } from "@/components/collection-browser";
import { getProducts, isLaunchEnabled } from "@/lib/products";

export const metadata: Metadata = { title: "Shop the collection", description: "Explore contemporary essentials and streetwear from ZERCO.", alternates: { canonical: "/shop" } };

type SearchParams = Promise<{ q?: string; category?: string; sort?: string; featured?: string }>;
export default async function ShopPage({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  const allProducts = await getProducts();
  const products = params.featured === "true" ? allProducts.filter((product) => product.is_featured) : allProducts;
  const categories: Record<string, string> = { "t-shirts": "T-shirts", "oversized-t-shirts": "Oversized T-shirts", shirts: "Shirts", hoodies: "Hoodies", sweatshirts: "Sweatshirts", jackets: "Jackets", jeans: "Jeans", "cargo-pants": "Cargo pants", trousers: "Trousers", joggers: "Joggers" };
  const category = params.category ? categories[params.category] ?? "All pieces" : "All pieces";
  return <section className="shop-page section-block">
    <div className="shop-intro"><span className="eyebrow">ZERCO / THE COLLECTION</span><h1>Clothing with<br /><em>conviction.</em></h1><p>Everyday forms. Individual expression. Discover the current ZERCO selection.</p></div>
    {!isLaunchEnabled() && <div className="demo-note">PRE-LAUNCH CATALOGUE — confirm all product details, pricing, imagery and inventory before publishing this store.</div>}
    <CollectionBrowser products={products} initialCategory={category} initialQuery={params.q ?? ""} initialSort={params.sort === "new" ? "new" : params.sort === "best" ? "best" : "featured"} />
  </section>;
}
