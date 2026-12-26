import Link from "next/link";

export function SiteFooter() {
  return <footer className="site-footer">
    <div className="footer-main">
      <div className="footer-brand"><img src="/zerco-lockup-white.png" alt="ZERCO — Wear Your Identity — Est. 2025" /><p>Clothing is a language. Wear yours.</p></div>
      <div className="footer-column"><h3>EXPLORE</h3><Link href="/shop">Shop all</Link><Link href="/shop?sort=new">New arrivals</Link><Link href="/shop?category=t-shirts">T-shirts</Link><Link href="/shop?category=jackets">Outerwear</Link></div>
      <div className="footer-column"><h3>CLIENT CARE</h3><Link href="/policies/shipping">Shipping information</Link><Link href="/policies/returns">Returns & exchanges</Link><Link href="/policies/privacy">Privacy policy</Link><Link href="/policies/terms">Terms of service</Link></div>
      <div className="footer-column"><h3>THE BRAND</h3><Link href="/#story">Our point of view</Link><Link href="/policies/contact">Contact information</Link><span className="footer-pending">OFFICIAL SOCIAL LINK PENDING</span></div>
    </div>
    <div className="footer-bottom"><span>© 2025–2026 ZERCO. ALL RIGHTS RESERVED.</span><span>WEAR YOUR IDENTITY.</span><span>INDIA / IN</span></div>
  </footer>;
}
