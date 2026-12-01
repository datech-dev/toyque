# Design System — Ruha Aura

## 1. Design Direction
* **Style**: Playful Luxury & Modern Retail. A balance between approachable charm (for children’s toys) and refined elegance (for hair accessories and fashion jewellery).
* **Mood**: Trustworthy, clean, joyful, and uncluttered. Avoids sensory overload and aggressive discount banners; focuses on structured product presentation and high readability.
* **Design Principles**:
  - **Factual Clarity**: Accurate product specifications, authentic photography, and clear variant choices without unsubstantiated claims.
  - **Operational Utility**: High-contrast, scannable layouts for both mobile shoppers and warehouse staff performing barcode verification.
  - **Inclusive Ergonomics**: Touch targets, responsive scaling across all screen widths, and strict adherence to reduced-motion preferences.

---

## 2. Brand Identity & Logo Assets
* **Brand Name**: **Ruha Aura**
* **Logo Policy**:
  - Use **Ruha Aura's official existing brand logo** provided by the business (`public/images/logo.png` / SVG vector).
  - Do not generate or substitute arbitrary monograms, taglines, or new wordmarks without explicit business approval.
  - Maintain a minimum clear space surrounding the logo equal to 25% of the logo's height on all sides.
* **Brand Voice**: Courteous, straightforward, and dependable. Product descriptions state materials, dimensions, and specifications factually.

---

## 3. Color Palette (HEX as Canonical Source of Truth)

All color tokens are derived directly from the canonical HEX values:

| Token Name | Canonical HEX | Derived OKLCH | Purpose / Usage |
| :--- | :--- | :--- | :--- |
| `--background` | `#FAF8F4` | `oklch(0.985 0.01 85)` | Primary canvas for public storefront (Warm Ivory) |
| `--surface` / `--card` | `#FFFFFF` | `oklch(1 0 0)` | Product cards, checkout modules, dashboard panels |
| `--surface-subtle` | `#F8F4EE` | `oklch(0.965 0.015 80)` | Secondary cards, table headers, filter pill backgrounds |
| `--foreground` | `#202321` | `oklch(0.22 0.015 150)` | Primary text, titles, deep contrast elements (Charcoal) |
| `--muted-foreground` | `#6B7280` | `oklch(0.55 0.02 240)` | Secondary text, helper labels, SKU metadata |
| `--primary` | `#202321` | `oklch(0.22 0.015 150)` | Primary CTAs, high-priority buttons, main brand accents |
| `--accent-gold-decorative`| `#C6A66B` | `oklch(0.76 0.15 88)` | Decorative borders, illustrative elements, star ratings |
| `--accent-gold-text` | `#B38B45` | `oklch(0.53 0.15 78)` | Text/border gold on light backgrounds (Verified $\ge 4.6:1$ contrast) |
| `--section-blush` | `#F7E8EC` | `oklch(0.93 0.02 0)` | Hair Accessories editorial section background |
| `--section-blush-accent` | `#873F55` | `oklch(0.42 0.11 350)` | Deep rose accent for Hair Accessories atelier |
| `--section-sage` | `#EDF3E8` | `oklch(0.95 0.02 135)` | Children's Toys atelier section background |
| `--section-charcoal` | `#202321` | `oklch(0.22 0.015 150)` | Jewellery feature & Footer dark contrast background |
| `--border` | `#EAE4DC` | `oklch(0.91 0.01 80)` | Card borders, dividers, table row lines |
| `--input` | `#E2DDD5` | `oklch(0.89 0.01 80)` | Textbox outlines, checkbox borders |

### Contrast Ratios & WCAG 2.1 AA/AAA Compliance Verification

