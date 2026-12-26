import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { createSupabaseServer } from "@/lib/supabase/server";
import { SignOutButton } from "@/components/signout-button";
import { formatINR } from "@/lib/currency";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "My account", robots: { index: false, follow: false } };
export default async function AccountPage() {
  const supabase = await createSupabaseServer();
  if (!supabase) return <section className="section-block account-page"><h1>Your <em>account.</em></h1><p>Connect the store database to enable account and order history.</p><Link href="/login" className="button button-dark">SIGN IN</Link></section>;
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const [{ data: profile }, { data: orders }, { data: wishlist }] = await Promise.all([
    supabase.from("profiles").select("full_name,phone,role").eq("id", user.id).maybeSingle(),
    supabase.from("orders").select("id,order_number,status,payment_status,total_paise,created_at,tracking_number,tracking_url,carrier").eq("customer_id", user.id).order("created_at", { ascending: false }).limit(30),
    supabase.from("wishlists").select("id,product_id,created_at").eq("customer_id", user.id).order("created_at", { ascending: false }).limit(50)
  ]);
  return <section className="section-block account-page"><div className="account-heading"><div><span className="eyebrow">ZERCO / ACCOUNT</span><h1>Welcome back,<br /><em>{profile?.full_name || user.email?.split("@")[0] || "there"}.</em></h1></div><SignOutButton /></div><div className="account-grid"><div className="account-panel"><span className="eyebrow">ORDER HISTORY</span><h2>Your orders</h2>{orders?.length ? orders.map((order) => <article className="account-order" key={order.id}><div><strong>{order.order_number}</strong><small>{new Date(order.created_at).toLocaleDateString("en-IN")}</small></div><span>{order.status.replaceAll("_", " ")}{order.tracking_number ? ` · ${order.tracking_number}` : ""}</span><strong>{formatINR(order.total_paise)}</strong>{order.tracking_url && <a className="text-link account-tracking" href={order.tracking_url} target="_blank" rel="noreferrer">TRACK SHIPMENT ↗</a>}</article>) : <p className="sub">Your confirmed orders will appear here.</p>}</div><div className="account-panel"><span className="eyebrow">SAVED PIECES</span><h2>Your wishlist</h2><p>{wishlist?.length ?? 0} saved catalogue entries.</p><p className="sub">Saved pieces on this device can be browsed from the heart icon. Sign-in sync for guest wishlists is not enabled in this starter.</p><Link href="/shop" className="text-arrow">EXPLORE THE COLLECTION ↗</Link></div></div></section>;
}
