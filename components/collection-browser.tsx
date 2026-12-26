"use client";

import { useEffect, useMemo, useState } from "react";
import type { Product } from "@/lib/types";
import { ProductGrid } from "@/components/product-grid";

const categories = ["All pieces", "T-shirts", "Oversized T-shirts", "Shirts", "Hoodies", "Sweatshirts", "Jackets", "Jeans", "Cargo pants", "Trousers", "Joggers"];

export function CollectionBrowser({ products, initialCategory = "All pieces", initialQuery = "", initialSort = "featured" }: { products: Product[]; initialCategory?: string; initialQuery?: string; initialSort?: string }) {
  const [category, setCategory] = useState(initialCategory);
  const [query, setQuery] = useState(initialQuery);
  const [sort, setSort] = useState(initialSort);
  const [onlyAvailable, setOnlyAvailable] = useState(false);
  const [size, setSize] = useState("All sizes");
  const [color, setColor] = useState("All colours");
  const [minPrice, setMinPrice] = useState("");
  const [maxPrice, setMaxPrice] = useState("");
  const [page, setPage] = useState(1);
  const pageSize = 24;
  const filtered = useMemo(() => {
    const list = products.filter((product) => {
      const matchesCategory = category === "All pieces" || product.category.toLowerCase() === category.toLowerCase();
      const text = `${product.name} ${product.category} ${product.description} ${product.fabric} ${product.variants.map((v) => `${v.color} ${v.size} ${v.sku}`).join(" ")}`.toLowerCase();
      const matchesQuery = !query.trim() || text.includes(query.trim().toLowerCase());
      const matchesStock = !onlyAvailable || product.variants.some((v) => v.stock_quantity > 0);
      const matchesSize = size === "All sizes" || product.variants.some((v) => v.size === size && v.stock_quantity > 0);
      const matchesColor = color === "All colours" || product.variants.some((v) => v.color === color && v.stock_quantity > 0);
      const priceRupees = product.price_paise / 100;
      const matchesMin = !minPrice || priceRupees >= Number(minPrice);
      const matchesMax = !maxPrice || priceRupees <= Number(maxPrice);
      return matchesCategory && matchesQuery && matchesStock && matchesSize && matchesColor && matchesMin && matchesMax;
    });
    return list.sort((a, b) => sort === "price-low" ? a.price_paise - b.price_paise : sort === "price-high" ? b.price_paise - a.price_paise : sort === "new" ? Number(b.is_new) - Number(a.is_new) : sort === "best" ? Number(b.is_best_seller) - Number(a.is_best_seller) : Number(b.is_featured) - Number(a.is_featured));
  }, [products, category, query, sort, onlyAvailable, size, color, minPrice, maxPrice]);
  useEffect(() => { setPage(1); }, [category, query, sort, onlyAvailable, size, color, minPrice, maxPrice]);
  const pageCount = Math.max(1, Math.ceil(filtered.length / pageSize));
  const visibleProducts = filtered.slice((page - 1) * pageSize, page * pageSize);

  return <>
    <div className="collection-toolbar">
      <div className="collection-filters" role="group" aria-label="Filter by category">{categories.map((item) => <button key={item} className={category === item ? "filter-chip selected" : "filter-chip"} onClick={() => setCategory(item)}>{item}</button>)}</div>
      </div>
    <div className="catalog-controls-row">
      <label className="catalog-search"><span className="sr-only">Search catalogue</span><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search pieces, SKU, colour, fabric…" aria-label="Search the catalogue" /></label>
      <label className="catalog-select"><span>SIZE</span><select value={size} onChange={(event) => setSize(event.target.value)}><option>All sizes</option>{[...new Set(products.flatMap((product) => product.variants.map((variant) => variant.size)))].sort().map((item) => <option key={item}>{item}</option>)}</select></label>
      <label className="catalog-select"><span>COLOUR</span><select value={color} onChange={(event) => setColor(event.target.value)}><option>All colours</option>{[...new Set(products.flatMap((product) => product.variants.map((variant) => variant.color)))].sort().map((item) => <option key={item}>{item}</option>)}</select></label>
      <label className="catalog-select"><span>MIN ₹</span><input type="number" min="0" inputMode="numeric" value={minPrice} onChange={(event) => setMinPrice(event.target.value)} placeholder="0" /></label>
      <label className="catalog-select"><span>MAX ₹</span><input type="number" min="0" inputMode="numeric" value={maxPrice} onChange={(event) => setMaxPrice(event.target.value)} placeholder="Any" /></label>
      <label className="stock-filter"><input type="checkbox" checked={onlyAvailable} onChange={(event) => setOnlyAvailable(event.target.checked)} /> Available</label>
      <label className="sort-control"><span>SORT</span><select value={sort} onChange={(event) => setSort(event.target.value)}><option value="featured">Featured</option><option value="best">Best sellers</option><option value="new">Newest</option><option value="price-low">Price: low to high</option><option value="price-high">Price: high to low</option></select></label>
      <span className="catalog-count">{filtered.length} PIECES</span>
    </div>
    <ProductGrid products={visibleProducts} empty="Nothing matches this selection. Try another search or category." />
    {filtered.length > pageSize && <nav className="catalog-pagination" aria-label="Product pages"><button type="button" onClick={() => setPage((current) => Math.max(1, current - 1))} disabled={page === 1}>← PREVIOUS</button><span>PAGE {page} / {pageCount}</span><button type="button" onClick={() => setPage((current) => Math.min(pageCount, current + 1))} disabled={page === pageCount}>NEXT →</button></nav>}
  </>;
}
