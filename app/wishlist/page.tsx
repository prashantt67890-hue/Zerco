import type { Metadata } from "next";
import { getProducts } from "@/lib/products";
import { WishlistPage } from "@/components/wishlist-page";
export const metadata: Metadata = { title: "Wishlist", robots: { index: false, follow: false } };
export default async function WishlistRoute() { return <WishlistPage products={await getProducts()} />; }
