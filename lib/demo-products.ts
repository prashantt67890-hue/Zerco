import type { Product } from "@/lib/types";

// VISUAL DEMO DATA ONLY. Replace the sample products, prices, variants and photos
// with verified inventory before taking real orders.
const imgs = {
  tee: "https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?auto=format&fit=crop&w=1100&q=82",
  shirt: "https://images.unsplash.com/photo-1596755094514-f87e34085b2c?auto=format&fit=crop&w=1100&q=82",
  jacket: "https://images.unsplash.com/photo-1551028719-00167b16eac5?auto=format&fit=crop&w=1100&q=82",
  denim: "https://images.unsplash.com/photo-1542272604-787c3835535d?auto=format&fit=crop&w=1100&q=82",
  graphic: "https://images.unsplash.com/photo-1503341504253-dff4815485f1?auto=format&fit=crop&w=1100&q=82",
  hoodie: "https://images.unsplash.com/photo-1556821840-3a63f95609a7?auto=format&fit=crop&w=1100&q=82",
  cargo: "https://images.unsplash.com/photo-1542272604-787c3835535d?auto=format&fit=crop&w=1100&q=82",
  polo: "https://images.unsplash.com/photo-1627225924765-552d49cf47ad?auto=format&fit=crop&w=1100&q=82",
  campaign: "https://images.unsplash.com/photo-1761637322362-113b4f6c633c?auto=format&fit=crop&w=1500&q=85"
};

const sizes = ["S", "M", "L", "XL"];
const colors = ["Black", "Stone"];

function variants(prefix: string) {
  return sizes.flatMap((size, sizeIndex) => colors.map((color, colorIndex) => ({
    id: `${prefix}-${size}-${colorIndex}`,
    sku: `${prefix.toUpperCase()}-${size}-${colorIndex + 1}`,
    size,
    color,
    stock_quantity: 12 - sizeIndex,
    is_active: true
  })));
}

export const DEMO_PRODUCTS: Product[] = [
  { id: "demo-001", slug: "form-oversized-tee", name: "FORM / Oversized Tee", category: "Oversized T-shirts", category_slug: "oversized-t-shirts", description: "A considered everyday silhouette with a relaxed shoulder and clean finish. Sample catalogue item for layout and workflow testing.", fit: "Oversized", fabric: "Cotton jersey — sample specification", care: "Wash with similar colours. Follow the garment label once finalised.", price_paise: 79900, compare_at_paise: 119900, images: [imgs.tee, imgs.graphic], is_new: true, is_best_seller: false, is_featured: true, variants: variants("form") },
  { id: "demo-002", slug: "standard-oxford-shirt", name: "STANDARD / Oxford Shirt", category: "Shirts", category_slug: "shirts", description: "A clean-lined shirt designed to move between everyday settings. Sample catalogue item; specifications are placeholders.", fit: "Regular", fabric: "Cotton blend — sample specification", care: "Care instructions to be confirmed against the final garment label.", price_paise: 129900, compare_at_paise: 179900, images: [imgs.shirt, imgs.tee], is_new: false, is_best_seller: true, is_featured: true, variants: variants("standard") },
  { id: "demo-003", slug: "utility-overshirt", name: "UTILITY / Overshirt", category: "Jackets", category_slug: "jackets", description: "A structured outer layer with a functional, understated profile. Sample catalogue item for preview only.", fit: "Relaxed", fabric: "Fabric details pending", care: "Care instructions pending final supplier details.", price_paise: 249900, compare_at_paise: 329900, images: [imgs.jacket, imgs.shirt], is_new: true, is_best_seller: false, is_featured: true, variants: variants("utility") },
  { id: "demo-004", slug: "relaxed-denim", name: "RELAXED / Straight Denim", category: "Jeans", category_slug: "jeans", description: "A relaxed straight-leg profile for daily rotation. Sample product content; check final specifications before sale.", fit: "Straight", fabric: "Denim — sample specification", care: "Turn inside out before washing. Final care label takes precedence.", price_paise: 169900, compare_at_paise: 219900, images: [imgs.denim, imgs.cargo], is_new: false, is_best_seller: true, is_featured: false, variants: variants("relaxed") },
  { id: "demo-005", slug: "signal-graphic-tee", name: "SIGNAL / Graphic Tee", category: "T-shirts", category_slug: "t-shirts", description: "A graphic-led tee with an easy fit. This is a non-sale demo listing until original ZERCO product details are added.", fit: "Relaxed", fabric: "Cotton jersey — sample specification", care: "Care details pending final production.", price_paise: 89900, compare_at_paise: 129900, images: [imgs.graphic, imgs.tee], is_new: true, is_best_seller: false, is_featured: false, variants: variants("signal") },
  { id: "demo-006", slug: "studio-hoodie", name: "STUDIO / Heavy Hoodie", category: "Hoodies", category_slug: "hoodies", description: "A layer built around comfort and a defined shape. Sample listing; weight and composition are placeholders.", fit: "Oversized", fabric: "Fleece — sample specification", care: "Care instructions to be confirmed.", price_paise: 189900, compare_at_paise: 249900, images: [imgs.hoodie, imgs.jacket], is_new: false, is_best_seller: true, is_featured: true, variants: variants("studio") },
  { id: "demo-007", slug: "utility-cargo-pant", name: "UTILITY / Cargo Trouser", category: "Cargo pants", category_slug: "cargo-pants", description: "A utility-inspired trouser with a relaxed outline. Sample listing for development and preview.", fit: "Relaxed tapered", fabric: "Fabric details pending", care: "Care instructions pending final supplier details.", price_paise: 179900, compare_at_paise: 239900, images: [imgs.cargo, imgs.denim], is_new: true, is_best_seller: false, is_featured: false, variants: variants("cargo") },
  { id: "demo-008", slug: "form-polo", name: "FORM / Modern Polo", category: "T-shirts", category_slug: "t-shirts", description: "An understated polo for a versatile everyday wardrobe. Sample listing; no real inventory is connected.", fit: "Regular", fabric: "Fabric details pending", care: "Care instructions pending final supplier details.", price_paise: 99900, compare_at_paise: 149900, images: [imgs.polo, imgs.shirt], is_new: false, is_best_seller: false, is_featured: false, variants: variants("polo") }
];

export const CAMPAIGN_IMAGE = imgs.campaign;
