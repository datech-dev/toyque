# TOYQUE — PIM Implementation Backlog & Test Strategy

## Prioritized Epics & User Stories

### Epic P1: PIM Database Schema, Migrations & Seeded Toy Category Attribute Schemas
- **P1.1:** Extend `prisma/schema.prisma` with hierarchical `ProductCategory` (`parentId`, `code`, `schemaVersion`), `CategoryAttributeDefinition`, `ProductAttributeValue`, `Supplier`, `ProductSupplierLink`, `ProductMedia`, `ProductCompliance`, `ProductShipping`, `ProductSeo`, `ProductFaq`, `ProductBundleItem`, `ChannelListing`, `PimImportJob`, `PimImportRowError`, and `Product` fields (`productCode`, `parentSku`, `subcategoryId`, `manufacturer`, `modelNumber`, `productType`, `shortDescription`, `highlights`, `genderSuitability`, `countryOfOrigin`, `launchDate`, `status`, `deletedAt`, physical dimensions, `boxContents`, `usageInstructions`, `assemblyInstructions`, `warrantySummary`).
- **P1.2:** Run Prisma migration & update `prisma/seed.ts` (non-destructive upsert) with the 10 Toy Category Attribute Schemas (RC Toys, Educational, Soft Toys, Building Blocks, Musical, Board Games, Dolls, Vehicles, Outdoor, Electronic).

### Epic P2: Category & Dynamic Attribute Engine (Backend + Admin UI)
- **P2.1:** `src/services/pim-category.service.ts` + `src/actions/pim-category.actions.ts`: parent-child category tree, attribute inheritance resolver, schema validation engine (`validateDynamicAttributes()`), and schema versioning.
- **P2.2:** `/products/categories` Admin UI: manage categories/subcategories and configure dynamic attribute schemas (add/edit/reorder fields, data types, units, dropdown values, filterable/searchable flags).

### Epic P3: Guided 9-Tab Product Admin Experience & Channel Listings
- **P3.1:** `src/services/pim-product.service.ts` + `src/actions/pim-product.actions.ts`: full transactional create/update/duplicate/soft-archive, SKU uniqueness, live margin calculation, audit logging, and `ChannelListing` readiness scorer.
- **P3.2:** Upgrade `/products/new` & `/products/[id]/edit` with the 9-tab guided PIM interface (Basic, Specs + Dynamic Category Attrs, Media, Variants/Bundles, Pricing, Inventory/Supplier, Compliance, Shipping, SEO & Channels) + `/products` status tabs (`DRAFT`, `PENDING_APPROVAL`, `ACTIVE`, `INACTIVE`, `ARCHIVED`) & bulk actions.

### Epic P4: Dynamic 11-Sheet Excel Template Generator & Export
- **P4.1:** Install `exceljs` and build `src/services/pim-excel.service.ts` generating Blank Template, Sample-Populated Template (5 toy categories), and Live Catalog Export with Excel tables, frozen headers, data-validation dropdowns, formula-injection sanitization, and dynamic category attribute columns/rows.
- **P4.2:** `/api/pim/excel/template` & `/api/pim/excel/export` route handlers with RBAC (`OWNER`/`ADMIN`).

### Epic P5: Bulk Excel Import Workflow, Dry-Run, Error Reports & Background Worker
- **P5.1:** `src/services/pim-import.service.ts`: `.xlsx` magic-byte & header/version validation, row-by-row validation across all data sheets, duplicate/SKU checks, dry-run preview (`PimImportJob` + `PimImportRowError`), and downloadable error workbook.
- **P5.2:** Controlled commit engine (`CREATE_ONLY`, `UPDATE_EXISTING`, `UPSERT_SAFE`) with chunked transactions and `PIM_BULK_IMPORT` outbox worker integration for large files + `/products/import-export` Admin Workbench UI.

### Epic P6: Storefront PDP, Dynamic Attribute Filters & Security Isolation
- **P6.1:** Update `storefront.service.ts` public DTO mappers to expose highlights, box contents, physical & dynamic category specs, safety/BIS warnings, FAQs, media (videos/manuals/angle images), delivery/return info, while strictly omitting supplier/purchase cost/margin.
- **P6.2:** Enhance `/shop` & `CatalogFilterBar` with dynamic `isFilterable` category attributes, and upgrade `ProductDetailView` with the full customer experience sections.

### Epic P7: Automated Test Suite & Documentation
- **P7.1:** Unit tests (attribute schema inheritance/validation, formula-injection sanitizer, margin math, Excel round-trip parsing, channel readiness).
- **P7.2:** Integration & E2E tests (admin category schema + 9-tab product creation, dry-run vs commit bulk import, storefront public data isolation).
- **P7.3:** Update `docs/DATABASE.md`, `docs/ARCHITECTURE.md`, and `docs/TESTING.md`.

---

## Test Strategy
1. **Unit Tests (`vitest`):** Dynamic attribute validator, category inheritance, formula-injection escaping, volumetric weight & margin math, Excel buffer generation & parsing, channel readiness scoring.
2. **Integration Tests:** Transactional PIM CRUD, duplicate/archive, dry-run non-mutation guarantee, controlled update modes, RBAC & public DTO projection stripping sensitive fields.
3. **E2E (`playwright`):** Admin category schema -> product creation -> storefront PDP & filter verification.
4. **Build & Lint:** `npx tsc --noEmit`, `npm run lint`, `npm run build` (on non-OneDrive/CI or clean distDir).
