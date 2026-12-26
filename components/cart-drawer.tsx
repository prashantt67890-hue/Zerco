"use client";

import Link from "next/link";
import { formatINR } from "@/lib/currency";
import { useStore } from "@/components/store-context";

export function CartDrawer() {
  const { cart, cartOpen, setCartOpen, removeFromCart, updateQuantity, subtotalPaise } = useStore();
  if (!cartOpen) return null;
  const shipping = subtotalPaise >= 199900 ? 0 : 9900;
  return <div className="cart-overlay" role="presentation" onClick={() => setCartOpen(false)}>
    <aside className="cart-panel" role="dialog" aria-modal="true" aria-label="Shopping bag" onClick={(event) => event.stopPropagation()}>
      <div className="cart-head"><div><span className="micro-label">YOUR SELECTION</span><h2>Your bag <small>({cart.length})</small></h2></div><button className="close-button" onClick={() => setCartOpen(false)} aria-label="Close bag">×</button></div>
      {cart.length === 0 ? <div className="cart-empty"><p>Your bag is waiting.</p><Link href="/shop" className="button button-dark" onClick={() => setCartOpen(false)}>EXPLORE THE COLLECTION</Link></div> : <>
        <div className="cart-lines">{cart.map((line) => <article className="cart-line" key={line.variant.id}>
          <Link href={`/product/${line.product.slug}`} onClick={() => setCartOpen(false)}><img src={line.product.images[0]} alt={line.product.name} /></Link>
          <div className="cart-line-copy"><Link href={`/product/${line.product.slug}`} onClick={() => setCartOpen(false)}>{line.product.name}</Link><small>{line.variant.color} / {line.variant.size}</small><strong>{formatINR((line.variant.price_override_paise ?? line.product.price_paise) * line.quantity)}</strong>
            <div className="quantity-control"><button aria-label="Decrease quantity" onClick={() => line.quantity <= 1 ? removeFromCart(line.variant.id) : updateQuantity(line.variant.id, line.quantity - 1)}>−</button><span>{line.quantity}</span><button aria-label="Increase quantity" disabled={line.quantity >= line.variant.stock_quantity} onClick={() => updateQuantity(line.variant.id, line.quantity + 1)}>+</button></div>
          </div><button className="remove-line" onClick={() => removeFromCart(line.variant.id)} aria-label={`Remove ${line.product.name}`}>×</button>
        </article>)}</div>
        <div className="cart-summary"><div><span>Subtotal</span><strong>{formatINR(subtotalPaise)}</strong></div><div><span>Shipping estimate</span><strong>{shipping === 0 ? "COMPLIMENTARY" : formatINR(shipping)}</strong></div><p>Shipping is complimentary on orders above ₹1,999. Final amount is confirmed at checkout.</p><Link href="/checkout" className="button button-dark button-block" onClick={() => setCartOpen(false)}>CONTINUE TO CHECKOUT <span>↗</span></Link><Link href="/shop" className="continue-shopping" onClick={() => setCartOpen(false)}>Continue shopping</Link></div>
      </>}
    </aside>
  </div>;
}
