# ZERCO — Technical audit and implementation status

**Audit / handoff date:** 26 December 2026  
**Audited source:** `https://prashantt67890-hue.github.io/Yeye/` and `https://github.com/prashantt67890-hue/Yeye`  
**Scope:** public website/source review, supplied ZERCO brand and design references, and the replacement source project in this archive.

> **Delivery status: source implementation packaged; not deployed or production-ready.** The replacement has not been installed with npm dependencies, run as a browser application, connected to a live database, or tested against a payment provider. The existing GitHub Pages site has not been changed.

## 1. Existing website audit

At the time of inspection, the live GitHub Pages site was a single-page storefront. The public repository exposed one `index.html` file of approximately 108 KB and two commits. The rendered page showed an announcement/header, fashion hero, four category cards, product sections, a bag drawer and footer.

| Area | Observed in original source | Why it needed redevelopment |
|---|---|---|
| Application structure | One large HTML file with embedded CSS and JavaScript | Poor separation of presentation, data and behaviour; harder to maintain as the catalogue grows |
| Catalogue | Eight hardcoded sample product objects | No database-backed product source, bulk catalogue management or authoritative variants/stock |
| Cart | JavaScript state held in memory | No durable cart across reloads; no server-side price/stock revalidation |
| Wishlist | Preview/toast interaction rather than durable saved state | No actual saved list or account sync |
| Search | Simple client-side product matching | No structured combination of SKU, category, colour, size, fabric, stock and price filters |
| Checkout | Explicit preview-only presentation | No server order creation, payment verification, inventory reservation or real order lifecycle |
| Customer accounts | Not present in the inspected storefront/source | No registration, login, recovery or order history |
| Admin | Not present in the inspected storefront/source | Catalogue and orders would require code changes |
| Backend/database | No backend or database connection found in inspected repository | No authoritative prices, stock, customer records, payments or orders |
| SEO/accessibility/performance | Single-page source; no measured technical audit report available | Metadata, semantic interaction patterns, crawl controls and real performance measurements needed separate work |

A visible button in the original storefront was not treated as evidence that the underlying commerce operation worked. In particular, the original checkout was a preview, not a payment/order system.

## 2. Brand and visual direction used

The supplied ZERCO logo is the source for the wordmark, symbol and full lockup derivatives. The supplied editorial screenshot informed the grayscale fashion-campaign composition and oversized typographic treatment. The supplied product-page screenshot informed the image-gallery/details-column arrangement. Copies of the supplied references are kept in `docs/references/`.

The replacement uses chalk/off-white surfaces, black/charcoal type, editorial display typography, compact monospaced labels, generous whitespace and selective dark campaign panels. Responsive layouts are authored for desktop and mobile. No invented customer reviews, ratings or business credentials are included.

The remote Unsplash images and eight catalogue records are **visual development placeholders**, not confirmed ZERCO product photography or actual merchandise. Replace them with owned or commercially cleared assets and accurate product data before publication.

## 3. Replacement implementation included in this archive

