"use client";

import { useState } from "react";

type Category = { id: string; name: string; slug: string };
type AdminProduct = { id: string; name: string; slug: string; price_paise: number; status: string; category_id: string };
type AdminVariant = { id: string; product_id: string; sku: string; size: string; color: string; stock_quantity: number; is_active: boolean };
type AdminOrder = { id: string; order_number: string; customer_name: string; email: string; status: string; payment_status: string; total_paise: number; created_at: string; tracking_number: string | null; carrier: string | null; tracking_url: string | null };

export function AdminConsole({ categories, products, orders, variants, metrics }: { categories: Category[]; products: AdminProduct[]; orders: AdminOrder[]; variants: AdminVariant[]; metrics: { gross: number; orderCount: number; lowStock: number } }) {
  const [tab, setTab] = useState<"overview" | "products" | "inventory" | "orders" | "import">("overview");
  const [busy, setBusy] = useState(false); const [message, setMessage] = useState(""); const [error, setError] = useState("");
  const [product, setProduct] = useState({ name: "", slug: "", category_id: categories[0]?.id ?? "", price: "", status: "draft", image_url: "" });
  const [variant, setVariant] = useState({ product_id: products[0]?.id ?? "", sku: "", size: "M", color: "Black", stock_quantity: "0" });
  const [stockDrafts, setStockDrafts] = useState<Record<string, string>>({});
  const [orderEdits, setOrderEdits] = useState<Record<string, { status: string; tracking_number: string; carrier: string; tracking_url: string }>>({});
  async function saveProduct(event: React.FormEvent) {
    event.preventDefault(); setBusy(true); setError(""); setMessage("");
    const response = await fetch("/api/admin/products", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name: product.name, slug: product.slug, category_id: product.category_id, price_paise: Math.round(Number(product.price) * 100), status: product.status, image_url: product.image_url }) });
    const data = await response.json(); setBusy(false);
    if (!response.ok) { setError(data.error || "Could not save product."); return; }
    setMessage(`Created ${data.product.name}. Refresh the dashboard to see it.`); setProduct({ ...product, name: "", slug: "", price: "", image_url: "" });
  }
  async function togglePublish(item: AdminProduct) {
    const nextStatus = item.status === "active" ? "draft" : "active";
    setBusy(true); setError("");
    const response = await fetch("/api/admin/products", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id: item.id, product: { status: nextStatus } }) });
    const data = await response.json(); setBusy(false);
    if (!response.ok) setError(data.error || "Could not change product publication status.");
    else setMessage(`${item.name} set to ${nextStatus}. Refresh to update the list.`);
  }
  async function archiveProduct(id: string) {
    if (!window.confirm("Archive this product? It will no longer appear in the public catalogue.")) return;
    setBusy(true); setError(""); const response = await fetch("/api/admin/products", { method: "DELETE", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id }) });
    const data = await response.json(); setBusy(false); if (!response.ok) setError(data.error); else setMessage("Product archived. Refresh to update the list.");
  }

  async function updateOrder(order: AdminOrder) {
    const changes = orderEdits[order.id] ?? { status: order.status, tracking_number: order.tracking_number ?? "", carrier: order.carrier ?? "", tracking_url: order.tracking_url ?? "" };
    setBusy(true); setError(""); const response = await fetch("/api/admin/orders", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id: order.id, ...changes }) });
    const data = await response.json(); setBusy(false); if (!response.ok) setError(data.error); else setMessage(`Order ${order.order_number} updated. Refresh to show current data.`);
  }
  async function uploadProductImage(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]; if (!file) return;
    const form = new FormData(); form.set("file", file); setBusy(true); setError("");
    const response = await fetch("/api/admin/upload", { method: "POST", body: form }); const data = await response.json(); setBusy(false);
    if (!response.ok) setError(data.error); else { setProduct({ ...product, image_url: data.url }); setMessage("Image uploaded. Save the product to attach it."); }
  }
  async function createVariant(event: React.FormEvent) {
    event.preventDefault(); setBusy(true); setError(""); setMessage("");
    const response = await fetch("/api/admin/variants", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...variant, stock_quantity: Number(variant.stock_quantity) }) });
    const data = await response.json(); setBusy(false); if (!response.ok) setError(data.error); else setMessage(`Variant ${data.variant.sku} created. Refresh to view the updated stock list.`);
  }
  async function saveStock(item: AdminVariant) {
    const value = Number(stockDrafts[item.id] ?? item.stock_quantity); if (!Number.isInteger(value) || value < 0) { setError("Stock must be a whole number of zero or more."); return; }
    setBusy(true); setError(""); const response = await fetch("/api/admin/variants", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id: item.id, stock_quantity: value }) });
    const data = await response.json(); setBusy(false); if (!response.ok) setError(data.error); else setMessage(`Stock for ${item.sku} updated to ${data.stock_quantity}. Refresh to show the latest count.`);
  }
  async function validateImport(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]; if (!file) return;
    const form = new FormData(); form.set("file", file); setBusy(true); setError(""); setMessage("");
    const response = await fetch("/api/admin/import", { method: "POST", body: form }); const data = await response.json(); setBusy(false);
    if (!response.ok) { const details = Array.isArray(data.errors) ? data.errors.slice(0, 8).map((item: { row: number; reason: string }) => `Row ${item.row}: ${item.reason}`).join(" | ") : ""; setError([data.error || "Catalogue import failed.", details].filter(Boolean).join(" ")); } else setMessage(`${data.message} ${data.result?.products ?? 0} products and ${data.result?.variants ?? 0} variants imported as drafts.`);
  }
  return <div className="admin-console">
    <nav className="admin-tabs" aria-label="Admin sections">{(["overview", "products", "inventory", "orders", "import"] as const).map((item) => <button key={item} className={tab === item ? "active" : ""} onClick={() => setTab(item)}>{item.toUpperCase()}</button>)}</nav>
    {error && <p className="form-error" role="alert">{error}</p>}{message && <p className="inline-notice" role="status">{message}</p>}
    {tab === "overview" && <section className="admin-overview"><div className="admin-metrics"><article><span>ORDERS</span><strong>{metrics.orderCount}</strong><small>Latest 100 records</small></article><article><span>PAID ORDER VALUE</span><strong>₹{(metrics.gross / 100).toLocaleString("en-IN")}</strong><small>Latest 100 orders · before refunds</small></article><article><span>LOW STOCK VARIANTS</span><strong>{metrics.lowStock}</strong><small>First 1,000 active variants · below five units</small></article></div><div className="admin-panel"><h2>Recent orders</h2><div className="admin-table-wrap"><table><thead><tr><th>ORDER</th><th>CUSTOMER</th><th>STATUS</th><th>VALUE</th></tr></thead><tbody>{orders.slice(0, 6).map((order) => <tr key={order.id}><td>{order.order_number}</td><td>{order.customer_name}</td><td>{order.status}</td><td>₹{(order.total_paise / 100).toLocaleString("en-IN")}</td></tr>)}</tbody></table></div></div></section>}
    {tab === "products" && <section className="admin-panel"><div className="admin-section-title"><div><span className="eyebrow">CATALOGUE</span><h2>Products</h2></div><span>{products.length} RECORDS</span></div><form className="admin-product-form" onSubmit={saveProduct}><h3>ADD A PRODUCT</h3><label>PRODUCT NAME<input required value={product.name} onChange={(e) => setProduct({ ...product, name: e.target.value, slug: e.target.value.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "") })} /></label><label>URL SLUG<input required pattern="[a-z0-9-]+" value={product.slug} onChange={(e) => setProduct({ ...product, slug: e.target.value })} /></label><label>CATEGORY<select required value={product.category_id} onChange={(e) => setProduct({ ...product, category_id: e.target.value })}>{categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}</select></label><label>PRICE (₹)<input required type="number" min="1" step="1" value={product.price} onChange={(e) => setProduct({ ...product, price: e.target.value })} /></label><label>FEATURE IMAGE URL<input type="url" value={product.image_url} onChange={(e) => setProduct({ ...product, image_url: e.target.value })} placeholder="https://…" /></label><label>UPLOAD IMAGE<input type="file" accept="image/jpeg,image/png,image/webp" onChange={uploadProductImage} /></label><label>STATUS<input value="Draft — requires variants and images" readOnly /></label><button className="button button-dark" disabled={busy || !categories.length}>{busy ? "SAVING…" : "CREATE PRODUCT ↗"}</button></form><div className="admin-table-wrap"><table><thead><tr><th>PRODUCT</th><th>SLUG</th><th>PRICE</th><th>STATUS</th><th>ACTION</th></tr></thead><tbody>{products.map((item) => <tr key={item.id}><td>{item.name}</td><td>{item.slug}</td><td>₹{(item.price_paise / 100).toLocaleString("en-IN")}</td><td>{item.status}</td><td><button className="table-action" onClick={() => togglePublish(item)} disabled={busy || item.status === "archived"}>{item.status === "active" ? "UNPUBLISH" : "PUBLISH"}</button> <button className="table-action" onClick={() => archiveProduct(item.id)} disabled={busy || item.status === "archived"}>ARCHIVE</button></td></tr>)}</tbody></table></div></section>}
    {tab === "inventory" && <section className="admin-panel"><div className="admin-section-title"><div><span className="eyebrow">VARIANTS & STOCK</span><h2>Inventory</h2></div><span>{variants.length} VARIANTS</span></div><form className="admin-product-form" onSubmit={createVariant}><h3>ADD SIZE / COLOUR VARIANT</h3><label>PRODUCT<select required value={variant.product_id} onChange={(e) => setVariant({ ...variant, product_id: e.target.value })}>{products.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label><label>SKU<input required value={variant.sku} onChange={(e) => setVariant({ ...variant, sku: e.target.value })} /></label><label>SIZE<input required value={variant.size} onChange={(e) => setVariant({ ...variant, size: e.target.value })} /></label><label>COLOUR<input required value={variant.color} onChange={(e) => setVariant({ ...variant, color: e.target.value })} /></label><label>INITIAL STOCK<input required type="number" min="0" step="1" value={variant.stock_quantity} onChange={(e) => setVariant({ ...variant, stock_quantity: e.target.value })} /></label><button className="button button-dark" disabled={busy || !products.length}>CREATE VARIANT ↗</button></form><div className="admin-table-wrap"><table><thead><tr><th>SKU</th><th>SIZE</th><th>COLOUR</th><th>ON HAND</th><th>UPDATE</th></tr></thead><tbody>{variants.map((item) => <tr key={item.id}><td>{item.sku}</td><td>{item.size}</td><td>{item.color}</td><td><input className="stock-number" type="number" min="0" step="1" aria-label={`Stock quantity ${item.sku}`} value={stockDrafts[item.id] ?? String(item.stock_quantity)} onChange={(e) => setStockDrafts({ ...stockDrafts, [item.id]: e.target.value })} /></td><td><button className="table-action" onClick={() => saveStock(item)} disabled={busy}>SAVE</button></td></tr>)}</tbody></table></div></section>}
    {tab === "orders" && <section className="admin-panel"><div className="admin-section-title"><div><span className="eyebrow">FULFILMENT</span><h2>Orders</h2></div><span>{orders.length} RECORDS</span></div><div className="admin-orders-list">{orders.map((order) => { const edit = orderEdits[order.id] ?? { status: order.status, tracking_number: order.tracking_number ?? "", carrier: order.carrier ?? "", tracking_url: order.tracking_url ?? "" }; return <article key={order.id} className="admin-order-card"><div><strong>{order.order_number}</strong><span>{order.customer_name} / {order.email}</span><small>{new Date(order.created_at).toLocaleString("en-IN")} · ₹{(order.total_paise / 100).toLocaleString("en-IN")} · Payment: {order.payment_status}</small></div><label>STATUS<select value={edit.status} onChange={(e) => setOrderEdits({ ...orderEdits, [order.id]: { ...edit, status: e.target.value } })}>{["pending_confirmation", "pending_payment", "confirmed", "processing", "packed", "shipped", "delivered", "cancelled", "payment_failed"].map((status) => <option key={status}>{status}</option>)}</select></label><label>TRACKING NUMBER<input value={edit.tracking_number} onChange={(e) => setOrderEdits({ ...orderEdits, [order.id]: { ...edit, tracking_number: e.target.value } })} /></label><label>CARRIER<input value={edit.carrier} onChange={(e) => setOrderEdits({ ...orderEdits, [order.id]: { ...edit, carrier: e.target.value } })} /></label><label>TRACKING URL<input type="url" value={edit.tracking_url} onChange={(e) => setOrderEdits({ ...orderEdits, [order.id]: { ...edit, tracking_url: e.target.value } })} /></label><button className="button button-dark" onClick={() => updateOrder(order)} disabled={busy}>SAVE UPDATE</button></article>; })}</div></section>}
    {tab === "import" && <section className="admin-panel import-panel"><span className="eyebrow">BULK CATALOGUE TOOL</span><h2>Import product data.</h2><p>Start with the provided CSV template. Imports group variant rows by product and create catalogue records as unpublished drafts. Invalid files are rejected before database changes.</p><a className="button button-outline" href="/product-import-template.csv" download>DOWNLOAD CSV TEMPLATE ↗</a><label className="upload-field">SELECT CSV FILE<input type="file" accept=".csv,text/csv" onChange={validateImport} /></label><div className="admin-callout">A product can have multiple sizes and colours. Each variant needs its own SKU and stock quantity. Do not import placeholder prices or sample catalogue data into the live store.</div></section>}
  </div>;
}
