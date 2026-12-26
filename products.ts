import { DEMO_PRODUCTS } from "@/lib/demo-products";
import { publicSupabase } from "@/lib/supabase/public";
import type { Product } from "@/lib/types";

function configured() {
  return Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);
}

function mapProduct(row: any): Product {
  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    category: row.categories?.name ?? "Collection",
    category_slug: row.categories?.slug ?? "shop",
    description: row.description ?? "",
    fit: row.fit ?? "",
    fabric: row.fabric ?? "",
    care: row.care_instructions ?? "",
    pattern: row.pattern ?? "",
    tags: row.tags ?? [],
    size_chart: row.size_chart ?? [],
    price_paise: row.price_paise,
    compare_at_paise: row.compare_at_paise,
    images: (row.product_images ?? []).sort((a: any, b: any) => a.position - b.position).map((image: any) => image.url),
    is_new: row.is_new,
    is_best_seller: row.is_best_seller,
    is_featured: row.is_featured,
    variants: (row.product_variants ?? []).filter((v: any) => v.is_active).map((v: any) => ({
      id: v.id, sku: v.sku, size: v.size, color: v.color,
      stock_quantity: v.stock_quantity, price_override_paise: v.price_override_paise, is_active: v.is_active
    }))
  };
}

export async function getProducts(): Promise<Product[]> {
  const supabase = publicSupabase();
  if (!supabase) return DEMO_PRODUCTS;
  const { data, error } = await supabase.from("products")
    .select("id,slug,name,description,fit,fabric,care_instructions,pattern,tags,size_chart,price_paise,compare_at_paise,is_new,is_best_seller,is_featured,categories(name,slug),product_images(url,position),product_variants(id,sku,size,color,stock_quantity,price_override_paise,is_active)")
    .eq("status", "active").order("created_at", { ascending: false });
  if (error) throw new Error(`Catalogue could not be loaded: ${error.message}`);
  return (data ?? []).map(mapProduct);
}

export async function getProduct(slug: string): Promise<Product | null> {
  const supabase = publicSupabase();
  if (!supabase) return DEMO_PRODUCTS.find((product) => product.slug === slug) ?? null;
  const { data, error } = await supabase.from("products")
    .select("id,slug,name,description,fit,fabric,care_instructions,pattern,tags,size_chart,price_paise,compare_at_paise,is_new,is_best_seller,is_featured,categories(name,slug),product_images(url,position),product_variants(id,sku,size,color,stock_quantity,price_override_paise,is_active)")
    .eq("slug", slug).eq("status", "active").maybeSingle();
  if (error) throw new Error(`Product could not be loaded: ${error.message}`);
  return data ? mapProduct(data) : null;
}

export function isDemoMode() { return !configured(); }

export function isLaunchEnabled() {
  return configured() && Boolean(process.env.SUPABASE_SERVICE_ROLE_KEY) && process.env.STORE_LAUNCH_ENABLED === "true" && process.env.STORE_POLICIES_APPROVED === "true";
}
