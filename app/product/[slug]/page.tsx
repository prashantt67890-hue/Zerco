import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import { getProduct, getProducts, isDemoMode } from "@/lib/products";
import { ProductDetail } from "@/components/product-detail";
import { ProductGrid } from "@/components/product-grid";

export async function generateStaticParams() {
  if (isDemoMode()) return (await getProducts()).map((product) => ({ slug: product.slug }));
  return [];
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const product = await getProduct(slug);
  if (!product) return { title: "Piece not found" };
  return { title: product.name, description: product.description, alternates: { canonical: `/product/${product.slug}` }, openGraph: { title: `${product.name} | ZERCO`, description: product.description, images: product.images[0] ? [product.images[0]] : [] } };
}

export default async function ProductPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const product = await getProduct(slug);
  if (!product) return notFound();
  const products = await getProducts();
  const related = products.filter((item) => item.id !== product.id && item.category_slug === product.category_slug).slice(0, 4);
  const stock = product.variants.some((variant) => variant.stock_quantity > 0);
  const jsonLd = { "@context": "https://schema.org", "@type": "Product", name: product.name, description: product.description, image: product.images, sku: product.variants[0]?.sku, brand: { "@type": "Brand", name: "ZERCO" }, offers: { "@type": "Offer", priceCurrency: "INR", price: (product.price_paise / 100).toFixed(2), availability: stock ? "https://schema.org/InStock" : "https://schema.org/OutOfStock", url: `${process.env.NEXT_PUBLIC_SITE_URL || "https://zerco.example"}/product/${product.slug}` } };
  const breadcrumbJsonLd = { "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: [
    { "@type": "ListItem", position: 1, name: "Home", item: process.env.NEXT_PUBLIC_SITE_URL ? `${process.env.NEXT_PUBLIC_SITE_URL}/` : undefined },
    { "@type": "ListItem", position: 2, name: "Shop", item: process.env.NEXT_PUBLIC_SITE_URL ? `${process.env.NEXT_PUBLIC_SITE_URL}/shop` : undefined },
    { "@type": "ListItem", position: 3, name: product.name, item: process.env.NEXT_PUBLIC_SITE_URL ? `${process.env.NEXT_PUBLIC_SITE_URL}/product/${product.slug}` : undefined }
  ] };
  return <div className="product-page-wrap">
    <div className="breadcrumb"><Link href="/">HOME</Link><span>/</span><Link href="/shop">SHOP</Link><span>/</span><span>{product.name.toUpperCase()}</span></div>
    {isDemoMode() && <div className="demo-note product-demo-note">PREVIEW PRODUCT — sample listing only; not connected to live inventory.</div>}
    <ProductDetail product={product} showPreviewNote={isDemoMode()} />
    {related.length > 0 && <section className="related-products section-block"><div className="section-heading compact"><div><span className="eyebrow">COMPLETE THE ROTATION</span><h2>Related <em>pieces.</em></h2></div><Link className="text-arrow" href={`/shop?category=${product.category_slug}`}>VIEW COLLECTION ↗</Link></div><ProductGrid products={related} /></section>}
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
    {process.env.NEXT_PUBLIC_SITE_URL && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd).replace(/</g, "\\u003c") }} />}
  </div>;
}
