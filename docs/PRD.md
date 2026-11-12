# Product Requirements Document — Ruha Aura

## 1. Product Overview
* **Product Name**: Ruha Aura (E-Commerce Storefront & Retail Operations Hub)
* **One-Line Description**: A unified multi-channel retail management system and customer storefront for children's toys, hair accessories, and jewellery featuring variant-level inventory control, channel contribution profit tracking, barcode generation, and consent-governed WhatsApp lifecycle engagement.
* **Product Type**: Dual E-Commerce Platform (Public D2C Storefront + Internal Retail ERP & Order Hub with Optional In-Store POS Module)
* **Primary Platform**: Responsive Web (Desktop, Tablet, and Mobile viewport optimization)

---

## 2. Problem
* **Multi-Channel Margin Blindness**: Selling across the Ruha Aura Website, Amazon India, Meesho, Instagram DMs, and WhatsApp makes it difficult to calculate true channel contribution profits once marketplace commission fees, shipping, packaging, and return write-offs are applied.
* **Inventory Drift & Stockouts**: Managing variants (colors, styles, multipacks) manually across separate marketplace portals leads to stock drift, overselling penalties, and cancelled orders.
* **Packing Errors & High Return Costs**: In retail e-commerce (especially small hair accessories and delicate jewellery), mispicking variants during dispatch drives expensive customer returns and negative reviews.
* **Weak Post-Purchase Retention**: Marketplaces keep customer ownership; without structured consent-driven WhatsApp engagement, buyers rarely convert into repeat brand advocates.
* **Technical Debt from Legacy Code**: The inherited codebase is structured around boutique tailoring (blouse measurements, tailor workbenches, fabric cutting stages), which adds dead weight and operational complexity to a finished-goods retail business.

---

## 3. Goals & Target Metrics

### Primary Goal
Deliver a unified retail operations platform that manages products and variants, tracks channel contribution profit, automates customer communication, and prepares orders for dispatch with barcode verification.

### Measurable Target Metrics (Realistic & Conditional)
* **Inventory Sync Latency**: Under normal network conditions, internal stock adjustments propagate across active web sessions in $\le 3\text{ seconds}$. (Phase 2 marketplace API sync target: $\le 60\text{ seconds}$ subject to Amazon/Meesho API rate limits).
* **Dispatch Accuracy Target**: Achieve $< 0.5\%$ item mismatch during fulfillment when scan-to-pack barcode verification is enforced.
* **Counter Billing Throughput (Optional POS)**: Average counter checkout duration $\le 30\text{ seconds}$ per transaction for orders under 5 items when using a barcode scanner with single-tender payment.
* **WhatsApp Delivery Reliability**: $\ge 98\%$ successful notification dispatch on validated WhatsApp numbers within Meta rate limits and active user opt-in (acknowledging at-least-once delivery semantics).
* **Customer Retention**: Target $\ge 20\%$ of verified delivered customers joining the Ruha Aura VIP Community within 30 days of launch.

---

## 4. Target Users & Personas

### Persona 1: The Online Shopper (Parents, Relatives & Gift Buyers)
* **Profile**: Shopping for high-quality, safe children's toys, durable hair accessories, or stylish jewellery.
* **Needs**: Smooth mobile navigation, age/category filters, transparent shipping details, secure UPI checkout, and order tracking on WhatsApp.
* **Pain Points**: Confusing checkout processes, fear of receiving wrong colors/variants, lack of dispatch updates.

### Persona 2: The E-Commerce Store Owner / Business Manager
* **Profile**: Oversees multi-channel listings, procurement, pricing, and financial performance.
* **Needs**: Clear visibility into realized contribution profit by channel (after marketplace deductions), separate tracking of projected order margins, low-stock warnings, and centralized order processing.
* **Pain Points**: Calculating Amazon/Meesho fee leakages manually; losing track of returns and damaged inventory; unfulfilled orders distorting revenue metrics.

### Persona 3: Warehouse & Packing Staff
* **Profile**: Packs daily courier orders for Website, Amazon, and Meesho shipments.
* **Needs**: Clear pick-lists, distinct SKU/variant labels, barcode scanning to catch packing errors before sealing boxes.
* **Pain Points**: Tiny hair clips or jewellery pieces looking similar, resulting in wrong items shipped.

