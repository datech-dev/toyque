# Code Style & Conventions — Ruha Aura

## 1. General Principles
* **Readability Over Cleverness**: Code must be straightforward and readable. Avoid obscure language idioms.
* **Focused Single Responsibility**: Each function, server action, or component must fulfill exactly one well-defined responsibility.
* **Reuse Established Patterns**: Reuse existing UI primitives, Zod validation schemas, and database helper utilities rather than creating duplicate one-off helpers.
* **Zero Dead Code**: Unused imports, orphaned tailoring references, and commented-out code blocks must be removed.

---

## 2. Naming & Filename Conventions

| Entity Type | File / Code Convention | Examples |
| :--- | :--- | :--- |
| **React Component Files** | `PascalCase.tsx` | `ProductCard.tsx`, `ScanToPackView.tsx`, `AgeFilterBar.tsx` |
| **Reserved Next.js Files** | Exact reserved names | `page.tsx`, `layout.tsx`, `loading.tsx`, `error.tsx`, `not-found.tsx`, `route.ts` |
| **All Other Source Files**| `kebab-case.ts` | `order.service.ts`, `inventory.actions.ts`, `outbox-worker.ts` |
| **Functions & Methods** | `camelCase` | `calculateRealizedProfit()`, `reserveVariantStock()` |
| **Variables & Props** | `camelCase` | `availableQuantity`, `isPacked` |
| **Constants & Enums** | `UPPER_SNAKE_CASE` | `MAX_CHECKOUT_TTL_MINUTES`, `ORDER_STATUSES` |
| **Database Tables** | `snake_case` plural | `product_variants`, `outbox_jobs` |
| **Database Columns** | `snake_case` | `cost_price`, `packed_quantity` |
| **API Endpoints** | `kebab-case` | `/api/webhooks/whatsapp`, `/api/orders/csv-ingest` |

---

## 3. Directory Structure & Execution Boundaries

```
src/
├── actions/         # Server Actions: Authenticated mutation gateways (parse Zod, call services)
├── app/             # Next.js App Router (pages, layouts, route handlers)
├── components/      # React UI components (PascalCase filenames)
│   ├── dashboard/   # Dashboard widgets, order feed, scan-to-pack views
│   ├── storefront/  # Customer catalog, cart drawer, age-filter pills, variant selectors
│   └── ui/          # Headless primitives (buttons, dialogs, inputs)
├── context/         # Client-side React context (CartContext, POSContext)
├── lib/             # Core utilities (prisma.ts, auth.ts, validations/)
├── services/        # Domain Services (Pure server-side business & financial logic)
├── types/           # Shared TypeScript interfaces
└── workers/         # Long-running background workers (outbox-worker.ts)
```

### Data Access & Component Boundaries:
1. **Server Components**: May read data directly through server-only domain services (`src/services/`).
2. **Mutations**: Must execute strictly via **Server Actions** (`src/actions/`) or authenticated **Route Handlers** (`src/app/api/`).
3. **Client Components (`"use client"`)**: Must **never** import database clients (`@/lib/prisma`) or server-only services. Client components call Server Actions or fetch authenticated API endpoints.

---

## 4. Import Ordering Standards

### A. Server-Side File (`src/actions/order.actions.ts` / `src/services/order.service.ts`)
```typescript
// 1. Next.js Server Core
import { notFound, redirect } from "next/navigation";
import { headers } from "next/headers";

// 2. Third-Party Libraries
import { z } from "zod";
import { format } from "date-fns";

// 3. Internal Libraries & Config
import { prisma } from "@/lib/prisma";
import { cn, formatCurrency } from "@/lib/utils";

// 4. Domain Services
import { allocateReservedStock } from "@/services/inventory.service";
import { enqueueOutboxJob } from "@/services/outbox.service";

// 5. Types
import type { Prisma } from "@prisma/client";
import type { OrderWithItems } from "@/types/order";
```

