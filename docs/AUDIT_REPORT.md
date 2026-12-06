# Toyque (Ruha Aura) — Complete E-Commerce Product Audit & Gap Analysis Report

**Audit Date:** 2026-12-06  
**Repository:** `toyque`  
**Scope:** Phase 1 (Codebase Audit), Phase 2 (E-Commerce Feature Gap Analysis A–H), Phase 3 (Prioritized Roadmap & Gap Matrix).  
**Code Modifications:** None (Read-only audit).

---

## 1. Executive Summary & Environment Status

Toyque (referenced internally in `AGENTS.md`, `/docs`, and DB prefixes `RA-ORD-*` / `RA-PAY-*` as **Ruha Aura**) is a modular layered monolith built on **Next.js 16.3.4 (App Router)**, **React 19.2.8**, **Prisma 6.19.3**, **PostgreSQL 16**, and **Auth.js (NextAuth v5 beta.32)**.

It already has a strong operational backbone—specifically **variant-level inventory state machines** (`Available`, `Reserved`, `Allocated`, `ReturnPending`, `DamagedQuarantine`), **deterministic row-level locking (`SELECT ... FOR UPDATE`)**, **multi-channel order ingestion** (Website, Amazon, Meesho, WhatsApp, Instagram, POS), **Scan-to-Pack barcode verification**, **two-step refunds**, and **realized vs. projected contribution profit reporting**.

However, **several critical customer-facing e-commerce, payment, and security flows are incomplete, stubbed, or vulnerable**:
1. **No Live Payment Gateway Integration:** Online checkout (`UPI`/`CARD`) creates a `PENDING_PAYMENT` order and immediately redirects to `/order-confirmation` without collecting payment or invoking a gateway, and `/api/webhooks/payment` does not exist.
2. **Critical Server-Side Pricing Vulnerability:** `POST /api/storefront/order` passes client-supplied `discountAmount` directly into `createStorefrontOrder()` without server-side validation, allowing price manipulation.
3. **Unenforced Rate Limiting:** `src/lib/rate-limiter.ts` is an in-memory `Map` (not shared/persistent) and is **never called** in any API route or Server Action.
4. **Missing Core E-Commerce Conversion Features:** No Coupon/Discount engine, no Customer Reviews & Ratings, no Brand management, no Tax/GST breakdown, no Gift Wrapping / Gift Cards / Loyalty, and no Customer Order Cancellation or Self-Service Return Request flow.
5. **Runtime / Test Verification Status:** In this local checkout, `node_modules` and `.env` are not present, so `vitest`, `tsc`, `eslint`, `next build`, and live runtime execution could not be run during this static audit.

---

## 2. Existing Technology Architecture

| Layer | Technology / Implementation | Evidence / Files |
| :--- | :--- | :--- |
| **Frontend Framework** | Next.js 16.3.4 (App Router), React 19.2.8, TypeScript 5, Tailwind CSS v4, `@base-ui/react`, Framer Motion, Recharts, Lucide | `package.json`, `src/app/**`, `src/components/**` |
| **Backend Architecture** | Modular Layered Monolith: Next.js Server Components, Server Actions (`src/actions/*.ts`), Route Handlers (`src/app/api/**`), Domain Services (`src/services/*.ts`) | `src/services/*.ts`, `src/actions/*.ts` |
| **Database & ORM** | PostgreSQL with Prisma ORM 6.19.3 (`prisma/schema.prisma`, 717 lines, 19 models) | `prisma/schema.prisma`, `prisma/migrations/` |
| **Authentication & RBAC** | Auth.js `5.0.0-beta.32` (JWT strategy, Credentials provider, `bcryptjs`), per-request `token_version` & `is_active` DB check in `getCurrentUser()`, RBAC helpers (`requireAuth`, `requireStaff`, `requireAdmin`, `requireOwner`) | `src/lib/auth.ts`, `src/lib/auth.config.ts`, `src/lib/permissions.ts`, `src/middleware.ts` |
| **Background Worker** | Outbox pattern (`outbox_jobs` table) with `FOR UPDATE SKIP LOCKED` polling worker | `src/workers/outbox.worker.ts`, `scripts/run-outbox-worker.ts`, `ecosystem.config.js` |
| **Storage** | Local filesystem / S3-compatible abstraction | `src/lib/storage/index.ts`, `src/app/api/upload/route.ts` |
| **Testing Stack** | Vitest (`tests/unit/*`, `tests/integration/*`), Playwright (`playwright.config.ts`) | `vitest.config.ts`, `playwright.config.ts`, `tests/` |
| **Deployment** | GitHub Actions (`deploy.yml`), PM2 (`ecosystem.config.js` running `toyque-web` on port 3030 & `toyque-worker`), Vercel config (`vercel.json`) | `.github/workflows/deploy.yml`, `ecosystem.config.js`, `vercel.json` |