### Persona 4: Retail Counter Cashier *(Optional / Modular POS)*
* **Profile**: Handles in-person sales at pop-up exhibitions, retail stalls, or studio counters.
* **Needs**: Fast barcode scanning, walk-in immediate stock exit without shipping address entry, single-tender settlement (Cash, UPI QR, Card), and instant digital receipt generation.

---

## 5. Refactoring Plan: Inherited Aazhi Codebase Transition

### Modules Marked for Safe Removal:
1. **Measurement Services & Schemas**: Remove `MeasurementTemplate`, `MeasurementField`, `MeasurementProfile`, `MeasurementValue`.
2. **Production & Tailoring Pipeline**: Remove `ProductionJob`, `ProductionStatusHistory`, `QualityCheck`, `QualityCheckItem`.
3. **Tailor-Specific UI & Routing**: Delete `src/app/(dashboard)/measurements`, `src/app/(dashboard)/production`, and tailor workbench actions.
4. **Data & Credential Scrubbing**: Purge all seed users (`*@aazhi.studio`), default boutique addresses (TTK Road, Chennai), and Aazhi business settings.

### Reusable Core Preserved:
* User authentication and role-based permissions (`OWNER`, `ADMIN`, `STAFF`).
* Customer directory, address management, and order history structure.
* Decimal-safe payment calculation (`Decimal(12, 2)`) with payment tracking and receipt numbering.
* Modular messaging adapter architecture (`src/lib/messaging`).

---

## 6. Branding & Design Direction
* **Brand Name**: **Ruha Aura**
* **Brand Aesthetic**: A blend of refined, playful elegance and premium luxury—curated specifically for children’s lifestyle goods, hair accessories, and sparkling fashion jewellery.
* **Visual Expression**:
  - Warm champagne, blush ivory, soft gold accents, and deep charcoal typography.
  - Premium editorial product presentation avoiding generic discount-toy clutter.
  - Consistent Ruha Aura typography, favicon, logo marks, packing slips, PDF invoices, and official WhatsApp notification footers.

---

## 7. Inventory Lifecycle & Stock Rules

To ensure strict inventory integrity and eliminate double deductions, stock transitions occur per **individual variant SKU** following an idempotent state machine:

### Physical Stock Accounting:
$$\text{Total Physical Stock on Hand} = \text{Available} + \text{Reserved} + \text{Allocated} + \text{ReturnPending} + \text{DamagedQuarantine}$$

### State Definitions & Operational Rules:
1. **Online Checkout (Soft Hold / Reserved)**:
   - When a customer enters checkout on the website, stock moves from $\text{Available} \rightarrow \text{Reserved}$ with a **15-minute time-to-live (TTL)**.
   - During this window, $\text{Available}$ is reduced so other shoppers cannot purchase it.
2. **Payment Confirmation within TTL (Reserved $\rightarrow$ Allocated)**:
   - When payment succeeds within the 15-minute window, stock moves directly from $\text{Reserved} \rightarrow \text{Allocated}$.
   - **Crucial Rule**: $\text{Available}$ is **NOT** deducted a second time.
3. **Late Payment Success Handling (Payment Arrives After 15-min TTL Expires)**:
   - If payment gateway confirmation arrives after the 15-minute reservation expired, the reservation was already released back to `Available`.
   - **Recheck Stock Rule**:
     - The system dynamically inspects current `Available` stock for that variant under an exclusive row lock.
     - **If Stock is Available**: System immediately deducts from $\text{Available} \rightarrow \text{Allocated}$ and marks the order `CONFIRMED`.
     - **If Stock is No Longer Available (Sold Out in Interim)**: The order status is set to `PAYMENT_RECEIVED_OUT_OF_STOCK`. A high-priority operational alert is triggered on the dashboard. Stock is **not** forced negative; customer support is alerted to either initiate an immediate refund or offer a replacement variant.
4. **Payment Failure or Abandonment**:
   - If payment fails or times out before payment, stock moves from $\text{Reserved} \rightarrow \text{Available}$.
5. **Cash on Delivery (COD)**:
   - Bypasses $\text{Reserved}$ state: moves directly from $\text{Available} \rightarrow \text{Allocated}$ upon customer order confirmation.
   - Sets `orders.payment_status = UNPAID_COD` and creates a corresponding `payments` record with `provider: "COD"` and `status: "PENDING"`.
