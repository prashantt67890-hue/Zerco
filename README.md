# ZERCO — Wear Your Identity

A Next.js commerce starter rebuilt around the supplied ZERCO logo and the visual references in `docs/references/`. The visual direction is monochrome editorial streetwear: oversized display typography, restrained neutral colour, large product imagery, clean product-detail columns, and a mobile-first layout.

> **Status: development starter / not production-ready.** This project has not been deployed, connected to a live Supabase project, or tested against a payment-provider account. Checkout is disabled by default. Demo product names, prices, variants, availability and remote sample photographs are placeholders. Do not accept orders until the launch checklist is complete.

## Stack

- Next.js 16.5.3 App Router
- React 19.3.1 and TypeScript
- Supabase Auth, PostgreSQL, Row Level Security and Storage
- Razorpay Node SDK integration scaffolding (server-side order creation, payment fetch/signature verification and signed webhook handling)
- Zod request validation and Papa Parse CSV handling

Node.js **22.2 or newer** is required by this package configuration. Use a current supported Node 22 release or newer.

## What is included

- Responsive editorial homepage, ten category cards, new-arrival and best-seller sections, campaign/story section and a pre-launch newsletter capture form (email delivery is not connected).
- Shop search, category/size/colour/availability/price filters and sorting.
- Product detail gallery, image zoom, variant selection, quantity, wishlist and quick-add/cart flows.
- Browser-persisted cart and wishlist for the preview.
- Customer signup, sign-in, sign-out, password reset and a basic account page with signed-in order history.
- PostgreSQL schema for products, variants, stock movements, carts, cart lines, wishlists, addresses, customer profiles, orders, order lines, payments, coupons, shipments, reviews, store settings, activity and newsletter subscribers.
- RLS policies, private admin role checks and server-side admin routes.
- Owner dashboard with overview, product creation/publication/archive, variant creation and stock adjustment, order status/tracking fields, and CSV import.
- Server-side checkout order creation with stock locking, price revalidation, inventory reservation, order idempotency, COD/Razorpay paths and payment verification/webhook scaffolding.
- Product-image upload route with MIME/signature checks; XML sitemap, robots rules, product and breadcrumb structured data, page metadata and security headers.
- Supplied ZERCO logo derivatives in white/black lockup, wordmark and symbol formats.

See `docs/TECHNICAL_AUDIT_AND_STATUS.md` for the original-site audit, implemented scope, limitations and validation record.

## 1. Install and run locally

```bash
cp .env.example .env.local
npm install
npm run dev
```

Open `http://localhost:3000`.

Before configuring Supabase, the store runs in a visual demo mode with eight sample product records. The site displays a pre-launch notice; server checkout endpoints remain disabled. Do not treat the demo stock or prices as real offers.

## 2. Configure Supabase

1. Create a Supabase project for the store.
2. Copy the Project URL and anon/publishable key into `.env.local` as `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY`.
3. Copy the service-role key into `SUPABASE_SERVICE_ROLE_KEY`. This key is server-only and must never be added to client code, committed, or prefixed with `NEXT_PUBLIC_`.
4. Apply `supabase/migrations/001_initial_schema.sql` in the Supabase SQL Editor or through the Supabase CLI. This creates the tables, RLS policies, ten starter categories, storage bucket and transactional stock/order functions.
5. In Supabase Auth, set the production Site URL and allow the deployed origin plus the `/reset-password` redirect URL.
6. Create the owner account through the regular account sign-up screen, confirm the email, then promote that exact user directly in the SQL editor. Replace the placeholder email first:

```sql
update public.profiles
set role = 'admin'
where id = (
  select id from auth.users
  where lower(email) = lower('OWNER_EMAIL@example.com')
);
```

There is no public admin-registration route. Keep the admin role private and review access regularly. The owner account, domain/hosting billing, business registration and payment merchant relationship must be managed by an adult who is legally eligible to accept those responsibilities. If the person building the site is under 18, a parent/guardian or eligible adult business owner must handle those steps; do not bypass provider age or identity rules.

## 3. Load verified catalogue data

Download `/product-import-template.csv` from the store or use `public/product-import-template.csv` in this repository.

