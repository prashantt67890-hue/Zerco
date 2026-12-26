"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useStore } from "@/components/store-context";
import { formatINR } from "@/lib/currency";

declare global { interface Window { Razorpay?: new (options: Record<string, unknown>) => { open: () => void }; } }

export function CheckoutForm({ storeConfigured, hasOnlinePayment, codEnabled }: { storeConfigured: boolean; hasOnlinePayment: boolean; codEnabled: boolean }) {
  const router = useRouter();
  const { cart, subtotalPaise, clearCart } = useStore();
  const [form, setForm] = useState({ name: "", email: "", phone: "", line1: "", line2: "", city: "", state: "", postal_code: "", country: "India", payment_method: codEnabled ? "cod" : "razorpay" });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const idempotencyRef = useRef<{ signature: string; key: string } | null>(null);
  const shipping = subtotalPaise >= 199900 ? 0 : 9900;

  function update(field: string, value: string) { setForm((current) => ({ ...current, [field]: value })); }

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (!cart.length) { setError("Your bag is empty."); return; }
    setBusy(true); setError(""); setNotice("");
    try {
      const requestSignature = JSON.stringify({ items: cart.map((line) => ({ variant_id: line.variant.id, quantity: line.quantity })), form });
      if (!idempotencyRef.current || idempotencyRef.current.signature !== requestSignature) {
        idempotencyRef.current = { signature: requestSignature, key: crypto.randomUUID() };
      }
      const response = await fetch("/api/checkout", {
        method: "POST", headers: { "Content-Type": "application/json", "Idempotency-Key": idempotencyRef.current.key },
        body: JSON.stringify({
          customer_name: form.name, email: form.email, phone: form.phone,
          shipping_address: { line1: form.line1, line2: form.line2, city: form.city, state: form.state, postal_code: form.postal_code, country: form.country },
          payment_method: form.payment_method,
          items: cart.map((line) => ({ variant_id: line.variant.id, quantity: line.quantity }))
        })
      });
      const data = await response.json();
      if (!response.ok) {
        if (response.status === 409 && /cancelled/i.test(data.error || "")) idempotencyRef.current = null;
        throw new Error(data.error || "Checkout could not be completed.");
      }
      if (data.already_paid) {
        idempotencyRef.current = null;
        clearCart();
        router.push(`/order-confirmation?order=${encodeURIComponent(data.order_number)}${data.manual_review ? "&status=review" : ""}`);
        return;
      }
      if (form.payment_method === "cod") {
        idempotencyRef.current = null;
        clearCart();
        router.push(`/order-confirmation?order=${encodeURIComponent(data.order_number)}`);
        return;
      }
      const scriptReady = await loadRazorpayScript();
      if (!scriptReady || !window.Razorpay) throw new Error("The secure payment window could not be loaded. Your order has not been paid.");
      const razorpay = new window.Razorpay({
        key: data.key_id, amount: data.amount, currency: "INR", name: "ZERCO", description: `Order ${data.order_number}`,
        order_id: data.razorpay_order_id, prefill: { name: form.name, email: form.email, contact: form.phone },
        theme: { color: "#171717" },
        handler: async (result: Record<string, string>) => {
          const verify = await fetch("/api/payment/verify", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ order_id: data.order_id, ...result }) });
          const verified = await verify.json();
          if (!verify.ok) { setError(verified.error || "Payment verification failed. Contact support with your order reference."); return; }
          idempotencyRef.current = null; clearCart(); router.push(`/order-confirmation?order=${encodeURIComponent(data.order_number)}${verified.manual_review ? "&status=review" : ""}`);
        },
        modal: { ondismiss: () => setNotice("Payment window closed. Your order remains unpaid; you can retry from your order details after sign-in.") }
      });
      razorpay.open();
    } catch (err) {
      setError(err instanceof Error ? err.message : "An unexpected checkout error occurred.");
    } finally { setBusy(false); }
  }

  if (!cart.length) return <div className="checkout-empty"><h2>Your bag is empty.</h2><a className="button button-dark" href="/shop">RETURN TO SHOP ↗</a></div>;
  return <form className="checkout-layout" onSubmit={submit}>
    <div className="checkout-fields">
      {!storeConfigured && <div className="demo-note">PRE-LAUNCH — checkout is disabled until the owner has configured the database, inventory, legal policies and payment workflow.</div>}
      <section className="checkout-section"><span className="eyebrow">01 / CONTACT</span><h2>Where can we reach you?</h2><div className="form-grid"><label>FULL NAME<input required autoComplete="name" value={form.name} onChange={(e) => update("name", e.target.value)} /></label><label>EMAIL ADDRESS<input required type="email" autoComplete="email" value={form.email} onChange={(e) => update("email", e.target.value)} /></label><label>PHONE NUMBER<input required type="tel" inputMode="tel" autoComplete="tel" pattern="[0-9+() -]{8,18}" value={form.phone} onChange={(e) => update("phone", e.target.value)} /></label></div></section>
      <section className="checkout-section"><span className="eyebrow">02 / DELIVERY</span><h2>Where should it go?</h2><div className="form-grid"><label className="full-field">ADDRESS LINE 1<input required autoComplete="address-line1" value={form.line1} onChange={(e) => update("line1", e.target.value)} /></label><label className="full-field">ADDRESS LINE 2 <small>OPTIONAL</small><input autoComplete="address-line2" value={form.line2} onChange={(e) => update("line2", e.target.value)} /></label><label>CITY<input required autoComplete="address-level2" value={form.city} onChange={(e) => update("city", e.target.value)} /></label><label>STATE<input required autoComplete="address-level1" value={form.state} onChange={(e) => update("state", e.target.value)} /></label><label>PIN CODE<input required inputMode="numeric" pattern="[0-9]{6}" minLength={6} maxLength={6} autoComplete="postal-code" value={form.postal_code} onChange={(e) => update("postal_code", e.target.value)} /></label><label>COUNTRY<input required autoComplete="country-name" value={form.country} onChange={(e) => update("country", e.target.value)} /></label></div></section>
      <section className="checkout-section"><span className="eyebrow">03 / PAYMENT</span><h2>Choose how to pay.</h2><div className="payment-options">{codEnabled && <label className={form.payment_method === "cod" ? "payment-option selected" : "payment-option"}><input type="radio" name="payment" value="cod" checked={form.payment_method === "cod"} onChange={(e) => update("payment_method", e.target.value)} /><span><strong>Cash on delivery</strong><small>Subject to the serviceable PIN code and store policy.</small></span></label>}{hasOnlinePayment && <label className={form.payment_method === "razorpay" ? "payment-option selected" : "payment-option"}><input type="radio" name="payment" value="razorpay" checked={form.payment_method === "razorpay"} onChange={(e) => update("payment_method", e.target.value)} /><span><strong>Pay online</strong><small>Secure checkout through the configured Razorpay account.</small></span></label>}{!codEnabled && !hasOnlinePayment && <p className="form-error">No payment method is enabled yet. Store payment configuration is required before orders can be placed.</p>}</div></section>
      {error && <p className="form-error" role="alert">{error}</p>}{notice && <p className="inline-notice" role="status">{notice}</p>}
      <button className="button button-dark button-block checkout-submit" disabled={busy || !storeConfigured || (!codEnabled && !hasOnlinePayment)}>{busy ? "PROCESSING…" : form.payment_method === "cod" ? "PLACE ORDER" : "CONTINUE TO SECURE PAYMENT"} <span>↗</span></button>
      <p className="checkout-legal">Order totals and stock are recalculated on the server. The cart display is an estimate until the server confirms the order.</p>
    </div>
    <aside className="checkout-summary"><span className="eyebrow">YOUR ORDER</span>{cart.map((line) => <div className="checkout-product" key={line.variant.id}><img src={line.product.images[0]} alt=""/><div><strong>{line.product.name}</strong><small>{line.variant.color} / {line.variant.size} · Qty {line.quantity}</small></div><strong>{formatINR((line.variant.price_override_paise ?? line.product.price_paise) * line.quantity)}</strong></div>)}<div className="summary-row"><span>Subtotal</span><strong>{formatINR(subtotalPaise)}</strong></div><div className="summary-row"><span>Shipping estimate</span><strong>{shipping ? formatINR(shipping) : "COMPLIMENTARY"}</strong></div><div className="summary-row summary-total"><span>Estimated total</span><strong>{formatINR(subtotalPaise + shipping)}</strong></div><p>Complimentary shipping above ₹1,999. Final order and shipping amounts are server-calculated.</p></aside>
  </form>;
}

function loadRazorpayScript() {
  return new Promise<boolean>((resolve) => {
    if (window.Razorpay) return resolve(true);
    const script = document.createElement("script"); script.src = "https://checkout.razorpay.com/v1/checkout.js"; script.onload = () => resolve(true); script.onerror = () => resolve(false); document.body.appendChild(script);
  });
}