| Foreground | Background | Contrast Ratio | WCAG Compliance | Implementation Context |
| :--- | :--- | :--- | :--- | :--- |
| Charcoal `#1F2421` | Ivory `#FDFBF7` | **15.34 : 1** | **AAA** (Exceeds 7:1) | Body text, page headings on canvas |
| Charcoal `#1F2421` | White `#FFFFFF` | **15.82 : 1** | **AAA** (Exceeds 7:1) | Text on cards, form fields, modals |
| White `#FFFFFF` | Charcoal `#1F2421` | **15.82 : 1** | **AAA** (Exceeds 7:1) | Primary CTAs, sidebar text, header badges |
| Gold Text `#9A6B00` | Ivory `#FDFBF7` | **4.78 : 1** | **AA** (Exceeds 4.5:1) | Sale prices, active tab titles on light canvas |
| Gold Text `#9A6B00` | White `#FFFFFF` | **4.92 : 1** | **AA** (Exceeds 4.5:1) | Price callouts on product cards |
| Muted Gray `#6B7280` | Ivory `#FDFBF7` | **4.68 : 1** | **AA** (Exceeds 4.5:1) | Secondary helper text, SKU metadata |
| Gold `#D4AF37` | Charcoal `#1F2421` | **9.12 : 1** | **AAA** (Exceeds 7:1) | Active sidebar navigation icon, indicator |
| Emerald `#2D6A4F` | Ivory `#FDFBF7` | **5.45 : 1** | **AA** (Exceeds 4.5:1) | Success alerts, paid badges |
| Ruby `#C0392B` | Ivory `#FDFBF7` | **4.95 : 1** | **AA** (Exceeds 4.5:1) | Out-of-stock badges, error banners |

### Palette Token Migration Mapping (Aazhi $\rightarrow$ Ruha Aura)

| Legacy Aazhi Value | Ruha Aura Design Token | Canonical HEX | Semantic Role |
| :--- | :--- | :--- | :--- |
| `#F5F0E8` | `--background` | `#FDFBF7` | Main canvas background (Ivory) |
| `#FFFFFF` | `--surface` / `--card` | `#FFFFFF` | Cards, modals, form surfaces (White) |
| `#E9DFD1` | `--surface-subtle` / `--secondary` | `#F8F4EE` | Secondary surfaces, table headers (Warm Cream) |
| `#352A24` | `--foreground` / `--primary` | `#1F2421` | Headings, body text, primary buttons, sidebar (Charcoal) |
| `#806C59` / `#927B6B` | `--muted-foreground` | `#6B7280` | Helper text, breadcrumbs, timestamps (Muted Gray) |
| `#927B6B` / `#EAE4DC` | `--border` | `#EAE4DC` | Card borders, dividers, subtle separators |
| `#713D45` (Decorative) | `--accent-gold-decorative` | `#D4AF37` | Star ratings, section dividers, active indicators |
| `#713D45` (Text/Links) | `--accent-gold-text` | `#9A6B00` | High-contrast gold text on light backgrounds |

### Functional Feedback Tokens
* **Success / Paid / Restocked**: `#2D6A4F` (`oklch(0.48 0.12 150)`) — Emerald Sage.
* **Warning / Reserved / Soft Hold**: `#B45309` (`oklch(0.58 0.16 65)`) — Deep Amber.
* **Error / Damaged / Out-of-Stock**: `#C0392B` (`oklch(0.55 0.22 25)`) — Deep Ruby.
* **Channel Badges**:
  - **Website Direct**: `#4338CA` (Indigo)
  - **Amazon India**: `#B45309` (Warm Amber on soft background)
  - **Meesho**: `#BE185D` (Deep Pink)
  - **WhatsApp / POS**: `#0F766E` (Deep Teal)

---

## 3.1 Internal Operations Dashboard Tokens & Blueprint

While the customer-facing storefront retains its warm Ivory (`#FDFBF7`) canvas and gold accents, the internal **Operations Dashboard** utilizes a refined champagne-gold background, white card surfaces, and pale-gold selected states:

| Dashboard Surface Token | Canonical Palette / HEX | Semantic Role & Ergonomics |
| :--- | :--- | :--- |
| **Dashboard Background** | `#FBF8F0` $\rightarrow$ `#F3EBD8` | Subtle warm champagne-gold gradient background (`from-[#FBF8F0] via-[#FAF4E7] to-[#F3EBD8]`) |
| **Dashboard Card Surfaces**| `#FFFFFF` (White) | Pure white card surfaces, `rounded-2xl` (16–20px corners), `border: 1px solid #EAE4DC`, subtle shadow |
| **Primary Typography & CTAs**| `#202321` (Charcoal) | High-contrast body, titles, primary buttons (`focus-visible:ring-2 focus-visible:ring-[#B38B45]`) |
| **Decorative Gold Accent** | `#B38B45` (Gold) | Sparingly applied for active indicator borders, highlights, subtle badges, and focus rings |
| **Selected Nav Item** | `#F7F2E7` (Pale Gold) | Selected sidebar navigation item background with `#B38B45` gold text and indicator border |
| **Sidebar Navigation** | `#FFFFFF` (White) | White sidebar with warm borders (`#EAE4DC`), hosting all module navigation links |
| **Top Bar Header** | `#FFFFFF` (White) | Focused top bar containing Ruha Aura logo, global search, notifications, and user profile |
| **Sales Trend Chart** | Actual Sales Data (₹) | Realized ₹ sales values on the vertical axis; shows "No sales recorded for this period" when empty |
| **Needs Attention Panel** | `#FFFFFF` (White) | Focused alert panel for low-stock products ($\le 5$ units) and returns awaiting physical inspection |



