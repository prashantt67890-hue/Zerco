"use client";
import type { Product } from "@/lib/types";
import { useStore } from "@/components/store-context";
import { ProductGrid } from "@/components/product-grid";
import Link from "next/link";
export function WishlistPage({ products }: { products: Product[] }) {
  const { wishlist } = useStore();
  const saved = products.filter((product) => wishlist.includes(product.id));
  return <section className="section-block wishlist-page"><span className="eyebrow">ZERCO / YOUR SAVED PIECES</span><h1>Worth a <em>second look.</em></h1><p className="wishlist-page-note">Saved on this device. Sign in and account synchronisation can be enabled after the store database is connected.</p>{saved.length ? <ProductGrid products={saved} /> : <div className="empty-catalogue"><span>♡</span><p>Your wishlist is empty.</p><Link href="/shop" className="text-arrow">EXPLORE THE COLLECTION ↗</Link></div>}</section>;
}