6. **In-Store POS Orders (Walk-in Counter Sales)**:
   - Bypasses $\text{Reserved}$ and courier dispatch queues.
   - Moves stock immediately from $\text{Available} \rightarrow \text{DISPATCHED_EXIT}$ in a single atomic transaction, directly decrementing physical stock on hand.
   - **Crucial Quantity Rule**: For every line item, the system explicitly sets `packed_quantity = quantity`, `dispatched_quantity = quantity`, and `is_packed = true`. This ensures subsequent customer returns pass the cumulative dispatched quantity check (`trg_check_cumulative_returns`).
7. **Idempotency & Multi-Channel Deduplication**:
   - Stock allocations and order ingestions strictly enforce three distinct deduplication boundaries:
     1. Orders: `UNIQUE(channel, channel_order_id)`
     2. Order Lines: `UNIQUE(order_id, external_line_id)`
     3. Webhooks: `UNIQUE(provider, event_id)`
   - Repeated webhook deliveries or re-imported CSV files will be acknowledged without altering stock levels.
8. **Order Cancellations Before Dispatch**:
   - Moves stock from $\text{Allocated} \rightarrow \text{Available}$.
9. **Order Dispatch (Courier Fulfillment)**:
   - When an order transitions to `DISPATCHED` (handed over to courier), items leave the `Allocated` state and decrement `Total Physical Stock on Hand`.
10. **Returns (RTO & Customer Returns)**:
    - Returned parcels arrive at warehouse and are checked in as $\text{ReturnPending}$ (counted in physical inventory on premises).
    - **Passed Inspection (Sellable)**: Moved from $\text{ReturnPending} \rightarrow \text{Available}$ with automated ledger entry.
    - **Damaged / Defective**: Moved from $\text{ReturnPending} \rightarrow \text{DamagedQuarantine}$ with write-off reason; never sold again.
11. **Variant Isolation & Structured Attributes**:
    - Each variant has an isolated barcode, SKU, cost price, and stock count.
    - Selectable attributes (`color`, `size_or_style`, `pack_count`, and `attributes` JSON) are stored structurally so the storefront UI can render swatch and pill selectors directly without parsing `variant_name`.

---

## 8. Dashboard Financials: Profit Reporting Eligibility & Formulas

To prevent distortion of financial metrics, reporting is strictly partitioned into **Projected Order Margin** and **Realized Contribution Profit**:

### A. Order Fulfillment & Financial Movement Eligibility Rules
1. **Realized Financial Metrics (Net Revenue & Realized Contribution Profit)**:
   - Base reporting on **recorded fulfillment and financial movements**, rather than a static order status filter: an order enters realized financial reporting once physical fulfillment has occurred (`dispatched_at IS NOT NULL` or `cogs_dispatched > 0`).
   - **Crucial Persistence Rule**: When an order subsequently transitions to `RETURN_PENDING`, `RETURNED`, or is cancelled after dispatch, it **remains permanently included in realized financial reporting**. This ensures customer refunds issued, effective COGS adjustments for sellable returns, return logistics costs, and damaged inventory write-offs remain fully visible and correctly deducted.
   - Unfulfilled orders (`PENDING`, `EXPIRED`, `CONFIRMED`, `PACKED`, and orders cancelled before dispatch) **must never inflate realized sales or revenue**.
2. **Projected Order Margin**:
   - Orders currently in status `CONFIRMED` or `PACKED` represent committed orders awaiting fulfillment.
   - These are displayed in a separate **"Projected Pipeline Margin"** view to show expected near-term cash flow without conflating them with finalized realized earnings.

### B. Mathematical Definitions (No Double Deductions)

1. **Realized Net Revenue (After Customer Refunds & Discounts)**:
   $$\text{Realized Net Revenue} = \left(\text{Gross Sales of Dispatched Orders} - \text{Discounts} + \text{Customer Shipping Paid}\right) - \text{Customer Refunds Issued}$$
   *(Customer refunds issued are subtracted directly from revenue, not treated as a separate double expense).*

