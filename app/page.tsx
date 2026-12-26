import type { Metadata } from "next";
import Link from "next/link";
import { getProducts, isLaunchEnabled } from "@/lib/products";
import { ProductGrid } from "@/components/product-grid";
import { CAMPAIGN_IMAGE } from "@/lib/demo-products";
import { NewsletterForm } from "@/components/newsletter-form";

export const metadata: Metadata = { alternates: { canonical: "/" } };

const categories = [
  { name: "T-shirts", slug: "t-shirts", image: "https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?auto=format&fit=crop&w=850&q=82", index: "01" },
  { name: "Oversized T-shirts", slug: "oversized-t-shirts", image: "https://images.unsplash.com/photo-1503341504253-dff4815485f1?auto=format&fit=crop&w=850&q=82", index: "02" },
  { name: "Shirts", slug: "shirts", image: "https://images.unsplash.com/photo-1596755094514-f87e34085b2c?auto=format&fit=crop&w=850&q=82", index: "03" },
  { name: "Hoodies", slug: "hoodies", image: "https://images.unsplash.com/photo-1556821840-3a63f95609a7?auto=format&fit=crop&w=850&q=82", index: "04" },
  { name: "Sweatshirts", slug: "sweatshirts", image: "https://images.unsplash.com/photo-1578681994506-b8f463449011?auto=format&fit=crop&w=850&q=82", index: "05" },
  { name: "Jackets", slug: "jackets", image: "https://images.unsplash.com/photo-1551028719-00167b16eac5?auto=format&fit=crop&w=850&q=82", index: "06" },
  { name: "Jeans", slug: "jeans", image: "https://images.unsplash.com/photo-1542272604-787c3835535d?auto=format&fit=crop&w=850&q=82", index: "07" },
  { name: "Cargo pants", slug: "cargo-pants", image: "https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?auto=format&fit=crop&w=850&q=82", index: "08" },
  { name: "Trousers", slug: "trousers", image: "https://images.unsplash.com/photo-1473966968600-fa801b869a1a?auto=format&fit=crop&w=850&q=82", index: "09" },
  { name: "Joggers", slug: "joggers", image: "https://images.unsplash.com/photo-1552902865-b72c031ac5ea?auto=format&fit=crop&w=850&q=82", index: "10" }
];

