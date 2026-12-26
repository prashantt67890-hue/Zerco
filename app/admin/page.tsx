import type { Metadata } from "next";
import Link from "next/link";
import { adminAccess } from "@/lib/auth";
import { adminSupabase } from "@/lib/supabase/admin";
import { AdminConsole } from "@/components/admin-console";
export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Owner dashboard", robots: { index: false, follow: false } };

export default async function AdminPage() {
  const access = await adminAccess();
  if (!access.ok) return <section className="section-block admin-gate"><span className="eyebrow">ZERCO / RESTRICTED AREA</span><h1>Owner <em>access.</em></h1><p>{access.status === 401 ? "Sign in with the owner account to continue." : access.message}</p><Link href="/login" className="button button-dark">SIGN IN ↗</Link><p className="admin-gate-note">There is no public administrator registration. An existing project owner must assign the admin role directly in the database.</p></section>;
  const supabase = adminSupabase();
  const [{ data: categories }, { data: products }, { data: orders }, { data: variants }] = await Promise.all([
    supabase.from("categories").select("id,name,slug").order("position"),
    supabase.from("products").select("id,name,slug,price_paise,status,category_id").order("created_at", { ascending: false }).limit(500),
    supabase.from("orders").select("id,order_number,customer_name,email,status,payment_status,total_paise,created_at,tracking_number,carrier,tracking_url").order("created_at", { ascending: false }).limit(100),
    supabase.from("product_variants").select("id,product_id,sku,size,color,stock_quantity,is_active").eq("is_active", true).order("sku").limit(1000)
  ]);
  const gross = (orders ?? []).filter((order) => order.payment_status === "paid").reduce((sum, order) => sum + order.total_paise, 0);
  return <section className="section-block admin-page"><div className="admin-page-heading"><div><span className="eyebrow">ZERCO / PRIVATE MANAGEMENT</span><h1>Owner <em>console.</em></h1></div><span className="admin-secure-label">● OWNER AUTHENTICATED</span></div><AdminConsole categories={categories ?? []} products={products ?? []} orders={orders ?? []} variants={variants ?? []} metrics={{ gross, orderCount: orders?.length ?? 0, lowStock: variants?.filter((variant) => variant.stock_quantity < 5).length ?? 0 }} /></section>;
}