2. **Effective Cost of Goods Sold (COGS with Return Reversal)**:
   $$\text{Effective COGS} = \text{COGS of Dispatched Items} - \text{COGS of Inspected Sellable Returned Items}$$
   *(Damaged returns are not restocked; their cost remains inside Effective COGS and is not deducted a second time).*

3. **Direct Order & Fulfillment Expenses**:
   $$\text{Direct Expenses} = \text{Marketplace Commission \& Fees} + \text{Actual Shipping Incurred by Store} + \text{Packaging Materials Cost}$$
   *(Actual Shipping Incurred covers net outbound and RTO courier freight charges billed by logistics providers. Counted once under logistics).*

4. **Non-Dispatched Inventory Loss**:
   $$\text{Non-Dispatched Inventory Loss} = \text{COGS of Items Written Off Directly in Warehouse (Not Dispatched)}$$
   *(Covers warehouse handling damage or defects discovered prior to sale).*

5. **Realized Estimated Contribution Profit**:
   $$\text{Realized Contribution Profit} = \text{Realized Net Revenue} - \left( \text{Effective COGS} + \text{Direct Expenses} + \text{Non-Dispatched Inventory Loss} \right)$$

> **Labeling Rule**: This metric is strictly labeled **"Estimated Contribution Profit"** across the dashboard because fixed business overheads (warehouse rent, employee payroll, software tools, electricity) and net business GST liabilities are not calculated at the individual order level.

---

## 9. Phased Feature Roadmap

### Phase 1: Core E-Commerce, Operations & Manual/CSV Multi-Channel Ingest
* **Refactoring**: Decouple all tailoring/measurement models; rebrand system to Ruha Aura.
* **Catalog Management**: Full support for Children's Toys, Hair Accessories, and Jewellery with structured variant attributes (colors, styles, combo packs).
* **Multi-Channel Order Ingest (Manual & CSV)**:
  - Direct orders from Ruha Aura website.
  - Standardized CSV batch upload for daily Amazon and Meesho order sheets with three-way deduplication (`UNIQUE(channel, channel_order_id)`, `UNIQUE(order_id, external_line_id)`).
  - Quick-entry form for manual Instagram DM and WhatsApp phone orders.
* **Inventory Control**: Strict variant-level tracking with soft holds, allocation, return inspection, and late-payment recheck.
* **Financial Engine**: Realized estimated contribution profit tracking grounded in fulfillment events, projected order pipeline margin, effective COGS reversal, and margin analysis.
* **Barcode Generation**: Printable barcode labels (Code 128) with product name, SKU, MRP, and variant spec.
* **Fulfillment & Packing (Phase 1 Scope)**:
  - Warehouse pick-list and packing screen with barcode verification.
  - Manual attachment/upload of shipping labels provided by marketplace or courier.
  - Manual entry of Courier Partner name, AWB / Tracking Number, and Tracking URL.
* **WhatsApp Automation Engine**: Event-driven webhooks for Order Confirmation, Manual AWB Dispatch, Delivery, and VIP Community invites.

### Phase 1B: In-Store POS & Counter Billing *(Optional / Subject to Physical Store Confirmation)*
* Fast-entry barcode scanning billing screen (`/pos`).
* Support for standard USB/Bluetooth handheld barcode scanners.
* Single-tender payment settlement (`CASH`, `UPI_QR`, or `CARD`) per transaction. *(Note: Multi-method split tender is explicitly deferred to Phase 2)*.
* Immediate counter-sale stock exit (`Available` $\rightarrow$ `DISPATCHED_EXIT`) with `packed_quantity = quantity` and `dispatched_quantity = quantity`, without courier or delivery address requirements.
* WhatsApp digital e-receipt generation.

### Phase 2: Live Marketplace & Logistics API Automation *(Unverified External Dependencies)*
* Direct two-way sync via **Amazon Selling Partner API (SP-API)** and **Meesho Supplier API** for automated order pull and live inventory push.
* Automated shipping label generation and live tracking updates via courier APIs (Shiprocket / Delhivery).
* Multi-tender split payment support for in-store POS (e.g., partial Cash + partial UPI).
* Live Instagram profile metrics via Meta Graph API.

---

## 10. External Integration Dependencies & Compliance

All external marketplace, messaging, and courier APIs are classified as **Unverified External Dependencies** until official developer credentials, verified seller permissions, and Meta business verifications are formally granted.