export default async function HomePage() {
  const products = await getProducts();
  const newArrivals = products.filter((product) => product.is_new).slice(0, 4);
  const bestSellers = products.filter((product) => product.is_best_seller).slice(0, 4);
  const displayedNew = newArrivals.length ? newArrivals : products.slice(0, 4);
  const displayedBestSellers = bestSellers.length ? bestSellers : products.slice(4, 8);
  const launchEnabled = isLaunchEnabled();
  return <>
    {!launchEnabled && <div className="demo-ribbon">PRE-LAUNCH / CATALOGUE AND CHECKOUT ARE NOT LIVE — VERIFIED PRODUCTS, POLICIES AND PAYMENTS MUST BE CONFIGURED FIRST</div>}
    <section className="hero-editorial">
      <div className="hero-copy">
        <div className="hero-overline"><span>EST. 2025 / INDIA</span><span>OBJECTS FOR EVERYDAY</span></div>
        <p className="hero-kicker">NEW SEASON / 001</p>
        <h1>WEAR YOUR<br /><em>IDENTITY.</em></h1>
        <p className="hero-description">A sharper point of view on everyday dressing. Modern silhouettes. Considered details. No borrowed identity.</p>
        <div className="hero-buttons"><Link className="button button-dark" href="/shop">EXPLORE THE COLLECTION <span>↗</span></Link><Link className="text-arrow" href="#story">THE ZERCO POINT OF VIEW <span>↓</span></Link></div>
        <div className="hero-bottomline"><span>01 — 10 / THE EVERYDAY SERIES</span><span>SCROLL TO DISCOVER ↓</span></div>
      </div>
      <div className="hero-visual">
        <img src={CAMPAIGN_IMAGE} alt="Monochrome streetwear editorial campaign portrait" fetchPriority="high" />
        <div className="hero-image-index"><span>ZERCO<br />STUDIO</span><span>FIG. 001</span></div>
        <div className="vertical-caption">WEAR YOUR IDENTITY / 2025—</div>
      </div>
    </section>

    <section className="ticker-band" aria-label="Brand statement"><div>ZERCO — WEAR YOUR IDENTITY — ZERCO — WEAR YOUR IDENTITY — ZERCO — WEAR YOUR IDENTITY —</div></section>

    <section className="section-block category-section" id="collections">
      <div className="section-heading"><div><span className="eyebrow">THE WARDROBE / 01</span><h2>Find your<br /><em>uniform.</em></h2></div><p>Built around the pieces you reach for.<br />Made to work together, worn your way.</p></div>
      <div className="category-grid">{categories.map((category) => <Link className="category-tile" href={`/shop?category=${encodeURIComponent(category.slug)}`} key={category.slug}>
        <img src={category.image} alt={`${category.name} collection`} loading="lazy" /><div className="category-shade"/><span className="category-number">{category.index}</span><span className="category-name">{category.name}</span><span className="category-arrow">↗</span>
      </Link>)}</div>
      <div className="category-footnote"><span>COLLECTIONS / 10</span><Link href="/shop">VIEW ALL CATEGORIES ↗</Link></div>
    </section>

    <section className="section-block product-section" id="new-arrivals">
      <div className="section-heading compact"><div><span className="eyebrow">JUST IN / 02</span><h2>New <em>arrivals.</em></h2></div><Link className="text-arrow" href="/shop?sort=new">DISCOVER ALL <span>↗</span></Link></div>
      <ProductGrid products={displayedNew} empty="New arrivals will appear here once the catalogue is connected." />
    </section>

    <section className="campaign-section">
      <div className="campaign-image"><img src={CAMPAIGN_IMAGE} alt="ZERCO monochrome studio campaign" loading="lazy"/><span>CAMPAIGN / 001</span></div>
      <div className="campaign-copy"><span className="eyebrow">A STUDY IN SIMPLICITY / 03</span><h2>Less noise.<br /><em>More you.</em></h2><p>We believe the strongest style starts with a clear point of view. ZERCO is a space for clean forms, confident choices and pieces that stay in rotation.</p><Link className="button button-light" href="/shop">SHOP THE EDIT <span>↗</span></Link><div className="campaign-coordinate">21°15' N / 81°38' E<br />EST. 2025 — INDIA</div></div>
    </section>

    <section className="section-block product-section best-section" id="best-sellers">
      <div className="section-heading compact"><div><span className="eyebrow">THE REPEAT ROTATION / 04</span><h2>Best <em>sellers.</em></h2></div><Link className="text-arrow" href="/shop?sort=best">SHOP BEST SELLERS <span>↗</span></Link></div>
      <ProductGrid products={displayedBestSellers} empty="Best sellers will appear here when verified sales data is available." />
    </section>

    <section className="brand-story" id="story">
      <div className="story-symbol"><img src="/zerco-symbol-white.png" alt="ZERCO symbol" /></div>
      <div className="story-content"><span className="eyebrow">OUR POINT OF VIEW / 05</span><h2>Not made to<br />fit in. Made to<br /><em>feel like you.</em></h2><p>ZERCO is contemporary clothing built around individuality. A considered wardrobe, not a costume. An identity you make your own.</p><Link href="/shop" className="story-link">MEET YOUR NEXT EVERYDAY PIECE ↗</Link></div>
      <div className="story-foot"><span>ZERCO / EST. 2025</span><span>WEAR YOUR IDENTITY.</span><span>05 — 05</span></div>
    </section>

    <section className="newsletter-section" id="newsletter"><div><span className="eyebrow">THE ZERCO DISPATCH / 06</span><h2>Stay in the <em>know.</em></h2><p>New releases, collection notes and occasional dispatches from the studio.</p></div><NewsletterForm enabled={isLaunchEnabled() && process.env.NEWSLETTER_ENABLED === "true"} /></section>
  </>;
}
