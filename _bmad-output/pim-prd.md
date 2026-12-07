# TOYQUE — Product Information Management (PIM) & Catalogue Management PRD

**Owners:** Dhinesh Raja & Geetha  
**Channels:** Website (`WEBSITE_DIRECT`), Instagram (`INSTAGRAM`), Amazon India (`AMAZON_INDIA`), Flipkart (`FLIPKART`), Meesho (`MEESHO`), In-Store POS (`POS_STORE`)  
**Status:** Draft for Architecture Gate Approval  

---

## 1. Vision & Business Objectives
Establish a centralized **Product Information Management (PIM)** domain inside the existing TOYQUE Next.js + PostgreSQL + Prisma platform as the single source of truth for all toy, hair accessory, and jewellery product data. The system must eliminate spreadsheet drift across 5 sales channels, enforce child-safety/BIS compliance before publication, enable rapid bulk onboarding via a dynamically generated 11-sheet Excel workbook, and keep internal purchasing/supplier/margin data strictly isolated from public storefront APIs.

---

## 2. Personas & RBAC Matrix
| Persona | Role(s) | Capabilities |
| :--- | :--- | :--- |
| **Business Owners** | `OWNER` | Full PIM access, supplier/cost/margin visibility, bulk import approval, channel pricing, compliance sign-off, hard/soft archive. |
| **Catalogue / Ops Manager** | `ADMIN` | Create/edit products, manage categories & dynamic attribute schemas, run bulk Excel import/export, manage channel listings (cost/margin visibility configurable per `SECURITY.md`). |
| **Warehouse / Merchandising Staff** | `STAFF` | View products, update stock/bin/rack locations, upload product media, view public specs (no purchase cost or supplier margin access). |
| **Online Shoppers** | `CUSTOMER` / Guest | View public storefront PDP (images, videos, specs, safety warnings, box contents, FAQs, ratings, delivery estimate, return policy) and filter by category attributes. |

---

## 3. Comprehensive Product Data Scope (A–J)

### A. Basic Information
- Product Name, Internal Product ID, Parent SKU, Category, Subcategory (hierarchical), Brand, Manufacturer, Model Number, Product Type (`SIMPLE`, `VARIANT_PARENT`, `BUNDLE`, `KIT`), Short Description, Long Description, Key Highlights (`String[]`), Age Group, Gender Suitability (`UNISEX`, `BOYS`, `GIRLS`, `NEUTRAL`), Country of Origin, Launch Date, Product Status (`DRAFT`, `PENDING_APPROVAL`, `ACTIVE`, `INACTIVE`, `ARCHIVED`), Soft-delete timestamp (`deletedAt`).

### B. Media
- Multi-type media (`ProductMedia`): `MAIN`, `ADDITIONAL`, `FRONT`, `BACK`, `SIDE`, `TOP`, `LIFESTYLE`, `PACKAGING`, `SIZE_COMPARISON`, `VIDEO`, `MANUAL`.
- Fields: `url`, `mediaType`, `altText`, `sortOrder`, `isPrimary`, optional `variantId`, MIME/size metadata.

### C. Physical Specifications
- Length, Width, Height, Dimensions Unit (`cm` / `mm` / `in`), Net Weight (g/kg), Material, Colour, Shape, Finish, Portability, Assembly Requirement (`NONE`, `SIMPLE`, `ADULT_REQUIRED`), Piece Count.

### D. Category-Based Dynamic Attribute Engine
- Hierarchical `ProductCategory` (`parentId`, `code`, `attributeSchemaVersion`).
- Reusable `CategoryAttributeDefinition` per category with inheritance from parent categories:
  - `code`, `name`, `label`, `dataType` (`TEXT`, `NUMBER`, `DECIMAL`, `BOOLEAN`, `DATE`, `DROPDOWN`, `MULTI_SELECT`, `MEASUREMENT`, `URL`, `DOCUMENT`)
  - `isRequired`, `validationRules` (min/max/regex), `unit`, `allowedValues` (JSON), `isFilterable`, `isSearchable`, `isVisibleOnStorefront`, `displayOrder`, `schemaVersion`.
