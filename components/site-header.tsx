"use client";

import Link from "next/link";
import { useState } from "react";
import { useStore } from "@/components/store-context";

const nav = [
  { label: "New arrivals", href: "/shop?sort=new" },
  { label: "Clothing", href: "/shop" },
  { label: "T-shirts", href: "/shop?category=t-shirts" },
  { label: "Outerwear", href: "/shop?category=jackets" },
  { label: "The ZERCO edit", href: "/shop?featured=true" }
];

export function SiteHeader() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const { cartCount, wishlist, setCartOpen } = useStore();
  return (
    <>
      <div className="announcement"><span>Complimentary shipping on orders above ₹1,999</span><span className="announcement-right">ZERCO / EST. 2025</span></div>
      <header className="site-header">
        <button className="mobile-menu icon-action" aria-label="Open navigation" onClick={() => setMenuOpen(true)}><span className="hamburger"><i /><i /></span></button>
        <Link href="/" className="brand-mark" aria-label="ZERCO home"><img src="/zerco-wordmark-black.png" alt="ZERCO" /></Link>
        <nav className="desktop-nav" aria-label="Main navigation">
          {nav.map((item) => <Link key={item.label} href={item.href}>{item.label}</Link>)}
        </nav>
        <div className="header-actions">
          <button className="icon-action search-action" aria-label="Search products" onClick={() => setSearchOpen(true)}><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.8" cy="10.8" r="6.5"/><path d="m16 16 5 5"/></svg></button>
          <Link href="/account" className="icon-action account-action" aria-label="Account"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8" r="3.5"/><path d="M4.5 20c.7-3.7 3.2-5.5 7.5-5.5s6.8 1.8 7.5 5.5"/></svg></Link>
          <Link href="/wishlist" className="icon-action wishlist-action" aria-label={`Wishlist, ${wishlist.length} saved items`}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20.4 5.9a5.1 5.1 0 0 0-7.2 0L12 7.1l-1.2-1.2a5.1 5.1 0 0 0-7.2 7.2l1.2 1.2L12 21l7.2-6.7 1.2-1.2a5.1 5.1 0 0 0 0-7.2Z"/></svg></Link>
          <button className="icon-action bag-action" aria-label={`Open shopping bag, ${cartCount} items`} onClick={() => setCartOpen(true)}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 8h14l1 13H4L5 8Z"/><path d="M9 9V6a3 3 0 0 1 6 0v3"/></svg><span className="bag-count">{cartCount}</span></button>
        </div>
      </header>
      {menuOpen && <div className="mobile-menu-backdrop" role="presentation" onClick={() => setMenuOpen(false)}>
        <nav className="mobile-menu-panel" aria-label="Mobile navigation" onClick={(event) => event.stopPropagation()}>
          <div className="mobile-menu-top"><span>MENU</span><button className="icon-action" onClick={() => setMenuOpen(false)} aria-label="Close menu">×</button></div>
          {nav.map((item) => <Link key={item.label} href={item.href} onClick={() => setMenuOpen(false)}>{item.label}<span>↗</span></Link>)}
          <div className="mobile-menu-bottom"><Link href="/account">Account</Link><Link href="/shop">Shop all</Link></div>
        </nav>
      </div>}
      {searchOpen && <div className="search-overlay" role="presentation" onClick={() => setSearchOpen(false)}>
        <form className="search-box" action="/shop" onClick={(event) => event.stopPropagation()}>
          <label htmlFor="global-search">SEARCH ZERCO</label>
          <div className="search-input-row"><input id="global-search" name="q" autoFocus placeholder="What are you looking for?" /><button type="submit" aria-label="Submit search">↗</button></div>
          <div className="search-hint">Popular: oversized tee · cargo · outerwear</div>
          <button className="search-close" type="button" onClick={() => setSearchOpen(false)}>CLOSE ×</button>
        </form>
      </div>}
    </>
  );
}
