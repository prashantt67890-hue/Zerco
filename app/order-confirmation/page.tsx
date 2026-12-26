import type { Metadata } from "next";
import Link from "next/link";
export const metadata: Metadata = { title: "Order received", robots: { index: false, follow: false } };
type SearchParams = Promise<{ order?: string; status?: string }>;
export default async function OrderConfirmationPage({ searchParams }: { searchParams: SearchParams }) {
  const { order, status } = await searchParams;
  const manualReview = status === "review";
  return <section className="section-block confirmation-page">
    <span className="eyebrow">ZERCO / {manualReview ? "PAYMENT REVIEW" : "ORDER RECEIVED"}</span>
    <div className="confirmation-mark">{manualReview ? "!" : "✓"}</div>
    <h1>{manualReview ? <>Payment<br /><em>received.</em></> : <>Thank you.<br /><em>It’s in motion.</em></>}</h1>
    <p>{manualReview
      ? `The payment was captured, but this order had already been cancelled. Do not place the order again. Keep your payment reference${order ? ` and order ${order}` : ""} and contact the store owner for immediate reconciliation.`
      : `Your order request has been recorded${order ? ` under reference ${order}` : ""}. The store owner will process it according to the configured fulfilment workflow. Keep this reference for any enquiry.`}</p>
    <div className="confirmation-actions"><Link href="/shop" className="button button-dark">CONTINUE EXPLORING ↗</Link><Link href="/account" className="text-arrow">VIEW YOUR ACCOUNT</Link></div>
    <small>{manualReview ? "Do not submit a duplicate order. The store owner must reconcile payment and fulfilment." : "Keep your order reference for any customer-care enquiry."}</small>
  </section>;
}