- Pre-seeded schemas for:
  1. **Remote-Control Toys:** control type, range, frequency, speed, power source
  2. **Educational Toys:** learning outcomes, skills, subject, difficulty
  3. **Soft Toys:** fabric, filling, height, washability
  4. **Building Blocks:** piece count, material, compatibility
  5. **Musical Toys:** sound effects, volume control, music modes
  6. **Board Games:** players, duration, contents
  7. **Dolls:** height, accessories, clothing, movable parts
  8. **Vehicles:** scale, motorized/manual, functions
  9. **Outdoor Toys:** weight capacity, dimensions, usage
  10. **Electronic Toys:** battery type, charging, voltage and power

### E. Pricing (Confidential Financial Isolation)
- Public/Channel: MRP, Selling Price, Discount %, Promotional Price (with start/end dates), Coupon Eligibility, Applicable GST Rate, HSN Code.
- **Internal Only (Admin/Owner):** Purchase Cost, Packaging Cost, Estimated Shipping Cost, Calculated Margin (₹ and %). Never serialized to storefront DTOs or public APIs.

### F. Inventory & Supplier Details
- Per-variant/SKU: SKU, Barcode/EAN, Available, Reserved, Allocated, ReturnPending, DamagedQuarantine, Reorder Threshold, Stock Status.
- Warehouse & Purchasing (Internal Only): Warehouse Name, Bin/Rack Location, Supplier (`Supplier` entity), Supplier SKU, Purchase Date, Batch Number, Inventory Movement History (`InventoryTransaction`).

### G. Compliance & Toy Safety
- `ProductCompliance`: BIS/ISI Certification Applicable (`Boolean`), BIS Licence Reference, Verification Status (`UNVERIFIED`, `PENDING_REVIEW`, `VERIFIED`, `EXPIRED`), Manufacturer/Importer Details, Country of Origin, Age Warning, Choking Hazard Warning, Small-Parts Warning, Battery Safety Warning, Packaging/Label Requirements, Supporting Document URLs.
- **Rule:** Never mark compliance `VERIFIED` without verified document evidence & admin review.

### H. Shipping Profile
- `ProductShipping`: Package Length, Width, Height, Volumetric Weight (auto-calculated `(L*W*H)/5000`), Actual Package Weight, Shipping Class (`STANDARD`, `OVERSIZED`, `HEAVY`, `EXPRESS_ELIGIBLE`), Fragile Flag, Dispatch SLA (hours/days), Shipping Eligibility, Return Eligibility & Return Window Days.

### I. SEO & Searchability
- `ProductSeo`: SEO Title, Meta Description, Slug, Primary Keyword, Secondary Keywords (`String[]`), Tags (`String[]`), Search Synonyms (`String[]`), Canonical Override, Structured Data hints.

### J. Customer Experience & Bundles
- Box Contents (`String[]`), Usage Instructions, Assembly Instructions, Battery Included (`Boolean`) & Battery Details, Warranty Summary, Return Policy Reference, Product FAQs (`ProductFaq[]`), Related Products, Frequently Bought Together, and **Bundles/Kits** (`ProductBundleItem` linking parent bundle SKU to component variant SKUs & quantities).

---

## 4. Acceptance Criteria Summary
1. Admin can create, edit, duplicate, soft-archive, and search products across a 9-tab guided PIM workspace.
2. Selecting a category dynamically renders inherited + category-specific attributes and enforces them in both UI and API.
3. Blank and Sample-Populated Master Excel Workbooks (11 sheets) are generated dynamically from live PIM & category schemas with dropdowns, frozen headers, and zero merged cells in data sheets.
4. Bulk Excel Import supports dry-run validation, preview (valid/warning/error counts), downloadable row-level error report, controlled update modes (`CREATE_ONLY`, `UPSERT_SAFE`, `UPDATE_EXISTING`), chunked/background execution (`PimImportJob`), and formula-injection protection on export.
5. Channel Listings (`WEBSITE_DIRECT`, `AMAZON_INDIA`, `FLIPKART`, `MEESHO`, `INSTAGRAM`) support independent overrides and readiness checks without mutating the core product master.
6. Storefront PDP & `/shop` expose all public specs, safety warnings, FAQs, ratings, and dynamic attribute filters while strictly hiding internal costs, suppliers, and margins.
