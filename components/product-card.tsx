import Link from "next/link";
import type { Product } from "@/lib/types";
import { formatINR } from "@/lib/currency";
import { WishlistButton } from "@/components/wishlist-button";
import { QuickAdd } from "@/components/quick-add";

export function ProductCard({ product, index = 0 }: { product: Product; index?: number }) {
  const label = product.is_new ? "NEW ARRIVAL" : product.is_best_seller ? "BESTSELLER" : "";
  return <article className="product-card" style={{ animationDelay: `${index * 35}ms` }}>
    <div className="product-card-image">
      <Link href={`/product/${product.slug}`} aria-label={`View ${product.name}`}><img src={product.images[0] ?? "/image-placeholder.svg"} alt={`${product.name} — product view`} loading={index < 4 ? "eager" : "lazy"} /></Link>
      {label && <span className="product-badge">{label}</span>}
      <WishlistButton productId={product.id} productName={product.name} />
      <QuickAdd product={product} />
    </div>
    <div className="product-card-info"><div><span className="product-category">{product.category}</span><Link href={`/product/${product.slug}`} className="product-title">{product.name}</Link></div><strong>{formatINR(product.price_paise)}</strong></div>
    <div className="product-card-meta"><span>{product.variants.some((v) => v.stock_quantity > 0) ? "AVAILABLE NOW" : "SOLD OUT"}</span><span>{[...new Set(product.variants.map((v) => v.color))].join(" · ")}</span></div>
  </article>;
}