| Area | Included in source | Current limitation |
|---|---|---|
| Storefront | Editorial homepage, announcement, responsive header, mobile menu, search overlay, ten category links, new-arrival and best-seller sections, campaign/story area, footer | Campaign and category photography are sample remote images; editorial/content management is not yet owner-editable |
| Catalogue | Supabase-backed product/variant reads; preview catalogue; search; category, size, colour, stock and price filters; sort; 24-item client pagination | The demo has eight sample products; server-side pagination/faceted search is not implemented for a very large live catalogue |
| Product pages | Gallery, zoom overlay, variant selection, stock display, quantity, add-to-bag, buy-now, wishlist, details/care/fit/size-chart areas, related products and Product/Breadcrumb JSON-LD | No verified ZERCO size measurements, production photos or final specifications have been supplied |
| Cart | Add/remove/update, quick add, drawer, cart route and browser persistence | Browser cart is not synchronised across devices or stored in database carts; checkout revalidates every variant and price on the server |
| Wishlist | Browser-persisted saved items and wishlist route | Database table exists, but customer-account sync and guest-to-account merge are not implemented |
| Customer accounts | Supabase signup, login, logout, password recovery and basic order history | Address book, profile editing, customer order detail/retry flows and wishlist sync remain incomplete |
| Database | PostgreSQL schema, constraints, indexes, RLS policies, profile trigger, storage bucket, inventory/order/payment functions | Migration has not been applied or tested against a real Supabase project |
| Admin | Private server-authorised route; overview; product create/publish/unpublish/archive; variant create; inventory adjustment; image upload; CSV import; order status and manual tracking fields | No full product edit/duplicate UI, category editor, coupon UI, returns/refund console, customer CRM, homepage editor, complete report/export suite or shipment integration |
| Orders | Server-side order RPC; DB price recheck; row-locked stock reservation; item snapshots; idempotency; COD and Razorpay order creation paths | Delivery PIN validation, tax engine, carrier/shipping API, notifications, cancellation/expiry reconciliation job and refund workflow are not connected |
| Payments | Razorpay server-side order creation, checkout signature check, provider payment fetch, raw-body webhook signature verification, idempotent captured-payment reconciliation | No merchant account, credentials, sandbox transaction, live payment, refund or provider webhook test has been performed |
| Newsletter | Consent-required capture UI and server-side subscriber table write behind explicit flags | No mailing provider, double-opt-in email, unsubscribe endpoint or delivery workflow; keep `NEWSLETTER_ENABLED=false` |
| SEO | Route metadata, canonicals for home/shop/product/policy pages, product and breadcrumb structured data, robots and sitemap routes | Organisation/WebSite schema, dedicated indexable category landing pages, Search Console setup and validation remain outstanding |
| Security baseline | Role checks, RLS, server-only service role, same-origin checks on mutating endpoints, Zod validation, upload size/type/signature checks and basic security headers | No production rate limiter/WAF, CSP, external penetration test, threat model, re-encoding/metadata stripping, or recovery drill is included |
| Accessibility | Semantic structure, visible focus styles, skip link, labelled controls, keyboard-operable menus/dialogs, reduced-motion CSS rules | No formal WCAG audit or screen-reader test has been run |

### Database structures

The migration creates tables for profiles/roles, categories, products, product images, variants, inventory movements, carts, cart items, wishlists, addresses, orders, order items, payments, coupons, shipments, reviews, store settings, activity logs and newsletter subscribers. It seeds ten requested categories, including oversized T-shirts.

Important functions in the migration:

- `zerco_place_order`: obtains current database prices, locks chosen variants, checks available stock, reserves inventory, snapshots order lines, and calculates the current fixed shipping rule.
- `zerco_cancel_unpaid_order`: cancels an unpaid order and returns reserved quantities to stock with inventory movement records.
- `zerco_mark_payment_captured`: row-locks an order, validates the gateway amount, records capture idempotently and flags a captured payment after an order cancellation for manual reconciliation.
- `zerco_bulk_import_products`: imports a batch of products/variants/images atomically and leaves product records unpublished as drafts.
- `zerco_adjust_inventory`: serialises owner stock changes against checkout reservations and records movement history.

The migration is source code only. It has not been run against PostgreSQL/Supabase in this environment.

## 4. Outstanding work before launch

