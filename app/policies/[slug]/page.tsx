import type { Metadata } from "next";
import Link from "next/link";

const pages: Record<string, { title: string; text: string[] }> = {
  shipping: { title: "Shipping information", text: ["Shipping thresholds, serviceable PIN codes, delivery estimates, carrier selection and dispatch timelines must be confirmed by the store owner before launch.", "The current storefront preview displays complimentary shipping above ₹1,999, inherited from the existing prototype. Confirm this commercial policy and configure it in the live store before taking orders."] },
  returns: { title: "Returns & exchanges", text: ["The return window, eligible product conditions, exchange process, refund timelines and return-shipping responsibility have not yet been supplied by the store owner.", "Do not publish or accept orders until a complete, legally reviewed returns policy is added here and made consistent with your checkout and customer-care process."] },
  privacy: { title: "Privacy policy", text: ["A complete privacy notice must identify the business operator, data collected, purposes, processors, retention periods, customer rights and contact details.", "This starter does not invent legal identities or regulatory representations. Replace this placeholder with a reviewed policy before collecting customer information."] },
  contact: { title: "Contact information", text: ["Official customer-care email, phone number, business address and support hours have not yet been supplied.", "The store owner must replace this page with verified contact information before accepting orders. Do not publish invented business details."] },
  terms: { title: "Terms of service", text: ["The store owner must add accurate seller details, product and pricing terms, order acceptance rules, payment terms, liability limits and dispute contact information.", "This placeholder is not a legal agreement and should not be used as a substitute for a reviewed terms-of-service document."] }
};

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  return { title: pages[slug]?.title ?? "Store information", alternates: { canonical: `/policies/${slug}` } };
}

export default async function PolicyPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const page = pages[slug];
  if (!page) return <section className="section-block"><h1>Page not found.</h1><Link href="/">Return home ↗</Link></section>;
  return <section className="section-block policy-page"><span className="eyebrow">ZERCO / CUSTOMER INFORMATION</span><h1>{page.title}</h1>{page.text.map((line) => <p key={line}>{line}</p>)}<Link href="/shop" className="text-arrow">RETURN TO THE COLLECTION ↗</Link></section>;
}
