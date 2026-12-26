"use client";

import { createContext, useContext, useEffect, useMemo, useState } from "react";
import type { CartLine, Product, ProductVariant } from "@/lib/types";

type StoreContextValue = {
  cart: CartLine[];
  wishlist: string[];
  cartOpen: boolean;
  setCartOpen: (open: boolean) => void;
  addToCart: (product: Product, variant: ProductVariant, quantity?: number) => void;
  removeFromCart: (variantId: string) => void;
  updateQuantity: (variantId: string, quantity: number) => void;
  clearCart: () => void;
  toggleWishlist: (productId: string) => void;
  cartCount: number;
  subtotalPaise: number;
};

const StoreContext = createContext<StoreContextValue | null>(null);

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [cart, setCart] = useState<CartLine[]>([]);
  const [wishlist, setWishlist] = useState<string[]>([]);
  const [cartOpen, setCartOpen] = useState(false);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    try {
      const savedCart = localStorage.getItem("zerco-cart-v1");
      const savedWishlist = localStorage.getItem("zerco-wishlist-v1");
      if (savedCart) setCart(JSON.parse(savedCart) as CartLine[]);
      if (savedWishlist) setWishlist(JSON.parse(savedWishlist) as string[]);
    } catch {
      localStorage.removeItem("zerco-cart-v1");
      localStorage.removeItem("zerco-wishlist-v1");
    }
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (hydrated) localStorage.setItem("zerco-cart-v1", JSON.stringify(cart));
  }, [cart, hydrated]);
  useEffect(() => {
    if (hydrated) localStorage.setItem("zerco-wishlist-v1", JSON.stringify(wishlist));
  }, [wishlist, hydrated]);

  const value = useMemo<StoreContextValue>(() => {
    const addToCart = (product: Product, variant: ProductVariant, quantity = 1) => {
      if (!variant.is_active || variant.stock_quantity < 1) return;
      setCart((current) => {
        const existing = current.find((line) => line.variant.id === variant.id);
        if (existing) return current.map((line) => line.variant.id === variant.id
          ? { ...line, quantity: Math.min(line.quantity + quantity, variant.stock_quantity) }
          : line);
        return [...current, { product, variant, quantity: Math.min(quantity, variant.stock_quantity) }];
      });
      setCartOpen(true);
    };
    const removeFromCart = (variantId: string) => setCart((current) => current.filter((line) => line.variant.id !== variantId));
    const updateQuantity = (variantId: string, quantity: number) => setCart((current) => current
      .map((line) => line.variant.id === variantId
        ? { ...line, quantity: Math.max(1, Math.min(quantity, line.variant.stock_quantity)) }
        : line));
    const clearCart = () => setCart([]);
    const toggleWishlist = (productId: string) => setWishlist((current) => current.includes(productId)
      ? current.filter((id) => id !== productId) : [...current, productId]);
    const cartCount = cart.reduce((sum, line) => sum + line.quantity, 0);
    const subtotalPaise = cart.reduce((sum, line) => sum + (line.variant.price_override_paise ?? line.product.price_paise) * line.quantity, 0);
    return { cart, wishlist, cartOpen, setCartOpen, addToCart, removeFromCart, updateQuantity, clearCart, toggleWishlist, cartCount, subtotalPaise };
  }, [cart, wishlist, cartOpen]);

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore() {
  const context = useContext(StoreContext);
  if (!context) throw new Error("useStore must be used inside StoreProvider");
  return context;
}