---

## 3. Existing Features Inventory & Implementation Status

**Classification Key:**
* **Fully implemented**: End-to-end UI, backend/service, and DB persistence work as intended.
* **Partially implemented**: Core exists, but key sub-features, wiring, or edge cases are missing.
* **UI only / backend missing**: UI exists, but backend integration or persistence is missing/stubbed.
* **Broken**: Implemented with bugs, security flaws, or mismatched contracts.
* **Not implemented**: Absent from schema, backend, and UI.
* **Not applicable**: Out of scope for Toyque finished-goods retail.

### 3.1 Routes & Surfaces
* **Storefront (`src/app/(storefront)`):** `/`, `/shop`, `/collections`, `/product/[id]`, `/cart`, `/checkout`, `/order-confirmation/[orderNumber]`, `/order-invoice/[orderNumber]`, `/track-order`, `/account`, `/account/wishlist`, `/about`, `/contact`, `/privacy-policy`, `/returns-refunds`, `/shipping-policy`, `/terms`.
* **Auth (`src/app/(auth)`):** `/login` (Sign In, Customer Registration, Forgot Password).
* **Admin/ERP (`src/app/(dashboard)`):** `/dashboard`, `/products`, `/products/new`, `/products/[id]`, `/products/[id]/edit`, `/inventory`, `/inventory/new`, `/orders`, `/orders/new`, `/orders/[id]`, `/orders/[id]/invoice`, `/orders/[id]/label`, `/scan-to-pack`, `/pos`, `/returns`, `/payments`, `/payments/[id]/receipt`, `/customers`, `/customers/new`, `/customers/[id]`, `/customers/[id]/edit`, `/inbox`, `/barcode-labels`, `/reports`, `/staff`, `/settings`, `/notifications`.
* **API Routes (`src/app/api`):** `/api/auth/[...nextauth]`, `/api/storefront/order`, `/api/storefront/search`, `/api/storefront/track`, `/api/storefront/newsletter`, `/api/upload`, `/api/webhooks/amazon`, `/api/webhooks/meesho`, `/api/webhooks/whatsapp`, `/api/webhooks/instagram`.

---

## 4. Phase 2 — E-Commerce Feature Gap Analysis (Sections A–H)

### A. Customer-Facing Website
| Capability | Status | Evidence & Findings |
| :--- | :--- | :--- |
| **Homepage** | **Fully implemented** | `src/app/(storefront)/page.tsx`, `hero-banner.tsx`, `category-bubbles.tsx`, `featured-favourites.tsx`, `gift-matrix.tsx`, `brand-story.tsx`, `newsletter-section.tsx`. |
| **Product categories** | **Fully implemented** | `ProductCategory` model, `getStorefrontCategories()`, `/collections`, category filtering in `/shop`. |
| **Product listing (`/shop`)** | **Partially implemented** | Works with pagination, but `price_asc`/`price_desc` sorting in `storefront.service.ts` only sorts the current page slice, and `popular` sort falls back to `newest`. |
| **Product details (`/product/[id]`)** | **Partially implemented** | Rich PDP (`product-detail-view.tsx`) with variant selection, pincode check, WhatsApp concierge, JSON-LD. Missing reviews, safety warnings, brand, and breadcrumbs/canonical URL. |
| **Product images & galleries** | **Fully implemented** | `ProductImage` model, multi-image carousel & thumbnails in `product-detail-view.tsx`. |
| **Product search** | **Fully implemented** | Instant search (`/api/storefront/search`) + `/shop?search=` using `buildProductSearchWhere` and `scoreProductSearchMatch`. |
| **Advanced filters** | **Partially implemented** | Category, age group, price range, and in-stock filters exist in `catalog-filter-bar.tsx`. Missing brand, rating, STEM/educational tags, and material filters. |
| **Sorting** | **Broken** | `price_asc` / `price_desc` sorts in JS *after* DB `skip`/`take` pagination; `popular` sort is unimplemented. |
| **Product variants** | **Fully implemented** | `ProductVariant` with `color`, `sizeOrStyle`, `packCount`, `attributes` JSON, isolated SKU/barcode/stock. |
| **Age-based filtering** | **Fully implemented** | `Product.targetAgeGroup` with `0-2 Years`, `3-5 Years`, `6-8 Years`, `9+ Years` pills in `catalog-filter-bar.tsx`. |
| **Brand filtering** | **Not implemented** | No `brand` field or `Brand` model in `prisma/schema.prisma`. |
| **Wishlist** | **Partially implemented** | Client-side `localStorage` (`wishlist-context` + `/account/wishlist`). Not synced to DB for logged-in users; `wishlist/page.tsx` still has legacy tailoring copy (*"couture garments, bridal blouses, and silks"*) and hardcodes `availableStock: 10`. |
| **Product comparisons** | **Not implemented** | No comparison state, UI, or route. |
| **Recently viewed products** | **Not implemented** | No tracking or UI carousel for recently viewed items. |
| **Related products** | **Fully implemented** | `product/[id]/page.tsx` fetches up to 4 related in-stock products from the same category. |
| **Customer reviews & ratings** | **Not implemented** | No `Review` model in `schema.prisma`, no rating UI, no review submission or moderation. |
| **Mobile responsiveness** | **Fully implemented** | Responsive Tailwind layouts, mobile filter drawer, expandable checkout summary, mobile nav. |

