# TOYQUE — PIM System Architecture, ERD & Decision Records

## 1. Existing Stack Alignment
- **Framework:** Next.js 16.3.4 (App Router), React 19.2.8, TypeScript 5
- **Database & ORM:** PostgreSQL 16 + Prisma 6.19.3
- **Auth & RBAC:** Auth.js v5 (`next-auth@5.0.0-beta.32`) with `tokenVersion` per-request DB validation
- **Validation & Forms:** `zod` v4 + `react-hook-form`
- **Background Jobs:** Existing `outbox_jobs` + PM2 `toyque-worker` (`scripts/run-outbox-worker.ts`)
- **New Dependency Proposal:** `exceljs` (for server-side `.xlsx` generation with Excel Tables, frozen panes, data validation dropdowns, and streaming/buffer parsing — replacing static CSV-only product import).

---

## 2. Architecture Decision Records (ADRs)

### ADR-001: Hybrid Normalized + Validated JSONB Attribute Model
- **Decision:** Keep core relational entities normalized (`Product`, `ProductVariant`, `ProductCompliance`, `ProductShipping`, `ProductSeo`, `ProductMedia`, `Supplier`, `ChannelListing`), and store category-specific dynamic attribute values in **both** a validated `Product.dynamicAttributes` (`JSONB`) column (for fast storefront filtering) and/or `ProductAttributeValue` relational rows indexed by `(productId, attributeId)`.
- **Rationale:** Pure EAV (`ProductAttributeValue`) is great for referential integrity and schema evolution, while `JSONB` with GIN indexing makes multi-attribute storefront filtering fast without 10+ self-joins. We will use `CategoryAttributeDefinition` as the schema registry and store values in `ProductAttributeValue` + a denormalized `attributesJson` (`Json?`) cache on `Product` updated atomically on write.

### ADR-002: Category Inheritance & Controlled Schema Versioning
- **Decision:** Add `parentId` (self-relation) and `schemaVersion` (`Int @default(1)`) to `ProductCategory`. Child categories inherit all `CategoryAttributeDefinition` rows from their ancestor chain unless overridden by `code`.
- **Rationale:** Avoids duplicating common toy attributes (e.g., "Age Group", "Material") across 20 subcategories while allowing specialized attributes (e.g., "RC Frequency" only under Remote Control Toys).

### ADR-003: ExcelJS Workbook Engine Driven by Live Schema Metadata
- **Decision:** Use `exceljs` in a shared `src/services/pim-excel.service.ts` that reads live `ProductCategory` + `CategoryAttributeDefinition` + `ChannelListing` metadata to generate both:
  1. Blank Master Template (`.xlsx`)
  2. Sample Populated Template (`.xlsx` with 5 toy categories: Soft Toys, RC Cars, Educational Toys, Building Blocks, Musical Toys)
  3. Live Catalog Export (`.xlsx` compatible for round-trip re-import)
- **Security:** All string cells in exports are sanitized against CSV/Excel formula injection (prefixing leading `=`, `+`, `-`, `@`, `\t`, `\r` with `'`).

### ADR-004: Async Background Processing for Large Bulk Imports
- **Decision:** Persist uploaded import metadata and parsed/validated batches in `PimImportJob` + `PimImportRowError`, and enqueue a `PIM_BULK_IMPORT` job in the existing `outbox_jobs` worker (`toyque-worker`) for files exceeding 100 rows (while small dry-runs/imports < 100 rows can preview synchronously and commit in chunked transactions of 25 products).
- **Rationale:** Reuses the existing `FOR UPDATE SKIP LOCKED` PM2 worker without introducing Redis/BullMQ infrastructure.

### ADR-005: Strict Public vs. Private Projection Boundary
- **Decision:** Storefront services (`storefront.service.ts`) must **never** `include` `Supplier`, `costPrice`, `purchaseCost`, `packagingCost`, `shippingCost`, or `margin` fields. All storefront responses pass through explicit public DTO mappers.

---

## 3. Normalized Database ERD (Mermaid)

```mermaid
erDiagram
    ProductCategory ||--o{ ProductCategory : "parent -> subcategories"
    ProductCategory ||--o{ CategoryAttributeDefinition : "defines attributes"
    ProductCategory ||--o{ Product : "categorizes"

    Product ||--o{ ProductVariant : "has variants/SKUs"
    Product ||--o{ ProductMedia : "has media"
    Product ||--o| ProductCompliance : "has compliance"
    Product ||--o| ProductShipping : "has shipping profile"
    Product ||--o| ProductSeo : "has SEO"
    Product ||--o{ ProductAttributeValue : "has dynamic attrs"
    Product ||--o{ ProductFaq : "has FAQs"
    Product ||--o{ ChannelListing : "published to channels"
    Product ||--o{ ProductBundleItem : "bundle parent"

    ProductVariant ||--o{ ProductBundleItem : "component SKU"
    ProductVariant ||--o{ ProductSupplierLink : "sourced from"
    Supplier ||--o{ ProductSupplierLink : "supplies"

    CategoryAttributeDefinition ||--o{ ProductAttributeValue : "validates"
    PimImportJob ||--o{ PimImportRowError : "logs row errors"
```

---

## 4. Key Risks & Mitigations
1. **Excel Template Drift:** Mitigated by generating the 11-sheet workbook dynamically from the exact same Zod/Prisma field registry and `CategoryAttributeDefinition` rows used by the API.
2. **Accidental Overwrites on Bulk Re-Import:** Mitigated by requiring an explicit `importMode` (`CREATE_ONLY`, `UPDATE_EXISTING`, `UPSERT_SAFE`), supporting `dryRun: true` by default, and skipping blank optional cells unless `__CLEAR__` is explicitly specified.
3. **Compliance Misrepresentation:** `ProductCompliance.verificationStatus` defaults to `UNVERIFIED` and cannot be set to `VERIFIED` without a supporting document URL/reference and `OWNER`/`ADMIN` action.
4. **Channel Listing Desync:** Channel-specific overrides live in `ChannelListing` (`channel`, `externalListingId`, `titleOverride`, `priceOverride`, `readinessScore`, `syncStatus`) so marketplace edits never corrupt the central `Product` master.
