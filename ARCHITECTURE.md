# WrenchOS — Architecture

This document captures the data model and the key architectural decisions,
especially around money and (later) payments. It is updated as each feature
slice lands.

## Guiding principles

1. **Reliability over cleverness.** A POS that double-charges or loses a sale is
   far worse than a slow one. Money-moving and stock-moving operations run in DB
   transactions; payments use idempotency keys + webhook confirmation.
2. **Inventory and sale state never drift.** Stock changes and the sale that
   caused them commit atomically.
3. **Built to extend, not throw away.** Out-of-scope features (multi-location,
   accounting export, e-commerce, SMS/email, hardware drivers) get clean seams
   (interfaces, config), not implementations.

## Stack decisions

| Concern        | Choice                              | Why                                                                 |
| -------------- | ----------------------------------- | ------------------------------------------------------------------- |
| Framework      | Next.js 16 App Router + TS          | Server actions/route handlers + one deployable; tablet-first PWA.   |
| Styling        | Tailwind CSS 4                      | Fast iteration; big tap targets are easy.                           |
| DB / ORM       | PostgreSQL + Prisma 7               | Transactions, typed queries, migrations.                            |
| DB connection  | `@prisma/adapter-pg` driver adapter | Prisma 7 requires a driver adapter; URL lives only in env.          |
| Validation     | Zod                                 | Single source of truth for input shapes at the server boundary.     |
| Auth / session | iron-session (cookie) + bcryptjs    | No third-party IdP for MVP; stateless encrypted cookie is enough.   |
| Payments       | Stripe Node SDK (feature #3)        | Terminal simulated reader + MobilePay, no hardware to demo.         |

### Money

All monetary values are **integer minor units (øre)** — never floats. Currency
is **DKK**, VAT (MOMS) is **25%**. Catalog prices (`priceMinor`) are stored
**VAT-inclusive**, matching how a Danish shop quotes prices; VAT is extracted
from the gross at sale time (`lib/money.ts → vatFromGross`). This keeps shelf
prices and receipts consistent and avoids rounding drift.

## Data model

```
User ──< WorkOrder >── Customer ──< Bike
                │            │
                │            └──< Sale >── SaleLine
WorkOrder ──< WorkOrderLine        │
                                   └──< Payment ──< Refund

Supplier ──< Product >── (SaleLine / WorkOrderLine / PurchaseOrderLine)
Supplier ──< PurchaseOrder ──< PurchaseOrderLine

Notification (standalone, references entities by id)
```

Key tables (full definitions in `prisma/schema.prisma`):

- **User** — `role` is `owner` | `mechanic`. Session-based auth.
- **Customer / Bike** — a customer owns bikes; bikes carry make/model/notes.
- **Supplier / Product** — products have `sku`, optional unique `barcode`,
  `costMinor`, `priceMinor`, `stockQty`, `reorderPoint`, `vatRate`.
- **WorkOrder / WorkOrderLine** — a repair ticket links a customer + bike + a
  problem description, holds part/labor lines, and moves through a status
  pipeline: `received → in_progress → waiting_for_parts → ready_for_pickup →
  closed`. Converts into a Sale at pickup.
- **Sale / SaleLine** — a checkout. Stores `subtotalMinor` (ex-VAT),
  `discountMinor` (order-level), `vatMinor`, `totalMinor`. Lines carry a
  VAT-inclusive `unitPriceMinor` and per-line discount.
- **Payment / Refund** — one or more payments per sale (split tender later).
  Stores provider references (`providerIntentId`, `providerChargeId`),
  `status`, and an `idempotencyKey`. **Raw card data is never stored** — it
  stays with Stripe (PCI).
- **PurchaseOrder / PurchaseOrderLine** — `draft → sent → received`. Receiving
  increments stock and updates cost prices.
- **Notification** — `low_stock` | `po_received` | `work_order_ready`, with a
  read flag and a loose `relatedEntityId`.

### State machines

**Sale.status:** `open → paid → (partially_refunded | refunded)`, plus `voided`.

**Payment.status** mirrors the Stripe PaymentIntent lifecycle:
`requires_payment → processing → succeeded | failed`, and
`succeeded → refunded`. A sale is only marked `paid` after **server-side**
webhook confirmation — never from a client-side success callback.

## Payments architecture (feature #3 — not yet implemented)

Designed now so it slots in without rework:

- Everything sits behind a `PaymentProvider` interface
  (`createIntent`, `confirm/collect`, `refund`, `handleWebhook`). Stripe is the
  first implementation; Nets/Nexi or Vipps MobilePay can replace it later.
- **Card-present:** Stripe Terminal with the **simulated reader** in dev/demo
  (no hardware). Production targets WisePOS E / WisePad 3 / Tap-to-Pay. Dankort
  rides Stripe's co-brand rails — not built separately.
- **MobilePay:** Stripe's MobilePay payment method — a redirect/QR flow. The
  checkout UI shows a QR / pending state and waits for confirmation.
- **PaymentIntents** + **idempotency keys** on every charge. Sale marked paid
  only via **webhook**.
- Full and partial **refunds** through the provider; a refund updates the Sale,
  restocks returned parts, and flows into reporting.

## Authentication flow

1. `POST` login server action (`app/login/actions.ts`) validates input with Zod,
   looks up the user, and verifies the password with bcrypt.
2. On success it writes `{ userId, name, role }` into an encrypted iron-session
   cookie.
3. The authenticated route group `app/(app)/layout.tsx` calls `requireUser()`,
   which redirects to `/login` when there is no session.

## Build order (vertical slices)

1. ✅ **Project + schema + seed + app shell**
2. ✅ **Inventory CRUD** — list/search, create/edit, quick stock adjust, low-stock highlighting
3. ✅ **POS checkout** — barcode/search cart, part + labor lines, per-line + order discounts, MOMS, receipt, refunds/restock; payments behind the `PaymentProvider` interface (demo provider when Stripe keys are absent)
4. ✅ **Work orders** — status pipeline board, part/labor lines, convert to POS sale at pickup
5. ✅ **Customers** — CRUD, bikes, repair/purchase history
6. ✅ **Suppliers + purchasing** — supplier CRUD, PO draft→sent→received, receiving updates stock + cost
7. ✅ **Reporting / financials** — revenue, VAT, gross margin, low-stock, open WOs, end-of-day reconciliation
8. ✅ **Notifications** — center with mark-read; low-stock / PO-received / work-order-ready events

### Follow-ups (not yet done)
- Wire real Stripe test keys to exercise Terminal (simulated reader) + MobilePay end to end via the existing `StripeProvider` and webhook route.
- Partial refunds (currently full-refund + restock).
- Automated test suite (logic is currently verified by a smoke script; the pure functions in `lib/money.ts` and `lib/cart.ts` are unit-test-ready).

## Out of scope for MVP (clean seams left)

Multi-shop/location, accounting export, e-commerce, employee time tracking,
SMS/email to customers, deep cash-drawer/printer hardware drivers.
