# Security Guidelines — Ruha Aura

## 1. Authentication & Session Invalidation
* **Provider**: **Auth.js (NextAuth.js 5.0.0-beta.32)** with JWT session strategy.
* **Credentials Storage**: Passwords hashed with `bcryptjs` (salt work factor: 10 rounds).
* **Login Rate Limiting**:
  - Maximum 5 failed attempts per IP and per account within a rolling 15-minute window.
  - Progressive backoff and temporary account lockout applied across shared persistent storage on repeated failures.
* **Per-Request Session Invalidation**:
  - The JWT payload embeds the user's `token_version`.
  - On every authenticated administrative request, the session guard checks the database:
    1. `users.is_active` must be `true`.
    2. `users.token_version` must equal the JWT's `token_version`.
  - If a staff account is disabled, its role is altered, or its password is reset, the server increments `token_version` in the database, causing all existing sessions across all browsers to be terminated immediately with HTTP 401 Unauthorized.

---

## 2. Authorization & Role-Based Access Control (RBAC)

Authorization is strictly enforced server-side inside Server Actions and Domain Services:

| Permission / Action | `OWNER` | `ADMIN` | `STAFF` |
| :--- | :---: | :---: | :---: |
| View Orders & Scan-to-Pack | ✅ | ✅ | ✅ |
| Ingest Marketplace CSVs | ✅ | ✅ | ❌ |
| Manage Catalog & Variants | ✅ | ✅ | ❌ |
| Adjust Inventory Counts / Quarantine | ✅ | ✅ | ❌ |
| View Financial Contribution Margins | ✅ | ❌ | ❌ |
| Issue Customer Refunds | ✅ | ❌ | ❌ |
| Manage Staff Accounts & Settings | ✅ | ❌ | ❌ |
| Export Customer Contact Lists | ✅ | ❌ | ❌ |

---

## 3. Public Order Tracking Security (`/track-order`)
* **Strict Dual-Key Verification**:
  - Requires both the exact **Order Number** (e.g., `RA-2026-0001`) AND the customer's **Full 10-Digit Phone Number**.
  - Partial matches (such as last 4 digits) are strictly disallowed to prevent brute-force enumeration attacks over sequential order IDs.
* **Minimal Information Disclosure**:
  - Returns only high-level fulfillment status: `Order Placed` $\rightarrow$ `Packed` $\rightarrow$ `Dispatched` (with Courier Name, AWB, and Tracking Link) $\rightarrow$ `Delivered`.
  - Never leaks customer names, street addresses, billing breakdowns, or line-item margins.
* **Uniform Error Responses**:
  - If the order number does not exist or the phone number does not match, return an identical generic failure message: *"No matching order found for the provided details."*
  - Strict rate limiting: Maximum 15 lookups per minute per IP.

---

## 4. File Upload & Storage Isolation

Public storefront assets and private business documents are strictly partitioned into separate storage zones:

```
┌──────────────────────────────────────────────┐  ┌──────────────────────────────────────────────┐
│            PUBLIC ASSET ZONE                 │  │             PRIVATE ASSET ZONE               │
│  - Product Catalog Images                    │  │  - Marketplace CSV Imports                  │
│  - Storage: Public CDN / Static Directory    │  │  - Courier Shipping Label PDFs               │
│  - Access: World-readable                    │  │  - Customer Invoice PDFs                     │
│  - Random UUID filenames (path-traversal safe│  │  - Storage: Private filesystem / bucket      │
│  - Max: 5 MB                                 │  │  - Access: Authenticated staff OR expiring   │
│  - Formats: JPEG, PNG, WebP                  │  │            signed token for customer invoice │
└──────────────────────────────────────────────┘  └──────────────────────────────────────────────┘
```

### Customer Invoice Access via Expiring Signed Links
* Invoices are stored in the private asset zone.
* To allow customers to view their invoices via WhatsApp or order confirmation:
  - The system generates an **expiring, order-scoped signed URL**:
    ```
    /api/invoices/download?orderId=RA-2026-0001&expires=1740000000&signature=HMAC_SHA256(...)
    ```
  - The signature is calculated using the server's private `AUTH_SECRET` over `orderId + expires`.
  - Links expire after 7 days and verify both expiration and cryptographic signature before streaming the PDF. Direct folder browsing is blocked.

### Deep Content Validation:
* File uploads inspect **magic bytes / binary file signatures** (verifying `FF D8 FF` for JPEG, `89 50 4E 47` for PNG, `%PDF-` for PDF).
* **Row & Page Limits**:
  - Marketplace CSVs: Capped at 10 MB and a maximum of 5,000 rows.
  - PDF documents: Capped at 10 MB and a maximum of 50 pages.

---

## 5. Webhook Signature Verification by Provider

