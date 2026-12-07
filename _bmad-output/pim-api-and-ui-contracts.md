# TOYQUE — PIM API Contracts, Excel Workbook Spec & UI Flows

## 1. API Endpoints & Server Actions

### A. Category & Dynamic Attribute Engine (`/api/pim/categories` & `src/actions/pim-category.actions.ts`)
- `GET /api/pim/categories`: Returns hierarchical category tree (`parentId`, `children`, `schemaVersion`, `_count.products`).
- `POST /api/pim/categories`: Create category/subcategory (`OWNER`/`ADMIN`).
- `GET /api/pim/categories/[id]/attributes`: Returns effective attributes (inherited from parent chain + own `CategoryAttributeDefinition`s, ordered by `displayOrder`).
- `PUT /api/pim/categories/[id]/attributes`: Upsert/reorder attribute definitions and bump `schemaVersion` (`OWNER`/`ADMIN`).

### B. Product Master & 9-Tab PIM CRUD (`src/actions/pim-product.actions.ts`)
- `createPimProductAction(payload)`: Validates basic info, dynamic category attributes against effective schema, variants, media, compliance, shipping, SEO, FAQs, bundle items, and channel listings inside a single Prisma transaction + `AuditLog`.
- `updatePimProductAction(id, payload)`: Partial/tab-safe update with optimistic version/audit trail.
- `duplicatePimProductAction(id)`: Clones product master with `-COPY` SKU/slug in `DRAFT` status.
- `archivePimProductAction(id)`: Soft-deletes (`status: ARCHIVED`, `deletedAt: new Date()`, `isActive: false`) while preserving historical orders.
- `checkSkuUniquenessAction(sku, excludeVariantId?)`: Live inline validation.

### C. Bulk Excel Import / Export (`/api/pim/excel/*`)
- `GET /api/pim/excel/template?mode=blank|sample`: Streams dynamically generated 11-sheet `.xlsx` workbook (`ADMIN`/`OWNER`).
- `GET /api/pim/excel/export?categoryId=&status=`: Exports existing catalog to the exact 11-sheet compatible `.xlsx` format with formula-injection sanitization (`OWNER`/`ADMIN`).
- `POST /api/pim/excel/validate`: Accepts `.xlsx` upload (max 15 MB, magic-byte `PK` ZIP signature verified), runs full dry-run validation, creates `PimImportJob(status: PREVIEW_READY)` + `PimImportRowError[]`, returns summary (`totalRows`, `validRows`, `warningRows`, `errorRows`, `errors[]`).
- `POST /api/pim/excel/commit`: Body `{ jobId, importMode: "CREATE_ONLY" | "UPDATE_EXISTING" | "UPSERT_SAFE", requireAllValid: boolean }`. Commits synchronously for <= 100 rows or enqueues `PIM_BULK_IMPORT` outbox job for > 100 rows.
- `GET /api/pim/excel/jobs/[jobId]` & `GET /api/pim/excel/jobs/[jobId]/errors`: Poll progress & download `.xlsx` error report.

### D. Channel Listings (`src/actions/pim-channel.actions.ts`)
- `upsertChannelListingAction(productId, channel, overrides)`: Saves channel-specific title, description, price, promo price, category mapping, external listing ID, and computes `readinessScore` (0–100) + missing-field checklist for `WEBSITE_DIRECT`, `AMAZON_INDIA`, `FLIPKART`, `MEESHO`, `INSTAGRAM`.

---

## 2. Mandatory 11-Sheet Master Excel Workbook Specification

