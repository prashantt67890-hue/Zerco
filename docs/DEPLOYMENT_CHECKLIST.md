# ZERCO production deployment checklist

Use this checklist only after the code has been installed and the SQL migration has been applied to a **separate test project**. Keep the current launch flags disabled until every applicable item has been verified.

## Platform and ownership

- [ ] A legally eligible adult business owner is responsible for the business, merchant accounts, hosting/domain billing and administrator identity.
- [ ] Node 22+ full-stack hosting selected (not GitHub Pages).
- [ ] Production HTTPS domain configured and `NEXT_PUBLIC_SITE_URL` matches the origin exactly.
- [ ] Environment variables set in hosting configuration, not committed to Git.
- [ ] Service-role key is server-only and access restricted.
- [ ] Owner account uses a strong unique password and MFA where supported.

## Database and authentication

- [ ] SQL migration applied successfully to a staging database.
- [ ] Ten seeded categories are present and visible.
- [ ] RLS tested for anonymous, customer and admin roles.
- [ ] Customer signup, email confirmation, login, sign-out and password recovery verified.
- [ ] Owner account created and admin role assigned directly in SQL by the authorised owner.
- [ ] Customers cannot elevate their own role or read another customer's records.
- [ ] Product-image bucket upload/read/delete policies verified.

## Catalogue and fulfilment

- [ ] All eight preview products, sample prices, demo SKUs and placeholder quantities replaced.
- [ ] Product copy, fabric, fit, care, size chart, discounts, colour/size variants and all stock counts independently checked.
- [ ] Every image is ZERCO-owned or licensed for commercial use and correctly cropped/compressed.
- [ ] CSV import tested with valid, invalid, duplicate-SKU, duplicate-variant and large-batch data; rollback verified.
- [ ] Concurrent stock reservation and low/zero-stock variants tested.
- [ ] Shipping rates, thresholds and tax logic reviewed and configured.
- [ ] PIN-code serviceability and carrier process integrated or manually documented.
- [ ] Returns, exchanges, cancellations and refund policies approved and published.
- [ ] Customer support email, contact details and service hours published.

## Payments and legal

- [ ] Eligible adult/legal business owner completed payment-provider onboarding and account verification.
- [ ] Razorpay sandbox tests completed for success, failure, retry, duplicate callbacks, late callbacks and abandoned orders.
- [ ] Browser payment signature and raw webhook signature checks verified against genuine provider events.
- [ ] Captured-payment-after-cancellation manual-review scenario tested.
- [ ] Refund, reconciliation and reservation-expiry procedures implemented and tested.
- [ ] COD enabled only after PIN coverage, delivery partner/cash collection and cancellation process approval.
- [ ] Accurate seller information, privacy notice, terms, shipping and returns policies reviewed and published.
- [ ] Newsletter stays disabled until provider, consent capture, unsubscribe and delivery workflows are implemented and tested.

## Security and operations

- [ ] Rate limiting / abuse controls installed.
- [ ] CSP tested with all required payment, auth and storage scripts.
- [ ] File upload limits, content checks and image processing verified.
- [ ] Backups configured and restore drill completed.
- [ ] Error monitoring, webhook failure alerts and uptime alerting configured.
- [ ] Admin permissions and activity logs reviewed.
- [ ] No secrets, local env files or credentials committed to Git.

## Release and measurement

- [ ] `npm run check:project` passes.
- [ ] `npm run lint` passes.
- [ ] `npm run typecheck` passes.
- [ ] `npm run build` passes.
- [ ] E2E purchase, account, catalogue and admin flows pass in staging.
- [ ] Mobile layouts, keyboard navigation and screen-reader flows checked.
- [ ] Lighthouse and field Core Web Vitals measured on the deployed site.
- [ ] Search Console property verified and sitemap submitted.
- [ ] `STORE_LAUNCH_ENABLED=true`, `STORE_POLICIES_APPROVED=true`, `STORE_COD_ENABLED=true` and `NEWSLETTER_ENABLED=true` enabled only where each workflow is actually ready; do not turn on unrelated flags together by default.