### B. Shopping and Checkout
| Capability | Status | Evidence & Findings |
| :--- | :--- | :--- |
| **Shopping cart** | **Fully implemented** | `cart-context.tsx`, `cart-drawer.tsx`, `/cart` page with quantity controls & free-shipping progress. |
| **Cart persistence** | **Partially implemented** | Persists in `localStorage` on client; not synced to PostgreSQL for cross-device logged-in customers. |
| **Guest checkout** | **Fully implemented** | `/checkout` works without login; creates/matches `Customer` by phone. |
| **Customer checkout** | **Partially implemented** | Pre-fills saved addresses for logged-in users, but `/api/storefront/order` doesn't link `session.user` or validate `whatsappConsent` checkboxes properly. |
| **Address management** | **Fully implemented** | `CustomerAddress` model, `address.actions.ts`, `saved-addresses-manager.tsx`, checkout selector. |
| **Delivery availability & pricing** | **Partially implemented** | `checkPincodeServiceability` in `delivery.actions.ts` + dynamic free-shipping threshold (`free_shipping_threshold`, `standard_shipping_charge`). |
| **Coupon & discount application** | **Broken / Not implemented** | No `Coupon` model or UI input. Worse: `createStorefrontOrder` trusts client-supplied `discountAmount` without server validation! |
| **Tax calculations (GST)** | **Not implemented** | No HSN codes, GST rate fields, or tax line-item breakdown on checkout or invoices. |
| **Multiple payment methods** | **UI only / backend missing** | Checkout shows `UPI`, `CARD`, `COD`. `COD` works end-to-end; `UPI`/`CARD` send a fake `ONLINE-${Date.now()}` reference and never invoke Razorpay/Cashfree/PhonePe. |
| **Payment failure handling** | **Partially implemented** | `payment.service.ts` has `PaymentAttempt` & `processPaymentWebhook` fraud/mismatch logic, but no `/api/webhooks/payment` route or retry UI exists, and `RESERVATION_EXPIRY` is never scheduled on order creation. |
| **Order confirmation** | **Fully implemented** | `/order-confirmation/[orderNumber]` & `/order-invoice/[orderNumber]`. |
| **Order tracking** | **Broken (UX mismatch)** | `/track-order` + `/api/storefront/track` + `trackOrderDualKey` work for Order Number + 10-digit phone, but UI says *"Phone Number or Email"* while backend rejects emails. |