| # | Sheet Name | Purpose & Key Columns |
| :--- | :--- | :--- |
| 1 | `Read Me` | Version (`PIM-XLSX-v1.0`), mandatory (`*`) vs optional legend, unit rules, import modes, and sheet guide. |
| 2 | `Product Master` | `product_code*`, `parent_sku*`, `name*`, `category_code*`, `subcategory_code`, `brand`, `manufacturer`, `model_number`, `product_type*`, `short_description`, `long_description`, `highlights`, `age_group*`, `gender_suitability`, `country_of_origin*`, `launch_date`, `status*`, `box_contents`, `warranty_summary`, `assembly_requirement`, `length_cm`, `width_cm`, `height_cm`, `net_weight_g`, `material`, `colour`, `finish`, `piece_count`. |
| 3 | `Category Attributes` | `parent_sku*`, `category_code*`, `attribute_code*`, `attribute_value*`, `unit` (validated dynamically against `CategoryAttributeDefinition`). |
| 4 | `Product Variants` | `parent_sku*`, `variant_sku*`, `variant_name*`, `color`, `size_or_style`, `pack_count`, `barcode_ean`, `mrp*`, `selling_price*`, `promotional_price`, `available_quantity*`, `reorder_threshold`, `is_active*`. |
| 5 | `Product Media` | `parent_sku*`, `variant_sku`, `media_type*` (`MAIN`, `FRONT`, `BACK`, `SIDE`, `TOP`, `LIFESTYLE`, `PACKAGING`, `SIZE_COMPARISON`, `VIDEO`, `MANUAL`), `media_url*`, `alt_text`, `sort_order*`, `is_primary`. |
| 6 | `Pricing & Inventory` | `variant_sku*`, `purchase_cost`, `packaging_cost`, `shipping_cost`, `gst_rate*`, `hsn_code*`, `coupon_eligible`, `warehouse_name`, `bin_rack_location`, `supplier_code`, `supplier_sku`, `purchase_date`, `batch_number`. |
| 7 | `Compliance` | `parent_sku*`, `bis_applicable*`, `bis_licence_ref`, `verification_status`, `manufacturer_importer*`, `age_warning`, `choking_hazard`, `small_parts_warning`, `battery_safety`, `label_requirements`, `document_url`. |
| 8 | `Shipping` | `parent_sku*`, `pkg_length_cm*`, `pkg_width_cm*`, `pkg_height_cm*`, `actual_weight_g*`, `shipping_class*`, `fragile_flag`, `dispatch_sla_hours`, `shipping_eligible`, `return_eligible`, `return_window_days`. |
| 9 | `Channel Listings` | `parent_sku*`, `channel*` (`WEBSITE_DIRECT`, `AMAZON_INDIA`, `FLIPKART`, `MEESHO`, `INSTAGRAM`), `external_listing_id`, `title_override`, `description_override`, `price_override`, `promo_price_override`, `channel_category`, `publication_status*`. |
| 10 | `Dropdown Values` | Controlled reference lists (Categories, Subcategories, Age Groups, Gender, Product Types, Statuses, Media Types, Shipping Classes, Channels, Verification Statuses) powering Excel Data Validation dropdowns. |
| 11 | `Import Errors_Results` | Output sheet populated in error-report downloads (`sheet_name`, `row_number`, `column_name`, `sku_ref`, `severity`, `message`). |

---

## 3. Guided 9-Tab Product Admin UI Flow
1. **Basic Info** (Name, Parent SKU, Category/Subcategory selector, Brand, Type, Age, Origin, Status)
2. **Specifications** (Physical dimensions/weight/material + **Dynamic Category Attributes** auto-loaded from selected category & parent chain)
3. **Media** (Main/Front/Back/Side/Top/Lifestyle/Packaging/Size Comparison/Video/Manual with drag-reorder & alt text)
4. **Variants & Bundles** (SKU, Barcode, Swatch/Size/Pack matrix, or Bundle Component SKU picker)
5. **Pricing & Tax** (MRP, Selling Price, Promo Price, GST/HSN + Owner/Admin-only Purchase Cost, Packaging, Shipping, Live Margin %)
6. **Inventory & Supplier** (Warehouse, Bin/Rack, Reorder Threshold, Supplier link, Batch, Stock Ledger link)
7. **Compliance & Safety** (BIS/ISI licence, Verification Status, Warnings, Supporting Docs)
8. **Shipping & Returns** (Packed L/W/H, Auto Volumetric Weight, Fragile, Dispatch SLA, Return Window)
9. **SEO & Channel Listings** (SEO Title/Meta/Slug/Keywords/Synonyms + per-channel override cards for Website, Amazon, Flipkart, Meesho, Instagram with Readiness Score)
