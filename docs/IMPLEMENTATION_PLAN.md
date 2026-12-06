# Toyque — Phase 4 Implementation Plan (Epics & User Stories)

This plan translates the approved [AUDIT_REPORT.md](file:///c:/Users/dhine/OneDrive/Documents/Touque/toyque/docs/AUDIT_REPORT.md) and the **Toyque** rebranding directive (removing all **Ruha Aura** / **Aazhi** / tailoring boilerplate references) into structured Epics and User Stories.

---

## Epic 1: Complete Toyque Rebrand & Legacy Boilerplate Removal
* **Story 1.1: Purge Ruha Aura & Aazhi Branding Across App, Services, & Components**
  - Rename `src/components/billing/ruha-aura-bill.tsx` → `src/components/billing/toyque-bill.tsx` (`ToyqueBill` component), update all imports (`orders/[id]/invoice/page.tsx`, `order-invoice/[orderNumber]/page.tsx`).
  - Remove `src/components/reports/tailor-performance-table.tsx` (or rename/clean if unused) and clean all `"Ruha Aura"`, `"ruhaaura"`, `"Aazhi"`, `"couture"`, `"bridal"`, `"blouse"`, `"tailor"` strings across `src/`, `prisma/`, `scripts/`, `tests/`, `.env.example`, and `docs/`.
  - Update `src/app/robots.ts` to remove legacy tailoring routes (`/leads`, `/production`, `/quotations`, `/measurements`, `/deliveries`) and disallow actual Toyque internal routes (`/barcode-labels`, `/scan-to-pack`, `/pos`, `/returns`).
  - Update `src/lib/constants.ts` and numbering prefixes (`TQ-ORD-`, `TQ-PAY-`, `TQ-RET-`, `TQ-REF-`) while maintaining backward compatibility for existing `RA-` order lookups.

## Epic 2: Security Hardening, Rate Limiting & RBAC Alignment
* **Story 2.1: Persistent/Shared Rate Limiting & API Enforcement**
  - Add `RateLimitBucket` model (or atomic upsert) to `prisma/schema.prisma` with fallback in-memory map for unit tests, and enforce `checkRateLimit` on:
    - Staff/Customer login (`5 attempts / 15m` per IP + email)
    - `POST /api/storefront/order` (`10 req / min` per IP)
    - `GET /api/storefront/track` (`15 req / min` per IP)
    - `GET /api/storefront/search` (`30 req / min` per IP)
    - `POST /api/upload` (`10 uploads / hour` per staff user)
* **Story 2.2: Server-Side Checkout Validation & Consent Compliance**
  - Create strict Zod schema for `POST /api/storefront/order` (`src/lib/validations/storefront.ts`).
  - Reject or ignore any client-supplied `discountAmount`; compute discounts strictly server-side from validated `couponCode`.
  - Pass explicit `transactionalOptIn` and `marketingOptIn` boolean checkboxes (both **unchecked by default**) from `checkout/page.tsx` and default omitted flags to `false` in `createStorefrontOrder()`.
  - Fix `trackOrderDualKey` vs `/track-order` UI mismatch (align label/placeholder to 10-digit phone number or support email+order lookup safely).
* **Story 2.3: Upload Magic-Byte Validation & RBAC Alignment**
  - Inspect binary magic bytes (`FF D8 FF` JPEG, `89 50 4E 47` PNG, `RIFF....WEBP` WebP) in `/api/upload` and enforce 5 MB max file size.
  - Align `DEFAULT_ROLE_PERMISSIONS` in `src/lib/permissions.ts` with `docs/SECURITY.md` (`PAYMENTS_REFUND`, `REPORTS_VIEW`, `CUSTOMERS_EXPORT` restricted to `OWNER`).
  - Enforce mandatory HMAC verification on WhatsApp & Instagram webhooks when configured, and add `/barcode-labels` & `/notifications` to `internalRoutePrefixes` in `src/lib/auth.config.ts`.

## Epic 3: Database Schema Expansion & Toy-Specific Capabilities
* **Story 3.1: Prisma Schema Migration for E-Commerce & Toy Features**
  - Add to `Product`: `brand`, `safetyWarnings`, `certifications`, `isStem` (Boolean), `developmentalSkills` (`String[]`), `hsnCode`, `gstRate` (`Decimal`).
  - Add to `Order`: `reservedUntil` (`DateTime?`), `couponCode` (`String?`), `taxAmount` (`Decimal`), `giftWrap` (`Boolean`), `giftMessage` (`String?`).
  - Add models: `Coupon`, `ProductReview` (with `isVerifiedPurchase`, `status: PENDING | APPROVED | REJECTED`), `WishlistItem` (DB-persisted for logged-in customers).
* **Story 3.2: Toy Storefront Metadata, Filters, Sorting & Gift Finder**
  - Fix `getStorefrontProducts` sorting (`price_asc`, `price_desc`, `popular` by order count) across the full result set, not just the current page.
  - Add Brand, STEM, and Developmental Skill filters to `CatalogFilterBar` and `/shop`.
  - Display Toy Safety warnings, BIS/non-toxic certifications, and developmental badges on `ProductDetailView`.
  - Build interactive `/gift-finder` page (filter by Age + Budget + Interest/Skill).

## Epic 4: Coupons, Reviews, GST & Wishlist Persistence
* **Story 4.1: Coupon & Discount Engine**
  - `src/services/coupon.service.ts` + `src/actions/coupon.actions.ts`: `validateCoupon(code, subtotal)` and admin CRUD (`/settings` or `/coupons` tab).
  - Add promo code input & live server-validated discount preview in `checkout/page.tsx`.
* **Story 4.2: Customer Reviews & Ratings**
  - `src/services/review.service.ts` + `src/actions/review.actions.ts`: submit verified/authenticated review, admin moderation queue, aggregate rating calculation.
  - Render ratings & reviews tab on `ProductDetailView` and `AggregateRating` in JSON-LD.
* **Story 4.3: GST Tax Breakdown & DB-Synced Wishlist**
  - Server-side GST calculation (`taxAmount` / CGST+SGST vs IGST) in `createStorefrontOrder` and `ToyqueBill` invoice.
  - Sync `WishlistContext` with DB (`WishlistItem`) when user is authenticated.

## Epic 5: Live Payment Gateway, Reservation Expiry & Self-Service Account
* **Story 5.1: Payment Gateway Integration & `/api/webhooks/payment`**
  - Implement `src/app/api/webhooks/payment/route.ts` with raw-body HMAC verification, calling `processPaymentWebhook()` in `payment.service.ts`.
  - Integrate Razorpay/Cashfree-compatible payment intent & checkout modal/redirect flow in `checkout/page.tsx` + payment failure retry UI.
  - Schedule `RESERVATION_EXPIRY` outbox job (15m TTL) in `createOrder()` for online `PENDING_PAYMENT` orders and set `Order.reservedUntil`.
* **Story 5.2: Customer Self-Service Order Cancellation & Return Requests**
  - Add `cancelCustomerOrderAction` (for `PENDING_PAYMENT` / `CONFIRMED` orders, releasing stock atomically) and `requestCustomerReturnAction` (for `DELIVERED` orders, creating `Return` in `REQUESTED` status) in `/account`.
  - Add real `whatsAppAdapter` dispatch in `src/workers/outbox.worker.ts` (instead of simulated comment) when `WHATSAPP_ENABLED="true"`.

## Epic 6: SEO, Analytics & Final Verification
* **Story 6.1: SEO & Analytics Polish**
  - Add `alternates.canonical` on `/product/[id]` and `/shop`, use slugs in `sitemap.ts`, add optional GA4 (`NEXT_PUBLIC_GA_ID`) script in `layout.tsx`.
  - Add Recently Viewed products (`localStorage`) on `ProductDetailView`.
* **Story 6.2: Complete QA & Validation Suite**
  - Update existing tests for Toyque naming and add unit/integration tests for Coupons, Reviews, Rate Limiting, Checkout Validation, and Payment Webhooks.
  - Run `npm run lint`, `npx tsc --noEmit`, `npm run test`, `npm run build`, and Playwright E2E tests.