### C. Customer Account
| Capability | Status | Evidence & Findings |
| :--- | :--- | :--- |
| **Registration** | **Fully implemented** | `/login` register tab + `registerCustomerAction` with strong password policy & MX email validation. |
| **Login and logout** | **Fully implemented** | Auth.js Credentials provider + `SignOutButton` + `ForceSignOut`. |
| **Password reset** | **Partially implemented** | `requestPasswordResetAction` & `confirmPasswordResetAction` exist, but require `RESEND_API_KEY` or WhatsApp Cloud API to deliver OTPs; otherwise shows unconfigured state. |
| **Profile management** | **Partially implemented** | `/account` displays user info, but no self-service edit profile (name/phone) form. |
| **Multiple delivery addresses** | **Fully implemented** | `SavedAddressesManager` on `/account` (create, delete, set default). |
| **Order history & details** | **Partially implemented** | `/account` shows last 10 orders and items, with links to invoice & tracking. |
| **Order cancellation** | **Not implemented** | Customers cannot cancel `PENDING_PAYMENT` or `CONFIRMED` orders from `/account`. |
| **Return & refund requests** | **Not implemented** | No customer-facing return request form on `/account` (returns are staff-logged only in `/returns`). |
| **Wishlist management** | **Partially implemented** | `/account/wishlist` works via `localStorage`, not DB-backed; has legacy tailoring text. |
| **Review management** | **Not implemented** | No review feature exists. |
| **Notification preferences** | **Partially implemented** | Consent recorded at checkout/newsletter and WhatsApp `STOP` webhook, but no toggle UI in `/account`. |

### D. Admin Management
| Capability | Status | Evidence & Findings |
| :--- | :--- | :--- |
| **Admin auth & permissions** | **Partially implemented** | `middleware.ts` + `DashboardLayout` + `requireStaff`/`requireAdmin`/`requireOwner` work, but `DEFAULT_ROLE_PERMISSIONS.ADMIN` in `permissions.ts` grants `PAYMENTS_REFUND` and `REPORTS_VIEW` in conflict with `docs/SECURITY.md` (which restricts refunds/margins/exports to `OWNER`). |
| **Dashboard & business analytics** | **Fully implemented** | `/dashboard` with Realized Contribution Profit, sales trend chart, needs-attention panel, Instagram sync card. |
| **Product management** | **Fully implemented** | `/products`, `/products/new`, `/products/[id]`, `/products/[id]/edit`, variants, images, CSV import. |
| **Category management** | **Fully implemented** | `ManageCategoriesModal.tsx` + `product.actions.ts`. |
| **Brand management** | **Not implemented** | No brand model or CRUD. |
| **Inventory management** | **Fully implemented** | `/inventory`, `/inventory/new`, state-machine ledger (`InventoryTransaction`), barcode labels (`/barcode-labels`). |
| **Stock alerts** | **Partially implemented** | Low-stock variants (`<= 5`) shown on `/dashboard`, no configurable per-SKU threshold or automated email/WhatsApp alert. |
| **Order management** | **Fully implemented** | `/orders`, `/orders/new`, `/orders/[id]`, `/scan-to-pack`, `/pos`, invoice & label printing, Amazon/Meesho CSV & API sync. |
| **Payment management** | **Partially implemented** | `/payments` and `/payments/[id]/receipt` + two-step refund service (`payment.service.ts`), but no live gateway reconciliation. |
| **Customer management** | **Fully implemented** | `/customers`, `/customers/new`, `/customers/[id]`, `/customers/[id]/edit`. |
| **Coupon management** | **Not implemented** | No coupon CRUD or promo engine. |
| **Promotions** | **Not implemented** | No flash sales, BOGO, or cart-level promotional rules. |
| **Shipping management** | **Partially implemented** | Manual courier name, AWB, tracking URL, and label upload; no live Shiprocket/Delhivery API integration. |
| **Returns & refunds** | **Fully implemented** | `/returns` (`returns-manager.tsx`, `return.service.ts`) with inspection (`sellableQuantity` vs `damagedQuantity`) and quarantine. |
| **Review moderation** | **Not implemented** | No reviews system. |
| **Reports & exports** | **Partially implemented** | `/reports` (`report.service.ts`, `profitability.service.ts`), CSV export; `tailor-performance-table.tsx` still exists as a legacy filename. |

### E. E-Commerce Business Capabilities
* **Not Implemented:** Product recommendations (personalized), Frequently bought together, Cross-selling/upselling in cart, Abandoned cart recovery, Gift cards, Loyalty & rewards, Referral functionality, Email automation (only Resend password reset exists).
* **Partially Implemented:** Promotional banners (hardcoded in `getStorefrontConfig()`), Featured products / New arrivals / Best sellers (static/newest queries; `getBestSellers` uses `popular` which falls back to `newest`), Gift options (`gift-matrix.tsx` on homepage, no checkout gift wrap/message), Notification automation (`outbox.worker.ts` has `WHATSAPP_*` jobs, but WhatsApp send is **simulated** with a comment).