### B. Client-Side File (`"use client"` — `src/components/storefront/CartDrawer.tsx`)
```typescript
"use client";

// 1. React Core
import React, { useState, useEffect, useCallback } from "react";

// 2. Next.js Client Navigation & Assets
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";

// 3. Third-Party Client UI & Icons
import { ShoppingBag, X, Plus, Minus, ArrowRight } from "lucide-react";

// 4. Context & Client Utilities
import { useCart } from "@/context/CartContext";
import { cn, formatCurrency } from "@/lib/utils";

// 5. Server Actions (Invoked as async functions, never importing services directly)
import { initiateCheckoutAction } from "@/actions/order.actions";

// 6. UI Primitives (PascalCase)
import { Button } from "@/components/ui/Button";

// 7. Types
import type { CartItem } from "@/types/cart";
```

---

## 5. Transaction Ownership & Network Call Boundaries

### Transaction Client Propagation
When a business operation spans multiple services (e.g., `OrderService` delegating stock reservation to `InventoryService` and message queuing to `OutboxService`):
* The caller manages transaction ownership and passes the **Prisma Transaction Client** down:
  ```typescript
  export async function confirmOrder(orderId: string) {
    return await prisma.$transaction(async (tx: Prisma.TransactionClient) => {
      // Pass the same `tx` instance through all participating service methods
      await inventoryService.allocateReservedStock(orderId, tx);
      await orderService.updateOrderStatus(orderId, "CONFIRMED", tx);
      await outboxService.enqueueConfirmationNotification(orderId, tx);
    });
  }
  ```

### Zero External Network Calls Inside Database Transactions
* **Strict Rule**: External network requests (WhatsApp Cloud API, payment gateway HTTP endpoints, courier APIs) must **never** be executed within an active database transaction.
* Holding a database transaction open while awaiting an external HTTP response exhausts the connection pool and creates catastrophic locking delays.
* **Pattern**: Enqueue an event record into `outbox_jobs` inside the transaction. The dedicated background worker (`src/workers/outbox-worker.ts`) reads the committed record and executes the external HTTP call asynchronously.

---

## 6. Monetary Representation & Precision Standards

* **Domain Services & Database**: All monetary values are strictly represented as **Prisma `Decimal`** instances (via `Decimal(12, 2)`). Native JavaScript floating-point numbers (`number`) are forbidden for financial arithmetic.
* **Serialization Across Client/Server Boundaries**:
  - When returning monetary values to Client Components or API responses, convert `Decimal` instances to **strings with two fixed decimal places** (e.g., `"199.00"`).
  - This avoids floating-point precision loss during JSON serialization.
* **Rounding Rule**:
  - Use **Round-Half-Up** (`ROUND_HALF_UP`) to 2 decimal places.
  - Rounding is applied **only once at final calculation of totals and taxes**, never prematurely on intermediate line-item multiplications.

---

## 7. Formatting, Linting & Type Checking
* **Formatter**: `prettier` with standard 2-space indentation, trailing commas, and 100-character line width.
* **Linter**: `eslint` configured with Next.js core web vitals and strict TypeScript checks (`@typescript-eslint/recommended`).
* **Type Checking**: TypeScript configured in strict mode (`"strict": true` in `tsconfig.json`). Zero untyped `any` allowed in domain and action boundaries.
* **Commands**:
  - Format check: `npx prettier --check .`
  - Lint: `npm run lint`
  - Type check: `npx tsc --noEmit`

---

## 8. Error Handling Pattern
* **Predictable Domain Exceptions**: Services throw explicit typed domain errors: `InsufficientStockError`, `OrderExpiredError`, `InvalidBarcodeError`.
* **Server Action Standardization**: Server Actions catch domain errors and return a typed, serializable result:
  ```typescript
  export type ActionResult<T> = 
    | { success: true; data: T }
    | { success: false; error: string; code?: string };
  ```
* Raw database error messages and stack traces must never be exposed to the client.

---

## 9. Do's and Don'ts

### DO:
* Use atomic `$transaction` blocks for all multi-table mutations.
* Sort variant IDs deterministically before acquiring `FOR UPDATE` row locks.
* Mask phone numbers in application error logs.
* Check `is_active` and `token_version` on all staff requests.
* Preserve Next.js reserved filenames (`page.tsx`, `layout.tsx`, `loading.tsx`, `error.tsx`, `not-found.tsx`, `route.ts`).

### DON'T:
* Commit passwords, secrets, or test API tokens to git.
* Write inline SQL without parameterized values.
* Hardcode customer messaging copy in components (use centralized templates).
* Import server-only code (`@/lib/prisma`) inside Client Components (`"use client"`).
