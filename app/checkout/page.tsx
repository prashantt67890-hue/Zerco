import type { Metadata } from "next";
import { CheckoutForm } from "@/components/checkout-form";
export const metadata: Metadata = { title: "Checkout", robots: { index: false, follow: false } };
export default function CheckoutPage() {
  const storeConfigured = Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY &&
    process.env.SUPABASE_SERVICE_ROLE_KEY && process.env.STORE_LAUNCH_ENABLED === "true" &&
    process.env.STORE_POLICIES_APPROVED === "true"
  );
  const hasOnlinePayment = Boolean(process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET);
  const codEnabled = process.env.STORE_COD_ENABLED === "true";
  return <section className="section-block checkout-page"><div className="checkout-heading"><span className="eyebrow">ZERCO / SECURE CHECKOUT</span><h1>Complete your<br /><em>selection.</em></h1></div><CheckoutForm storeConfigured={storeConfigured} hasOnlinePayment={hasOnlinePayment} codEnabled={codEnabled} /></section>;
}
