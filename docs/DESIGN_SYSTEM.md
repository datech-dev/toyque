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

## 3. Storefront Color Palette (Toyque — Cheerful Parent-Friendly Retail)

The public storefront (`src/app/(storefront)`) uses a crisp white canvas paired with deep navy ink, sunny yellow CTAs, and soft sky-blue storytelling bands:

| Token Name | Canonical HEX | Purpose / Usage |
| :--- | :--- | :--- |
| `--fk-paper` / `--background` | `#FFFFFF` | Primary crisp white canvas and product card surfaces |
| `--fk-ink` / `--foreground` | `#1E2251` | Deep navy for headings, body text, announcement bar, trust bar, footer, and "Buy it now" CTA |
| `--fk-ink-soft` | `#4A4F78` | Muted slate-indigo for subtitles, breadcrumbs, and secondary copy |
| `--fk-sun` | `#FFC93C` | Primary sunny yellow for "Add to cart", "SHOP NOW", search submit, and scroll-to-top FAB |
| `--fk-sun-deep` | `#F5B400` | Hover state for primary sunny yellow CTAs |
| `--fk-coral` | `#E8473D` | Low-stock urgency pills (`rgba(232, 71, 61, 0.07)` bg) and alert badges |
| `--fk-grass` | `#1FA86A` | Positive stock / WhatsApp-adjacent success accent |
| `--fk-sky` | `#EDF3FF` | Soft sky-tint background for the Brand/Founder Story split section and subtle fills |
| `--fk-line` / `--border` | `#E2E5F0` | Subtle cool-gray hairline borders and dividers |
| `--fk-radius` | `14px` | Standard border radius for cards, primary buttons, and hero/category banners |
| `--fk-radius-sm` | `10px` | Smaller radius for inputs, pills, and secondary containers |

### Storefront Typography
* **Headings**: `Nunito` (Weights: `700 Bold`, `800 ExtraBold`, `900 Black`), tight tracking `-0.01em`
* **Body & Product Titles**: `Nunito Sans` (Weights: `400 Regular`, `600 SemiBold`, `700 Bold`, `800 ExtraBold`)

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