### Customer Consent & WhatsApp Compliance Rules:
1. **Unchecked Checkbox Requirement**: The WhatsApp notifications checkbox at checkout **must be UNCHECKED by default**.
2. **Separation of Consents**:
   - **Transactional Consent (Checkbox 1, Unchecked)**: *"Send order confirmation and tracking updates to my WhatsApp number."*
   - **Marketing Consent (Checkbox 2, Unchecked & Optional)**: *"I would like to receive exclusive festive offers, new arrival alerts, and an invite to the Ruha Aura VIP WhatsApp Community."*
3. **Opt-Out Handling**: If a customer replies `STOP`, `UNSUBSCRIBE`, or requests removal, their profile is immediately updated to **`marketing_opt_in = false`**, permanently preventing future automated promotional broadcasts until re-subscribed.
4. **Delivery Semantics**: External messaging via Meta WhatsApp Cloud API operates under **at-least-once delivery semantics**. Exactly-once delivery across external network boundaries cannot be guaranteed if worker crashes occur after HTTP dispatch.

---

## 11. Core Features & Detailed Acceptance Criteria

### Feature 1: Product Variant & Barcode Engine
* Each product variant automatically receives a unique barcode string conforming to Code 128.
* Variants define structured attributes (`color`, `size_or_style`, `pack_count`, and `attributes` JSON) so the UI does not parse display names.
* Printable labels format cleanly on standard 50x25mm and 50x38mm thermal sticker labels.
* Archiving a product variant preserves historical sales records and disables future checkout.

### Feature 2: Multi-Channel Order & Contribution Profit Ledger
* Orders record: Selling Price, Variant Cost (COGS), Channel Fee, Shipping Charge, Packaging Cost, Customer Refunds, and Estimated Contribution Profit.
* CSV import supports standardized Amazon/Meesho order columns and maps them to internal SKUs.
* System enforces deduplication boundaries: `UNIQUE(channel, channel_order_id)` on orders and `UNIQUE(order_id, external_line_id)` on order lines to reject duplicate rows.

### Feature 3: Scan-to-Pack Dispatch Verification (Phase 1 Manual Courier Workflow)
* Packer opens packing screen for a confirmed order.
* Packer scans items $\rightarrow$ system matches barcode against order lines.
* If an unlisted or incorrect variant is scanned, screen displays a high-visibility red alert and audible error tone.
* When all items match, order status shifts to `PACKED`.
* Staff manually inputs Courier Name, AWB / Tracking Number, and Tracking URL (or attaches the pre-printed marketplace shipping label).

### Feature 4: Automated WhatsApp Customer Engagement
* Status `CONFIRMED` $\rightarrow$ Triggers WhatsApp message with order details and PDF invoice link (if transactional consent granted).
* Status `DISPATCHED` $\rightarrow$ Triggers manual AWB number and tracking link to customer WhatsApp.
* Status `DELIVERED` $\rightarrow$ Triggers feedback rating prompt.
* 24 hours post-delivery $\rightarrow$ Triggers automated invitation to the Ruha Aura WhatsApp VIP Community (if marketing consent granted).
* Outgoing messages record timestamp, delivery status (`PENDING`, `SENT`, `DELIVERED`, `FAILED`), and error reasons if rejected by Meta.

### Feature 5: Ruha Aura Public Storefront
* **Category Navigation & Visual Banners**: Dedicated category hubs for **Children's Toys**, **Hair Accessories**, and **Jewellery** with high-resolution visual tiles.
* **Toy Age-Based Smart Filters**: Filter pills for **0–2 Years**, **3–5 Years**, **6–8 Years**, and **9+ Years**.
* **Rich Product Detail View & Image Gallery**: Multi-image zoomable photo gallery with thumbnail carousel and stock indicators.
* **Structured Variant Selector**: Interactive pill/swatch selector for Color, Size/Style, and Pack Options reading structured attributes directly.
* **"Buy on WhatsApp" Concierge Button**: Floating and inline action button pre-filling formatted WhatsApp message with Product Title, Variant, SKU, Price, and Page URL.
* **Self-Service Order Tracking Page (`/track-order`)**: Public portal requiring exact Order Number + Full 10-digit Phone Number, displaying fulfillment progress.
* **Cart Acceptance Criteria**: Instant subtotal calculation, stock availability verification, and session persistence.
* **Checkout Acceptance Criteria**: Address validation, two distinct unchecked WhatsApp consent checkboxes.
* **Shipping Charges Acceptance Criteria**: Configurable free shipping threshold based on `business_settings`.
* **Payment Verification Acceptance Criteria**: 15-minute `Reserved` hold, cryptographic server-side verification, atomic move to `Allocated`.
* **Late Payment Handling**: Rechecks stock under row lock before confirming expired reservations.
* **Payment Failure Acceptance Criteria**: Immediate release of `Reserved` stock to `Available`.
* **Cash on Delivery (COD) Acceptance Criteria**: Direct allocation `Available` $\rightarrow$ `Allocated`, status `UNPAID_COD`, payment status `PENDING` with provider `"COD"`.