### F. SEO and Marketing
* **Implemented:** SEO-friendly URLs (partial—`/product/[id]` uses ID or slug, `sitemap.ts` outputs `/product/${p.id}` instead of slug), Meta titles/descriptions & Open Graph on PDP, `sitemap.ts`, `robots.ts` (contains legacy routes `/leads`, `/production`, `/quotations`, `/measurements`, `/deliveries`), JSON-LD `Product` schema.
* **Missing:** Canonical URLs (`alternates.canonical`), `AggregateRating` / `Brand` in JSON-LD, Google Analytics 4 / Meta Pixel integration.

### G. Security and Performance
| Capability | Status | Critical Findings |
| :--- | :--- | :--- |
| **Input validation** | **Partially implemented** | Zod schemas exist in `src/lib/validations/`, but `/api/storefront/order` does manual `if` checks and accepts unvalidated `discountAmount`. |
| **API security** | **Partially implemented** | `requireStaff()` protects `/api/upload`; webhooks verify HMAC when secret is set. **Gap:** If `META_APP_SECRET` is unset, WhatsApp webhook silently skips signature check. |
| **Role-based access control** | **Partially implemented** | Enforced in Server Actions & layouts, but `permissions.ts` `ADMIN` role conflicts with `SECURITY.md` (`OWNER`-only financials/refunds/exports). |
| **Secure payment handling** | **Broken / Missing** | `createStorefrontOrder` trusts client `discountAmount`; no `/api/webhooks/payment` route handler exists. |
| **Rate limiting** | **Broken** | `src/lib/rate-limiter.ts` is in-memory only and **never called** anywhere in `src/`. |
| **Data protection** | **Partially implemented** | Passwords hashed (`bcryptjs`), `tokenVersion` checked per request. **Gap:** `/api/upload` checks `file.type` (spoofable) instead of magic bytes. |
| **DB query optimization** | **Partially implemented** | Good indexes in `schema.prisma`, but `getStorefrontProducts` fetches up to 200 rows into JS memory for search/price sorting. |
| **Image optimization** | **Partially implemented** | Uses `next/image` and WebP catalog assets. |
| **Caching** | **Not implemented** | Storefront pages use `export const dynamic = "force-dynamic"`, bypassing ISR/caching. |
| **Error handling / Logging** | **Partially implemented** | Custom error classes (`src/lib/errors.ts`), `error.tsx`, `global-error.tsx`, `AuditLog`; no structured logger or Sentry/APM. |
| **Backup and recovery** | **Partially implemented** | `scripts/backup-db.sh` exists. |

### H. Toys-Specific Capabilities
* **Implemented:** Age-group categories & filtering (`0-2 Years`, `3-5 Years`, `6-8 Years`, `9+ Years` via `targetAgeGroup`), Gift Matrix (`gift-matrix.tsx` on homepage), Budget-based price filtering (`Under ₹100`, `₹100–₹299`, `₹300–₹499`, `₹500+`), Party favour / concierge gifting CTA.
* **Not Implemented (High Business Value for Toy Store):** Educational & developmental benefits tags (Motor Skills, Cognitive, Sensory, Creativity), STEM toy categorization, Toy safety information & certifications (BIS/ISI, non-toxic, BPA-free, choking hazard warnings by age), Brand & character collections, Interactive Gift Finder wizard (by Age + Budget + Interest), Gift wrapping & personalized gift message at checkout, Bundle/combo builder offers.

---

## 5. Critical Bugs & Security Issues Summary