* **Implementation Policy**: Cryptographic signature verification formulas (headers, canonical strings, secret algorithms) are **implementation details that must be verified against the selected provider’s official versioned API documentation** at integration time.
* **Standard Verification Principles**:
  1. **Meta WhatsApp Cloud API**:
     - `GET` challenge handshake verified using `WHATSAPP_WEBHOOK_VERIFY_TOKEN`.
     - Incoming `POST` events verified by computing HMAC-SHA256 using `WHATSAPP_APP_SECRET` over raw request buffer and matching `X-Hub-Signature-256` using `crypto.timingSafeEqual`.
  2. **Payment Gateway (Razorpay / Cashfree / PhonePe)**:
     - Exact HMAC / hash signature algorithm and header names verified directly from the selected gateway's official developer documentation.
     - Unverified formula assumptions are prohibited.
     - Signature verification must execute on the **raw request payload bytes** before JSON parsing.

---

## 6. Server-Side Financial & Payment Validation

* **Canonical Pricing**: Item prices, active promotional discounts, coupon codes, and shipping charges are **calculated exclusively on the server**.
* **Pre-Confirmation Verification**:
  Before transitioning an order to `CONFIRMED` and moving stock to `Allocated`, the server verifies the payment payload against the database:
  1. **Provider Reference**: Matches the active order intent reference.
  2. **Payment Status**: Explicitly confirmed as `CAPTURED` or `PAID`.
  3. **Immutable Amount Due Match**: The captured amount must match the order's immutable **`amount_due` snapshot** down to the exact rupee and paise.
  4. **Currency**: Explicitly verified as `INR`.

### Test & Security Incident Expectations:
* **Invalid Signature Attack**:
  - If a webhook payload fails cryptographic signature verification, the server rejects it immediately with **HTTP 401/403**. Zero database mutations occur (no order updates, no stock changes, no webhook records).
* **Authentic Signature with Amount or Currency Mismatch**:
  - If a payment event carries a valid gateway signature but contains an amount differing from `orders.amount_due` or a non-INR currency:
    - The webhook record in `webhook_events` is inserted with **`status = 'FAILED'`** and `error_message = 'PAYMENT_AMOUNT_MISMATCH'`.
    - A high-priority administrative alert is triggered for fraud investigation.
    - The order remains strictly unconfirmed (`status = 'PENDING'`), and **zero stock is allocated**.

---

## 7. Shared Persistent Rate Limiting

Rate limiting is enforced across all application instances using a shared persistent store (PostgreSQL atomic rate-limit table or Redis):

| Action / Route | Persistent Rate Limit | Scope | Penalty for Violation |
| :--- | :--- | :--- | :--- |
| **Staff Login** | 5 attempts / 15 minutes | IP + Email | 15-minute temporary lockout |
| **Storefront Checkout Intent** | 10 requests / minute | IP Address | HTTP 429 Too Many Requests |
| **Public Order Tracking** | 15 lookups / minute | IP Address | HTTP 429 Too Many Requests |
| **CSV / Document Uploads** | 10 uploads / hour | Staff User ID | Blocked upload with warning banner |
| **Storefront Search** | 30 requests / minute | IP Address | Throttled response |

---

## 8. Infrastructure Security, Redaction & Data Retention

* **Database TLS**: PostgreSQL connections strictly mandate SSL/TLS in staging and production (`sslmode=require` or `verify-full`).
* **Encrypted Backups**: Automated database backups (`pg_dump`) are encrypted at rest using AES-256 before upload to restricted off-site storage.
* **PII Redaction**:
  - Passwords, raw JWTs, payment card details, and plain WhatsApp bearer tokens are never logged.
  - Customer phone numbers in application error logs are masked (e.g., `+91 ******3210`).
* **Data Retention**:
  - When customer deletion is requested, personal PII (`full_name`, `phone`, `email`, saved addresses) is permanently anonymized.
  - Historical order financial amounts, items, and taxes are retained for statutory accounting and GST compliance.

---

## 9. Security Checklist
- [ ] NextAuth session invalidation active via `token_version` check on all authenticated requests.
- [ ] Login rate limiting enforced via shared persistent storage.
- [ ] Public order tracking requires Order Number + Full 10-Digit Phone, returning minimal generic responses.
- [ ] Public images and private CSVs/PDFs strictly separated with magic-byte validation.
- [ ] WhatsApp incoming webhook verified using `WHATSAPP_APP_SECRET` and `crypto.timingSafeEqual`.
- [ ] Payment gateway verification checks Provider ID, status `CAPTURED`, exact `amount_due` snapshot, and currency `INR`.
- [ ] Invalid webhook signatures trigger immediate HTTP 401/403 with zero state changes.
- [ ] Authentic webhook with amount mismatch is flagged as FAILED without confirming the order.
- [ ] All prices, shipping charges, and discounts calculated strictly server-side.
- [ ] Database connections enforce SSL/TLS in production.
- [ ] Backups encrypted at rest with AES-256.