---

## 12. Non-Goals (Explicitly Excluded)
* **Tailoring & Stitching Workflows**: No measurement forms, seamstress job cards, or garment alterations.
* **Raw Textile Roll Management**: No tracking of fabrics by meter or bulk thread spools; only finished inventory.
* **Cross-Border Multi-Currency**: MVP strictly supports INR (₹) transactions and domestic Indian shipping.
* **Direct Marketplace Listing Creation (Phase 1)**: Catalog listings on Amazon/Meesho are managed on their respective seller portals.
* **Automatic Courier API Dispatch & Label Printing (Phase 1)**: Automated label generation and courier API dispatch belong strictly to Phase 2.
* **POS Multi-Tender Split Payment (Phase 1)**: Walk-in counter billing in Phase 1 uses single tender (`CASH`, `UPI_QR`, or `CARD`); split tender is deferred to Phase 2.

---

## 13. Constraints & Assumptions
* **Currency**: Indian Rupee (`INR` / `₹`) with decimal-safe calculations.
* **Scanner Protocol**: Barcode scanners must operate as standard USB/Bluetooth Human Interface Devices (HID keyboard wedge).
* **Thermal Printing**: System produces standard browser-printable CSS / PDF layouts compatible with 2-inch and 3-inch thermal printers.
* **Data Privacy**: Customer contact details are protected under role-based access; staff accounts cannot export raw phone lists without owner credentials.

---

## 14. Definition of Done (DoD)
- [ ] Legacy tailoring and measurement schemas, services, and UI components safely decoupled and removed.
- [ ] Ruha Aura branding, color tokens, logos, and metadata applied across the application.
- [ ] Product catalog operational with variant matrix and structured attributes (`color`, `size_or_style`, `pack_count`).
- [ ] Physical inventory accounting accurately counts $\text{Available} + \text{Reserved} + \text{Allocated} + \text{ReturnPending} + \text{DamagedQuarantine}$.
- [ ] Late payment handler rechecks available stock before confirmation to prevent overselling.
- [ ] Separate deduplication boundaries enforce `UNIQUE(channel, channel_order_id)` on orders, `UNIQUE(order_id, external_line_id)` on line items, and `UNIQUE(provider, event_id)` on webhooks.
- [ ] Financial module calculates Effective COGS, logistics, customer refunds, and Realized Contribution Profit based on fulfillment movements, retaining visibility of returns and refunds without unfulfilled order inflation.
- [ ] Barcode generator prints scannable thermal labels.
- [ ] Scan-to-pack verification flags mismatched items accurately during packing.
- [ ] Manual courier entry (Courier Name, AWB, Tracking URL) successfully records dispatch info with status `DISPATCHED`.
- [ ] Unchecked-by-default transactional and marketing WhatsApp consent checkboxes implemented at checkout; opt-out updates `marketing_opt_in = false`.
- [ ] WhatsApp notification triggers function with error logging, opt-out compliance, and at-least-once retry mechanisms.
- [ ] Storefront category navigation, toy age filters, photo gallery, variant selection, "Buy on WhatsApp", order tracking (`/track-order`), cart, checkout, payment verification, failure recovery, and COD operate end-to-end.
- [ ] *(If Phase 1B is enabled for physical store)* In-store single-tender POS billing and immediate stock exit operate end-to-end with verified packed and dispatched quantities.
- [ ] Automated tests, linter, and type checks pass with zero regression errors.