1. **[CRITICAL] Client-Supplied `discountAmount` Trust (`src/services/storefront.service.ts:518,616,633`)**: `POST /api/storefront/order` accepts `discountAmount` from the JSON body without server-side coupon validation. Any user can submit `discountAmount: 99999` and pay ₹0.
2. **[CRITICAL] Missing Payment Gateway & Webhook Route**: `checkout/page.tsx` fakes `ONLINE-${Date.now()}` and redirects to confirmation without collecting payment. `src/app/api/webhooks/payment/route.ts` does not exist, so `processPaymentWebhook()` in `payment.service.ts` is unreachable.
3. **[CRITICAL] Unscheduled `RESERVATION_EXPIRY` & Missing `reservedUntil`**: `order.service.ts` calls `reserveStock()` for online orders but never enqueues a `RESERVATION_EXPIRY` outbox job (nor does `Order` have `reservedUntil`). Unpaid orders lock inventory indefinitely.
4. **[HIGH] Rate Limiter Never Invoked (`src/lib/rate-limiter.ts`)**: `checkRateLimit` is unused across login, `/api/storefront/order`, `/api/storefront/track`, `/api/storefront/search`, and `/api/upload`, and uses in-memory `Map` instead of PostgreSQL/Redis.
5. **[HIGH] WhatsApp Consent Compliance Bug (`src/services/storefront.service.ts:531` & `checkout/page.tsx:169`)**: Checkout doesn't send `whatsappConsent`, and `createStorefrontOrder` uses `cInput.transactionalOptIn !== false`, defaulting `undefined` to `true` (`GRANTED`), violating the unchecked-by-default rule.
6. **[HIGH] Simulated WhatsApp Worker (`src/workers/outbox.worker.ts:88,113`)**: Outbox worker marks `WHATSAPP_*` jobs `COMPLETED` without calling `whatsAppAdapter`.
7. **[MEDIUM] Broken Storefront Sorting (`src/services/storefront.service.ts:137-149`)**: `price_asc` / `price_desc` sorts only the current page, and `popular` sort is unimplemented.
8. **[MEDIUM] Upload Magic-Byte Validation Missing (`src/app/api/upload/route.ts`)**: Relies on client `file.type` header instead of binary magic-byte inspection.
9. **[LOW] Legacy Tailoring Copy & Routes**: `account/wishlist/page.tsx` references *"couture garments, bridal blouses, and silks"*; `robots.ts` lists `/measurements`, `/production`, `/quotations`, `/leads`; `reports` has `tailor-performance-table.tsx`.

---

## 6. Phase 3 — Prioritized Feature Gap Matrix & Implementation Roadmap

