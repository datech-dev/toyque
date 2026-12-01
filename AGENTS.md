# AI Coding Agent Instructions — Ruha Aura

Turn project documentation into operational instructions. Use the rules mechanism supported by your coding environment and keep these principles centralized.

---

## 1. Project Context
* **Project Name**: **Ruha Aura**
* **Business Model**: Retail E-Commerce & Multi-Channel Operations (Children's Toys, Hair Accessories, and Jewellery).
* **Core Surfaces**:
  1. Public D2C Storefront (`src/app/(storefront)`)
  2. Retail ERP, Barcode POS & Packing Dashboard (`src/app/(dashboard)`)
* **Primary Users**: Online shoppers, store owners, warehouse packing staff, and counter cashiers.

---

## 2. Source of Truth & Repository Layout
* **Repository Layout**:
  - `AGENTS.md` is located at the **repository root** (`/AGENTS.md`).
  - The other seven canonical blueprint documents are located in `/docs`:
    1. `docs/PRD.md` — Product requirements, channel scope, and inventory rules.
    2. `docs/DESIGN_SYSTEM.md` — Colors, typography, component styles, and reduced-motion rules.
    3. `docs/ARCHITECTURE.md` — Layering, concurrency, outbox pattern, and worker runtime.
    4. `docs/DATABASE.md` — Relational schema, check constraints, and safe migration rules.
    5. `docs/SECURITY.md` — Auth guards, webhook HMAC verification, and PII protections.
    6. `docs/CODE_STYLE.md` — Naming conventions, server/client boundaries, and money math.
    7. `docs/TESTING.md` — Concurrency testing, test commands, and definition of done.

**Rule**: Do not contradict these documents without first identifying the conflict and securing clarification.

---

## 3. General Rules
* **Understand Before Modifying**: Inspect existing code before writing or editing.
* **Reuse Established Patterns**: Reuse existing UI primitives, Zod schemas, and database helper utilities.
* **Follow Database Conventions**:
  - Always sort variant IDs deterministically before acquiring `SELECT ... FOR UPDATE` row locks.
  - Never execute external HTTP calls inside an active database transaction; enqueue to `outbox_jobs`.
  - Enforce separate deduplication boundaries: `UNIQUE(channel, channel_order_id)` on orders, `UNIQUE(order_id, external_line_id)` on order lines, and `UNIQUE(provider, event_id)` on webhooks.
* **Follow Security Standards**:
  - Never expose secrets or private environment variables to client bundles.
  - Calculate all prices, shipping fees, and discounts strictly server-side.
  - Verify full 10-digit phone number on order tracking lookups.
  - Invalidate sessions immediately via `users.token_version`.
  - Reject invalid signatures with HTTP 401/403 with zero state changes; record authentic payment amount mismatches as `FAILED` without confirming orders.
* **Zero Legacy Tailoring**:
  - Never re-introduce tailoring, seamstress workbenches, fabric roll tracking, or blouse measurement logic. Ruha Aura is strictly finished-goods retail.

---

## 4. Planning Protocol
Before implementing any non-trivial feature or refactoring task:
1. Inspect the relevant blueprint documentation in `/docs`.
2. Inspect the relevant existing code in the repository.
3. Identify affected files, models, and dependencies.
4. Identify required database schema or API contract updates.
5. Identify required unit/integration tests.
6. Formulate a concise step-by-step implementation plan.

---

## 5. Implementation Rules
* **Make Focused Changes**: Avoid sweeping rewrites of unrelated files.
* **Preserve Working Logic**: Retain existing authentication and customer data structures where reusable.
* **Strict Monetary Handling**: Always use Prisma `Decimal` for currency calculations; serialize to 2-decimal-place strings across API boundaries.
* **Respect Server/Client Boundaries**:
  - Never import `@/lib/prisma` or domain services inside `"use client"` files.
  - Component files must use `PascalCase.tsx`; all other files use `kebab-case.ts`.
  - **Preserve Next.js Reserved Filenames**: Preserve exact framework filenames (`page.tsx`, `layout.tsx`, `loading.tsx`, `error.tsx`, `not-found.tsx`, `route.ts`).

---

## 6. Validation Checklist
* **During Focused Tasks**: Run relevant checks for the modified code (e.g., targeted unit tests or TypeScript check on affected files):
  ```bash
  npx tsc --noEmit
  npm run test -- <target-test-file>
  ```
* **Before Task Completion / Release**: Run the complete quality verification suite:
  ```bash
  # 1. Lint check
  npm run lint

  # 2. Strict type check
  npx tsc --noEmit

  # 3. Unit & integration test execution
  npm run test

  # 4. Playwright End-to-End tests
  npx playwright test

  # 5. Production build verification
  npm run build
  ```

---

## 7. Documentation Maintenance
Update `/docs` whenever code implementation meaningfully alters:
* Product behavior or acceptance criteria.
* Database schema or check constraints.
* API contracts or webhook specifications.
* Architectural data flows or worker tasks.

---

## 8. Conflict Handling
If user requirements, existing code, or blueprint documents conflict:
* **Do not guess or silently choose an arbitrary requirement.**
* State the conflict clearly, cite the competing requirements, and ask for explicit clarification.

---

## 9. Definition of Done (Task Completion Criteria)
A coding task is complete only when:
- [ ] Requirements specified in the blueprint are fully satisfied.
- [ ] Concurrency and database constraints are respected.
- [ ] Targeted tests pass during development; full validation suite passes before release.
- [ ] Next.js production build (`npm run build`) succeeds.
- [ ] No unintended files or dead code remain.
- [ ] Documentation reflects the implemented behavior.

<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