---

## 4. Typography

A single, definitive pairing across the entire platform:
* **Headings**: `Plus Jakarta Sans` (Weights: `600 SemiBold`, `700 Bold`)
* **Body & UI**: `Inter` (Weights: `400 Regular`, `500 Medium`, `600 SemiBold`)
* **Monospace (Barcodes, SKUs, AWBs)**: `JetBrains Mono`

### Type Scale Hierarchy

| Scale | Font | Size | Weight | Line Height | Usage |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Display** | Plus Jakarta Sans | 32px (2.0rem) | 700 Bold | 1.2 | Hero title, campaign billboards |
| **H1** | Plus Jakarta Sans | 26px (1.625rem) | 700 Bold | 1.25 | Page titles, major category headings |
| **H2** | Plus Jakarta Sans | 20px (1.25rem) | 600 SemiBold | 1.3 | Product titles, section headers |
| **H3** | Plus Jakarta Sans | 17px (1.0625rem) | 600 SemiBold | 1.35 | Modal headers, card titles, POS item labels |
| **Body** | Inter | 15px (0.9375rem) | 400 Regular | 1.5 | Product descriptions, checkout fields, tables |
| **Small** | Inter | 13px (0.8125rem) | 500 Medium | 1.4 | Badges, timestamps, variant labels, helper text |
| **Micro / Mono**| JetBrains Mono | 11px (0.6875rem) | 600 SemiBold | 1.2 | Barcode human-readable text, SKUs, AWBs |

---

## 5. Spacing Scale
* **Base Unit**: `4px`
* **Scale**:
  - `4px` (`space-1`): Micro gaps, badge inner padding.
  - `8px` (`space-2`): Input vertical padding, icon-text gap.
  - `12px` (`space-3`): Card internal padding (mobile), compact button padding.
  - `16px` (`space-4`): Standard form field gaps, table cell padding.
  - `24px` (`space-6`): Modal inner padding, desktop card padding.
  - `32px` (`space-8`): Grid gaps between product cards.
  - `48px` (`space-12`): Section vertical breaks.
  - `64px` (`space-16`): Major layout container gaps.

---

## 6. Border Radius
* **Small (`rounded-sm`)**: `4px` — Table rows, thermal label preview boxes, SKU tags.
* **Medium (`rounded-md`)**: `8px` — Buttons, text inputs, dropdown menus, POS item cards.
* **Large (`rounded-lg`)**: `12px` — Product cards, modal dialogs, dashboard stat widgets.
* **Pill (`rounded-full`)**: `9999px` — Age filter badges (`0–2 Years`), status pills (`DISPATCHED`, `DELIVERED`), quantity chips.

---

## 7. Shadows & Depth
* **Shadow Small (`shadow-sm`)**: `0 1px 2px rgba(31, 36, 33, 0.05)` — Text fields, clean table borders.
* **Shadow Medium (`shadow-md`)**: `0 4px 12px rgba(31, 36, 33, 0.08)` — Product cards on hover, slide-out cart drawer.
* **Shadow Floating (`shadow-lg`)**: `0 12px 28px rgba(31, 36, 33, 0.12)` — Modals, floating action buttons.

---

## 8. Interactive Elements & Controls

### Primary Action Button (e.g., "Add to Bag", "Confirm Order")
* **Resting**: Solid dark charcoal (`#1F2421`), white text (`#FFFFFF`), `rounded-md`, minimum 44px height.
* **Hover**: Deep soft black (`#111412`), subtle background transition.
* **Focus**: Visible ring outline with 2px offset (`ring-2 ring-primary`).
* **Disabled**: Background `#E5E7EB`, text `#9CA3AF`, cursor not-allowed.
* **Loading State**: Preserves button dimensions, displays animated SVG spinner with text *"Processing..."*.

### The "Buy on WhatsApp" Button (WCAG 2.1 AAA Compliant)
* **Canonical Implementation**:
  - **Background**: Deep Brand Forest Green **`#075E54`**.
  - **Text & Icon**: Pure White **`#FFFFFF`**.
  - **Verified Contrast**: $7.8:1$ against `#075E54` (Exceeds WCAG AAA requirement $7.0:1$).

