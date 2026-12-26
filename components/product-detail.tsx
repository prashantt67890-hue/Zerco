"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import type { Product, ProductVariant } from "@/lib/types";
import { formatINR } from "@/lib/currency";
import { useStore } from "@/components/store-context";
import { WishlistButton } from "@/components/wishlist-button";

export function ProductDetail({ product, showPreviewNote = false }: { product: Product; showPreviewNote?: boolean }) {
  const router = useRouter();
  const [zoomOpen, setZoomOpen] = useState(false);
  const [imageIndex, setImageIndex] = useState(0);
  const [selectedSize, setSelectedSize] = useState("");
  const [selectedColor, setSelectedColor] = useState("");
  const [quantity, setQuantity] = useState(1);
  const [notice, setNotice] = useState("");
  const { addToCart, setCartOpen } = useStore();
  const colors = [...new Set(product.variants.map((variant) => variant.color))];
  const sizes = [...new Set(product.variants.map((variant) => variant.size))];
  const selectedVariant: ProductVariant | undefined = useMemo(() => product.variants.find((variant) =>
    (!selectedSize || variant.size === selectedSize) && (!selectedColor || variant.color === selectedColor)), [product.variants, selectedSize, selectedColor]);
  const available = Boolean(selectedVariant && selectedVariant.is_active && selectedVariant.stock_quantity > 0);
  const effectivePrice = selectedVariant?.price_override_paise ?? product.price_paise;

  function validateVariant() {
    if (!selectedSize || !selectedColor) { setNotice("Select a size and colour before continuing."); return false; }
    if (!selectedVariant || !available) { setNotice("This variant is currently unavailable."); return false; }
    return true;
  }

  function add() {
    if (!validateVariant() || !selectedVariant) return;
    addToCart(product, selectedVariant, quantity);
    setNotice("Added to your bag.");
  }

  function buyNow() {
    if (!validateVariant() || !selectedVariant) return;
    addToCart(product, selectedVariant, quantity);
    setCartOpen(false);
    router.push("/checkout");
  }

  return <div className="product-detail-layout">
    <section className="product-gallery" aria-label={`${product.name} images`}>
      <button type="button" className="gallery-main" onClick={() => setZoomOpen(true)} aria-label="Zoom product image"><img src={product.images[imageIndex] ?? "/image-placeholder.svg"} alt={`${product.name} view ${imageIndex + 1}`} /><span>EXPAND ↗</span></button>
      <div className="gallery-thumbs">{product.images.map((image, index) => <button className={imageIndex === index ? "thumb active" : "thumb"} key={image} onClick={() => setImageIndex(index)} aria-label={`Show image ${index + 1}`}><img src={image} alt="" /></button>)}</div>
    </section>
    <section className="product-information">
      <div className="product-info-top"><div><span className="micro-label">{product.category.toUpperCase()} / ZERCO OBJECTS</span><h1>{product.name}</h1></div><WishlistButton productId={product.id} productName={product.name} /></div>
      <div className="detail-price">{formatINR(effectivePrice)}{product.compare_at_paise && product.compare_at_paise > product.price_paise && <del>{formatINR(product.compare_at_paise)}</del>}</div>
      <p className="detail-description">{product.description}</p>
      <div className="option-section"><div className="option-heading"><span>COLOUR</span><strong>{selectedColor || "SELECT COLOUR"}</strong></div><div className="colour-options">{colors.map((color) => <button key={color} className={selectedColor === color ? "colour-option selected" : "colour-option"} onClick={() => { setSelectedColor(color); setSelectedSize(""); setNotice(""); }}><i className={`swatch swatch-${color.toLowerCase().replace(/[^a-z]/g, "")}`} />{color}</button>)}</div></div>
      <div className="option-section"><div className="option-heading"><span>SIZE</span><button className="text-link" onClick={() => document.getElementById("size-guide")?.scrollIntoView({ behavior: "smooth" })}>SIZE GUIDE ↗</button></div><div className="size-options">{sizes.map((size) => { const v = product.variants.find((variant) => variant.size === size && (!selectedColor || variant.color === selectedColor)); return <button key={size} disabled={!v || v.stock_quantity < 1} className={selectedSize === size ? "size-option selected" : "size-option"} onClick={() => { setSelectedSize(size); setNotice(""); }}>{size}</button>; })}</div></div>
      <div className="buy-row"><div className="quantity-stepper"><button type="button" onClick={() => setQuantity((q) => Math.max(1, q - 1))} aria-label="Decrease quantity">−</button><span>{quantity}</span><button type="button" onClick={() => setQuantity((q) => Math.min(10, q + 1))} aria-label="Increase quantity">+</button></div><button type="button" className="button button-dark add-button" onClick={add} disabled={Boolean(selectedVariant && !available)}>ADD TO BAG <span>↗</span></button></div>
      <button type="button" className="button button-outline buy-now-button" onClick={buyNow} disabled={Boolean(selectedVariant && !available)}>BUY IT NOW ↗</button>
      {notice && <p className="inline-notice" role="status">{notice}</p>}
      <div className="delivery-note"><span>01</span><div><strong>COMPLIMENTARY SHIPPING</strong><p>On orders above ₹1,999. Delivery options are confirmed at checkout.</p></div></div>
      <div className="detail-accordions">
        <details open><summary>THE PIECE</summary><p>{product.description}</p></details>
        <details><summary>FIT & FABRIC</summary><p>{product.fit || "Fit information will be published with the final product."}<br />{product.fabric || "Fabric details will be published after supplier confirmation."}</p></details>
        <details><summary>CARE INSTRUCTIONS</summary><p>{product.care || "Care instructions will be printed on the final garment label."}</p></details>
        <details id="size-guide"><summary>SIZE GUIDE</summary>{product.size_chart?.length ? <div className="size-chart-table"><table><thead><tr><th>SIZE</th>{[...new Set(product.size_chart.flatMap((row) => Object.keys(row.measurements)))].map((key) => <th key={key}>{key.replaceAll("_", " ").toUpperCase()}</th>)}</tr></thead><tbody>{product.size_chart.map((row) => <tr key={row.size}><th>{row.size}</th>{[...new Set(product.size_chart!.flatMap((item) => Object.keys(item.measurements)))].map((key) => <td key={key}>{row.measurements[key] ?? "—"}</td>)}</tr>)}</tbody></table></div> : <p>Use the garment-specific size chart supplied with the final product. Verified measurements have not been added for this piece yet.</p>}</details>
      </div>
      {showPreviewNote && <p className="demo-caveat">Sample catalogue item — confirm final product photography, specifications, pricing and live stock before publishing.</p>}
    </section>
    {zoomOpen && <div className="image-zoom-overlay" role="presentation" onClick={() => setZoomOpen(false)}><button type="button" aria-label="Close enlarged image" onClick={() => setZoomOpen(false)}>×</button><img src={product.images[imageIndex] ?? "/image-placeholder.svg"} alt={`${product.name} enlarged view`} onClick={(event) => event.stopPropagation()} /></div>}
  </div>;
}
