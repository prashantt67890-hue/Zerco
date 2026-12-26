import type { Product } from "@/lib/types";
import { ProductCard } from "@/components/product-card";

export function ProductGrid({ products, empty = "No pieces found in this collection." }: { products: Product[]; empty?: string }) {
  if (!products.length) return <div className="empty-catalogue"><span>—</span><p>{empty}</p></div>;
  return <div className="product-grid">{products.map((product, index) => <ProductCard product={product} index={index} key={product.id} />)}</div>;
}
