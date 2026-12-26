"use client";

import { useStore } from "@/components/store-context";

export function WishlistButton({ productId, productName }: { productId: string; productName: string }) {
  const { wishlist, toggleWishlist } = useStore();
  const active = wishlist.includes(productId);
  return <button className={`wishlist-button${active ? " is-active" : ""}`} aria-label={`${active ? "Remove" : "Save"} ${productName} ${active ? "from" : "to"} wishlist`} aria-pressed={active} onClick={() => toggleWishlist(productId)}>{active ? "♥" : "♡"}</button>;
}