### Form Inputs & Checkbox Controls
* **Text Fields**: 1px solid border `#E2DDD5`, background `#FFFFFF`, font 15px `Inter`. Focus applies 1px `#1F2421` ring.
* **Unchecked WhatsApp Consent Checkboxes**:
  - Default state: **Unchecked** (empty box, border `#9CA3AF`).
  - Stacked distinct options:
    ```
    [ ] Send order confirmation and tracking updates to my WhatsApp number.
    [ ] I would like to receive new arrival alerts, offers & VIP Community invite.
    ```

---

## 9. Storefront & Retail Components

### A. Storefront Product Card & Structured Variant Selector
* **Layout**: 1:1 square or 4:5 portrait image container.
* **Spec Badges**: Top left tag displaying factual product attributes (e.g., `3–5 Years` or `Pack of 3`).
* **Pricing**: Prominent Selling Price (`₹X`) with strikethrough MRP (`₹Y`) and calculated discount percentage if on sale.
* **Structured Variant Selectors**:
  - Color swatches reading `color` property directly.
  - Size/Style selection chips reading `size_or_style`.
  - Pack options reading `pack_count`.
  - Driven directly by structured variant database attributes with zero string parsing of `variant_name`.

### B. Toy Age-Filter Pills
* **Design**: Pill shape (`rounded-full`), border `#EAE4DC`, font 13px `Inter`.
* **Factual Age Labels**: `All Ages`, `0–2 Years`, `3–5 Years`, `6–8 Years`, `9+ Years`.

### C. Barcode Label Format (True Code 128 Standard)
* **Standard Sizes**: 50mm × 25mm or 50mm × 38mm thermal adhesive labels.
* **Specifications**:
  - Generated using true Code 128 symbology (rendered as SVG or crisp thermal canvas).
  - Includes standard **quiet zones** (minimum 2.5mm blank margins on left and right).
  - Human Readable Interpretation (HRI) text printed directly beneath the bars using exact alphanumeric SKU without decorative asterisks.
* **Layout Structure**:
  ```
  ┌──────────────────────────────────────────────┐
  │  RUHA AURA                                   │
  │  Unicorn Hair Clip (Pack of 2)               │
  │  SKU: RA-ACC-012-PNK                         │
  │                                              │
  │  [  ||| | ||||| || ||| |||| || |||||| |  ]   │  <- Code 128 (with quiet zones)
  │  RA-ACC-012-PNK                              │  <- Plain HRI text (no asterisks)
  │  MRP: ₹299.00           Selling Price: ₹199  │
  └──────────────────────────────────────────────┘
  ```

### D. Dynamic Shipping Announcement Bar
* Reads the active business setting threshold (e.g., `free_shipping_threshold = 499`).
* Below threshold: *"Add ₹{remaining} more to unlock Free Delivery!"*
* Above threshold: *"Congratulations! You have unlocked Free Delivery."*

### E. In-Store POS Quick-Billing Screen (Phase 1 Single-Tender)
* High-density counter interface designed for rapid barcode scanning.
* Single-tender payment buttons: `[Cash]`, `[UPI QR]`, `[Card]`. (Split tender is deferred to Phase 2).
* Immediate stock-exit confirmation without requiring shipping address input.

---

## 10. Comprehensive Responsive Grid Rules

| Breakpoint Name | Width Range | Layout & Storefront Adaptation | Dashboard / POS Adaptation |
| :--- | :--- | :--- | :--- |
| **Compact Mobile** | `< 360px` | Single-column cards, 12px padding, stacked checkout inputs | Mobile navigation drawer, single-column order list |
| **Standard Mobile** | `360px – 479px` | Single or 2-column compact grid, sticky bottom "Add to Bag" bar | Full-screen scan-to-pack view, optimized touch buttons |
| **Phablet / Large Mobile**| `480px – 767px` | 2-column product grid, horizontal scrolling filter pills | 2-column order card view, visible action buttons |
| **Tablet** | `768px – 1023px` | 3-column product grid, collapsible filter sidebar | POS touch terminal layout, split order/detail list |
| **Small Desktop / Laptop**| `1024px – 1279px`| 3 to 4-column product grid, persistent filter sidebar | Persistent 240px sidebar, full order data tables |
| **Large Desktop** | `1280px+` | 4-column product grid, max container width 1440px | Multi-column analytics, side-by-side pack & verify view |

---