- One CSV row represents one size/colour variant.
- `price_paise` and `compare_at_paise` are integer paise values. Example: `89900` means ₹899.00.
- The `category_slug` must match a seeded category slug.
- SKUs and product/size/colour combinations must be unique.
- Use the same product-level name, slug, category, price and description on every variant row for that product.
- Image URLs must use HTTPS. You can also upload images in the admin UI after signing in.
- Imports are atomic and create/update **draft products only**. A maximum of 500 distinct products and 5,000 variant rows can be submitted in one CSV batch.
- The example CSV is a template only. Replace all sample data and `example.com` image URLs before importing.

After import, sign in at `/admin`, check the product record, image(s), category, variants and stock, and publish only after verifying every field. The current dashboard is an initial owner console; it is not a full ERP or complete visual content-management system.

## 4. Configure payment and checkout

The payment code is a starting integration and must be verified in the provider's sandbox before live use.

Add the server-only values to `.env.local`:

```dotenv
RAZORPAY_KEY_ID=rzp_test_...
RAZORPAY_KEY_SECRET=...
RAZORPAY_WEBHOOK_SECRET=...
```

Configure the provider webhook to call:

`https://YOUR_DOMAIN/api/payment/webhook`

Subscribe it to the payment events handled by the route (`payment.captured` and `payment.failed`). Use the webhook signing secret from the provider dashboard. Test success, failure, duplicate callback, delayed callback and abandoned checkout scenarios before enabling online payments.

**Merchant onboarding, KYC, settlement-bank setup and payment-account approval must be completed by an eligible adult/legal business owner.** The code does not create a merchant account or approve the store for payment processing.

COD is off by default. Set `STORE_COD_ENABLED=true` only after the owner has confirmed PIN-code coverage, order confirmation, fulfilment capacity, cancellation and return handling. PIN-code serviceability and carrier APIs are not connected in this starter.

## 5. Configure the launch gate

Leave these values false during development:

```dotenv
STORE_LAUNCH_ENABLED=false
STORE_POLICIES_APPROVED=false
STORE_COD_ENABLED=false
NEWSLETTER_ENABLED=false
```

Set `NEXT_PUBLIC_SITE_URL` to the real HTTPS domain, without a trailing slash. Change the launch flags only after all of the following have been completed and tested: verified product data, real inventory, seller/contact details, reviewed shipping/returns/privacy/terms pages, taxes/pricing, payment provider approval, shipping process, support workflow, monitoring, backups, and deployment checks.

`STORE_POLICIES_APPROVED=true` is an explicit operator assertion. It does not mean the included placeholder policy pages are legally reviewed; replace those pages first. The pre-launch setting blocks checkout APIs and applies no-index/disallow behaviour.

## 6. Deploy

Use a full-stack Node hosting platform such as Vercel. Connect the Git repository, set the project root, use Node 22+, configure the production environment variables, deploy the SQL migration to Supabase, then verify the production domain and auth redirect URLs.

**GitHub Pages cannot run this application as a full-stack store.** It can host a static export only; it cannot host Next.js server routes, Supabase service-role operations, secure payment verification or the database. The existing GitHub Pages site remains unchanged until the new application is deployed to a compatible host and the repository/hosting configuration is updated.

## 7. Commands

```bash
npm run dev          # local development server
npm run check:project # dependency-free structural validation
npm run lint      # ESLint
npm run typecheck # TypeScript checker
npm run build     # production build
npm run start     # serve the production build
```

Run `npm run check:project` for the dependency-free structural check, then run the full checks after `npm install`. This packaged environment did not have dependency packages cached and could not access the package registry, so dependency installation, ESLint, full typechecking and the production build were **not** completed as part of this handoff.

## 8. Brand files and references

- Official logo-derived files: `public/zerco-lockup-*.png`, `public/zerco-wordmark-*.png`, `public/zerco-symbol-*.png`.
- Uploaded source references: `docs/references/`.
- Replace the demo campaign/product image URLs with ZERCO-owned or appropriately licensed production photography before launch. The sample listing data and sample photo choices are not a final merchandise catalogue.

## Important

This is the full source starter and schema foundation, not a deployed or independently security-certified production store. Review the documented outstanding work before collecting customer data or accepting payments.