| # | Feature Name | Current Implementation | Expected Implementation | Business Value | Technical Complexity | Priority | Dependencies | Acceptance Criteria |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| 1 | **Server-Side Checkout Validation & Rate Limiting** | `discountAmount` trusted from client; `transactionalOptIn` defaults true; `checkRateLimit` unused. | Zod-validated `/api/storefront/order`, `discountAmount` computed strictly server-side from coupons, consent unchecked by default, persistent DB/Redis rate limiting enforced on auth/track/order/search/upload. | Critical (Security & Compliance) | Medium | **Critical** | Prisma rate-limit table or Redis; Coupon model (if discounts enabled). | Manipulated client `discountAmount` is ignored/rejected; >15 req/min on `/track` returns HTTP 429; unchecked consent saves `REVOKED`. |
| 2 | **Live Payment Gateway & Webhook Verification** | Checkout fakes `ONLINE-*` ref and skips payment; no `/api/webhooks/payment`. | Integrate Razorpay (or Cashfree/PhonePe) Checkout SDK, `/api/webhooks/payment` with raw-body HMAC verification, `RESERVATION_EXPIRY` 15-min outbox job, and payment retry UI on failure. | Critical (Revenue) | High | **Critical** | Gateway merchant keys; `Order.reservedUntil` migration; `outbox.worker.ts`. | Online orders stay `PENDING_PAYMENT` until verified webhook; amount mismatch logs `FAILED` webhook; unpaid orders release stock after 15m. |
| 3 | **Coupon & Discount Engine** | No `Coupon` model or promo code UI. | `Coupon` model (code, % or flat, min order, expiry, usage limit), admin CRUD, cart/checkout promo input with server-side calculation. | High | Medium | **High** | Migration for `Coupon`; Checkout API update. | Valid code applies discount server-side; expired/over-limit/below-min codes return clear error; usage count increments atomically. |
| 4 | **Storefront Sorting, Search & Wishlist Cleanup** | `price_asc`/`desc` sorts per-page; `popular` unimplemented; wishlist has tailoring copy & local-only state. | DB-level price & popularity sorting (`OrderItem` count); DB-synced wishlist for logged-in users; Toyque copy & real stock check. | High | Medium | **High** | None. | Sorting by price orders across all pages; best sellers reflect real order volume; logged-in wishlist persists across devices. |
| 5 | **Customer Self-Service Cancellation & Return Requests** | Customers cannot cancel orders or request returns from `/account`. | Cancel button on `/account` for `PENDING_PAYMENT`/`CONFIRMED` orders (releases stock); Return Request form for `DELIVERED` orders creating `Return(REQUESTED)` record. | High | Medium | **High** | `inventory.service.ts` & `return.service.ts`. | Customer can cancel pre-pack orders and stock returns to `Available`; return requests appear in admin `/returns` queue. |
| 6 | **Toy Safety, Age, STEM & Educational Metadata** | Only `targetAgeGroup` string exists. | Add `safetyWarnings`, `certifications` (BIS/non-toxic), `developmentalSkills[]`, `isStem`, `brand` to `Product`; render badges & filters on `/shop` and `/product/[id]`. | High (Toy Store Differentiation) | Low–Medium | **High** | Prisma migration on `Product`. | Shoppers can filter by STEM, Brand, and Skill; PDP displays age warning & safety certifications clearly. |
| 7 | **Customer Reviews & Ratings** | Not implemented. | `ProductReview` model (verified-purchase flag, rating 1–5, comment, moderation status), PDP review list & form, admin moderation queue, `AggregateRating` JSON-LD. | High (Conversion & SEO) | Medium | **High** | Prisma migration; Order delivery verification. | Only verified buyers (or authenticated users) submit reviews; admin can approve/reject; average rating renders on cards & PDP. |
| 8 | **Tax / GST Calculation & Invoice Breakdown** | No tax fields or GST split. | `hsnCode` & `gstRate` on `Product`/`Category`, server-side CGST/SGST/IGST breakdown on checkout & `/orders/[id]/invoice`. | High (India Compliance) | Medium | **Medium** | `BusinessSetting` store state; Prisma migration. | Invoices show itemized taxable value and GST split based on shipping state. |
| 9 | **WhatsApp & Email Outbox Real Delivery** | `outbox.worker.ts` simulates WhatsApp sends; password reset needs Resend/WA. | Wire `outbox.worker.ts` to `whatsAppAdapter` & `WhatsappMessageLog`; configure transactional email templates (order confirmation, reset OTP). | Medium–High | Low–Medium | **Medium** | Meta WhatsApp / Resend credentials. | `CONFIRMED` / `DISPATCHED` orders send real WhatsApp/email to opted-in users and log `externalMessageId`. |
| 10 | **Gift Finder, Gift Wrapping & Bundles** | Static `gift-matrix.tsx` on homepage; no gift wrap at checkout. | Interactive Gift Finder (`/gift-finder` by Age + Budget + Interest), optional gift wrap + gift note at checkout, bundle/combo pricing. | Medium–High (AOV Boost) | Medium | **Medium** | Checkout & `Order` gift fields migration. | Shoppers can find curated gifts in 3 clicks and add gift wrap/note to orders. |
| 11 | **Security Hardening & RBAC Alignment** | `upload` checks MIME only; `ADMIN` has `OWNER` perms in `permissions.ts`; `robots.ts` has legacy routes. | Magic-byte validation in `/api/upload` (5MB cap); align `permissions.ts` with `SECURITY.md`; enforce mandatory WhatsApp HMAC; clean legacy files/copy. | High (Security) | Low | **High** | None. | Spoofed `.exe` renamed `.jpg` is rejected; `ADMIN` cannot issue refunds or view contribution margins. |
| 12 | **SEO, Canonical URLs & Analytics** | Missing canonicals, slug URLs in sitemap, GA4/Pixel. | Use `/product/[slug]` canonically, add `alternates.canonical`, clean `robots.ts`, add GA4 / Meta Pixel script with env toggle. | Medium | Low | **Medium** | GA4 / Pixel IDs. | Product pages emit canonical URLs and valid `Product` + `AggregateRating` JSON-LD. |
| 13 | **Recently Viewed, Compare, Loyalty & Gift Cards** | Not implemented. | Recently Viewed carousel (`localStorage`), 2–3 item Product Comparison table, Loyalty points / Referral / Gift Card ledger. | Medium (Retention) | Medium–High | **Low** | Core checkout & account features complete. | Shoppers see recently viewed items on PDP and can compare toy specs side-by-side. |

---

## 7. Next Steps (Awaiting User Approval)

Per Phase 4 instructions, **no application code has been modified**. Once you review and approve this roadmap (or adjust priorities), we will proceed to:
1. **Phase 4:** Break approved roadmap items into BMAD Epics & User Stories with exact Prisma migrations, API contracts, and test plans.
2. **Phase 5:** Implement one story at a time, installing dependencies and setting up `.env` / PostgreSQL for verification.
3. **Phase 6 & 7:** Execute unit, integration, security, and Playwright E2E tests and deliver the Final Delivery Report.
