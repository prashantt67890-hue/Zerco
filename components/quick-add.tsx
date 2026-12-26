"use client";

import { useMemo, useState } from "react";
import type { Product } from "@/lib/types";
import { useStore } from "@/components/store-context";

export function QuickAdd({ product }: { product: Product }) {
  const { addToCart } = useStore();
  const availableVariants = product.variants.filter((variant) => variant.is_active && variant.stock_quantity > 0);
  const [open, setOpen] = useState(false);
  const [notice, setNotice] = useState("");
  const [size, setSize] = useState(availableVariants[0]?.size ?? "");
  const [color, setColor] = useState(availableVariants[0]?.color ?? "");
  const sizes = [...new Set(availableVariants.map((variant) => variant.size))];
  const colors = [...new Set(availableVariants.map((variant) => variant.color))];
  const variant = useMemo(() => availableVariants.find((item) => item.size === size && item.color === color), [availableVariants, size, color]);

  if (!availableVariants.length) return <span className="quick-add-soldout">SOLD OUT</span>;
  return <div className={`quick-add${open ? " is-open" : ""}`}>
    <button className="quick-add-trigger" type="button" onClick={() => { setNotice(""); setOpen((value) => !value); }} aria-expanded={open}>
      {open ? "CLOSE QUICK ADD ×" : "QUICK ADD +"}
    </button>
    <span className="sr-only" role="status">{notice}</span>
    {open && <div className="quick-add-panel">
      <label>SIZE<select value={size} onChange={(event) => setSize(event.target.value)}>{sizes.map((item) => <option value={item} key={item}>{item}</option>)}</select></label>
      {colors.length > 1 && <label>COLOUR<select value={color} onChange={(event) => setColor(event.target.value)}>{colors.map((item) => <option value={item} key={item}>{item}</option>)}</select></label>}
      <button type="button" className="quick-add-submit" disabled={!variant} onClick={() => { if (variant) { addToCart(product, variant); setNotice("Added to your bag."); setOpen(false); } }}>
        ADD TO BAG ↗
      </button>
    </div>}
  </div>;
}