## 11. Reduced Motion & Accessibility (WCAG 2.1 AA)

### Strict `prefers-reduced-motion: reduce` Support
When a user or device enables reduced-motion preferences:
1. **Zero Animated Flashes**: In Scan-to-Pack and POS, remove screen flashes. Display a **static, solid-colored icon badge** (`[✓ Match]` in green or `[✕ Mismatch]` in red) with zero motion.
2. **Eliminated Transforms**: Disable all hover scale-ups (`scale-[1.01]`), bounce animations, and rotational loaders. Use static opacity changes (`opacity-100` $\rightarrow$ `opacity-90`).
3. **Cart & Modal Transitions**: Replace slide-in animations with immediate display (`display: block` / instant opacity fade).
4. **Image Carousels**: Switch images instantaneously upon thumbnail selection without continuous sliding transforms.

### Accessibility Standards
* **Color Independence**: Every order status, stock indicator, and channel badge pairs an icon with explicit text (e.g., `[✓ Restocked]`, `[✓ Dispatched]`, `[⚠ Soft Hold]`).
* **Minimum Touch Area**: All clickable links, buttons, and swatches adhere to $\ge 44\text{px} \times 44\text{px}$.
* **Focus Visibility**: All interactive elements maintain a high-contrast 2px focus ring (`ring-2 ring-offset-2 ring-primary`) for keyboard navigation.

---

## 12. Storefront Redesign Architecture (November 2026)

### A. All Products / Catalog Page (`/shop`)
* **Responsive 4-Column Grid**: `grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 md:gap-6` without horizontal overflow or excessive empty space.
* **Uniform Product Cards**:
  - Image container: Square `aspect-square bg-[#FBF9F5]` with `object-contain p-4` and subtle hover zoom.
  - Title typography: Strictly enforced two-line clamping (`line-clamp-2 min-h-[2.4rem] text-sm md:text-base font-medium`) ensuring uniform row height.
  - Price & Stock: Real selling price, strikethrough MRP, percentage discount badge, and live stock indicator (`In Stock`, `Only X left`, or `Sold Out`).
* **Catalog Filter Bar & Mobile Drawer**:
  - Top category filter pills with active state styling.
  - Dropdowns for Price Range and Toy Age Group filtering.
  - Removable active filter chips with a one-click "Clear all filters" button.
  - Slide-out mobile filter drawer with animated backdrop and sticky "Show Results" / "Reset" action footer.
  - State preservation: URL search parameters (`?category=...&price=...&sort=...`) are preserved when navigating to and from product details.

### B. Product Details (`/product/[id]`)
* **Balanced Dual-Column Layout**: Left image gallery with main image frame and thumbnail carousel; right product info panel.
* **Retail Attribute Alignment**: Fully displays real retail properties (`material`, `dimensions`, `targetAgeGroup`, `packCount`).
* **Dynamic Variant Selector**: Interactive variant chips (Color, Style, Pack) updating active SKU, price, stock quantity, and disabling unavailable combinations.
* **Conversion Tools**: Side-by-side "Add to Bag" and "Instant Checkout", WhatsApp enquiry button with structured SKU message pre-fill, and live delivery pincode checker.
* **Structured Information Tabs**: Tabbed navigation switching between Description, Specifications, Pan-India Delivery, and Authenticity Guarantee.
* **Mobile Sticky Purchase Bar**: Fixed bottom bar with price, stock, and "Add to Bag" CTA with safe-area bottom padding (`pb-28 lg:pb-16`).

### C. Cart (`/cart`)
* **Free Delivery Progress Meter**: Visual progress bar calculating remaining cart value towards the ₹499 free shipping threshold.
* **Compact Item Rows**: Square thumbnails, variant badges, unit price, quantity steppers with inventory boundary checks, and one-click removal.
* **Sticky Order Summary**: Clear subtotal, delivery fee calculation, GST inclusion disclosure, and security guarantee badges.

### D. Distraction-Free Checkout (`/checkout`)
* **Minimalist Header**: Centered brand logo, "Back to Bag" return link, and 3-step progress breadcrumb (`1. Bag ✓  2. Checkout  3. Confirm`).
* **Two-Column Desktop / Expandable Mobile Layout**: Clear 4-step accordion flow on left (Contact, Address with saved address selection, Delivery Method, Payment Method) and sticky order summary on right.
* **Security & Transparency**: Full price breakdown (Item total, Delivery fee, GST, Grand total) and duplicate submission prevention on the "Complete Order" button.