1. **Real merchandise:** replace demo products, prices, SKUs, sample variant quantities, fabric/care/fit copy and sample remote photos with verified inventory and ZERCO-owned/licensed photography.
2. **Full catalogue administration:** add product editing/duplication, variant edit/deactivation, category CRUD/reordering, product SEO fields, catalogue export and advanced import reporting.
3. **Customer state:** persist carts and wishlists, merge guest carts, add address CRUD/profile editing, order detail and payment retry views, and implement verified order status notifications.
4. **Content and care:** add verified customer reviews and moderation, policy/legal copy, support contact, service hours, social links and an owner-controlled home/collection editor.
5. **Payments and expiry:** complete merchant setup, test the entire Razorpay sandbox lifecycle, handle refunds, and create a scheduled reconciliation/expiry process for abandoned reservations. Failed payment callbacks intentionally do not immediately release stock because the same gateway order may still be retried.
6. **Fulfilment/commercial rules:** add PIN-code serviceability, carrier integration, shipment labels/events, taxes, configurable shipping rates, COD coverage, cancellations, returns, refunds, delivery estimates and customer communications.
7. **Legal/business:** replace all placeholder policy pages with accurate seller identity/contact details and reviewed privacy, terms, shipping and returns notices. `STORE_POLICIES_APPROVED=true` is only an operator gate; it is not legal approval.
8. **Security operations:** add application-level rate limits, tested CSP, image re-encoding and metadata stripping, log monitoring, backups, restore drills and an independent security review.
9. **SEO/analytics:** validate all live canonicals and schema, add verified organisation/site markup, create category landing routes where useful, configure Search Console and submit the sitemap.
10. **Performance/accessibility:** test mobile and desktop Lighthouse, collect field Core Web Vitals, inspect image delivery/font loading, and conduct keyboard and screen-reader testing. No LCP/INP/CLS or Lighthouse result has been measured here.
11. **QA:** add automated tests for account recovery, filters, variants, checkout, stock concurrency, COD, successful/failed/retried payments, duplicate/out-of-order webhooks, admin access, imports and responsive breakpoints.

## 5. Safeguards already present in source

- Checkout endpoints are gated by Supabase configuration plus `STORE_LAUNCH_ENABLED=true` and `STORE_POLICIES_APPROVED=true`.
- COD is additionally gated by `STORE_COD_ENABLED=true`; it is false in `.env.example`.
- Prices and stock are recalculated from the database inside the order transaction; client-sent prices are ignored.
- Payment verification checks the provider signature and fetches the provider-side payment before marking it paid.
- Captured payments are reconciled under a database row lock. If a late capture arrives after cancellation, the order remains cancelled and a manual-review activity record is created.
- Image upload restricts size/type and checks file signatures. This does not replace server-side image re-encoding/metadata stripping.
- Public admin registration is absent. The adult/legal business owner must create/confirm the owner account and assign the admin role directly.
- The service-role credential is only referenced by server-side modules. `.env.example` contains placeholders, not real credentials.
- Preview product identifiers are not database UUIDs and cannot create real orders. Launch flags remain disabled.

## 6. Validation record for this handoff

| Check | Result | Detail |
|---|---|---|
| Existing public site/source inspection | Completed | Live page and public repository inspected; single HTML storefront, eight hardcoded sample products and preview-only commerce controls observed |
| Uploaded references | Completed | All three uploaded files inspected and copied into `docs/references/`; supplied logo was used to derive black/white transparent assets |
| Project structure validation | Passed | `node scripts/validate-project.mjs`: required paths found, application files scanned, launch flags disabled, no server-only secret references found in client modules |
| TypeScript/TSX syntax parse | Passed | 54 `.ts`/`.tsx` files parsed with zero syntax diagnostics; this is a syntax parse, not full TypeScript typechecking |
| Dependency install | Not completed | Dependencies were not cached and package registry access was unavailable in this execution environment |
| ESLint/full typecheck/Next production build | Not completed | External packages and their type declarations are not installed |
| SQL migration execution | Not completed | No test Supabase/PostgreSQL project was connected |
| Razorpay sandbox/live tests | Not completed | No provider credentials or approved merchant account were supplied |
| Browser/E2E/accessibility/Lighthouse tests | Not completed | No running build/browser test was available; no performance score is claimed |
| GitHub push / hosting deployment | Not completed | No repository write/deployment credentials; existing GitHub Pages project remains unchanged |

This archive is a substantial development starter and source handoff. It must not be described as deployed, production-ready, payment-tested, performance-certified or independently security-certified.
