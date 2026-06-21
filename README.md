# WrenchOS

Point-of-sale and shop-management platform for independent bicycle shops.
Built for a busy mechanic at the counter: fast, obvious, forgiving.

> **Status:** MVP in progress. This first slice ships the project scaffold,
> database schema + seed, authentication, and the app shell. POS, inventory,
> work orders, purchasing, reporting, and notifications follow as vertical
> slices (see [ARCHITECTURE.md](./ARCHITECTURE.md) for the roadmap).

## Stack

- **Next.js 16** (App Router) + **TypeScript** + **Tailwind CSS 4**
- **PostgreSQL** via **Prisma 7** (driver adapter `@prisma/adapter-pg`)
- **Zod** for input validation
- **iron-session** for lightweight cookie sessions; **bcryptjs** for password hashing
- **Stripe** for payments (wired in feature #3 — test mode, simulated reader)
- Money stored as integer minor units (øre). Currency **DKK**. VAT (MOMS) **25%**.

## Prerequisites

- Node.js 20+ (developed on Node 22)
- A running PostgreSQL instance

## Setup

```bash
# 1. Install dependencies
npm install

# 2. Configure environment
cp .env.example .env
#    Edit .env: set DATABASE_URL and a 32+ char SESSION_SECRET.
#    Stripe vars can stay as placeholders until feature #3.

# 3. Create the schema and generate the Prisma client
npm run db:migrate        # applies migrations + generates client
npm run db:generate       # (only needed if you skip migrate)

# 4. Seed realistic demo data
npm run db:seed

# 5. Run it
npm run dev               # http://localhost:3000
```

### Demo logins

Seeded users (password: `password123`):

| Email                  | Role     |
| ---------------------- | -------- |
| `owner@wrenchos.dk`    | owner    |
| `mechanic@wrenchos.dk` | mechanic |

The seed also creates 30 products (9 below their reorder point), 5 customers
with bikes, 3 suppliers, 2 open work orders, 1 paid sale, and 1 draft purchase
order — enough to click around immediately.

## Environment variables

| Variable                      | Required          | Purpose                                                       |
| ----------------------------- | ----------------- | ------------------------------------------------------------ |
| `DATABASE_URL`                | yes               | PostgreSQL connection string.                                |
| `SESSION_SECRET`              | yes               | iron-session cookie encryption key (≥ 32 chars).             |
| `STRIPE_SECRET_KEY`           | feature #3        | Stripe secret key (test mode `sk_test_...`).                 |
| `STRIPE_WEBHOOK_SECRET`       | feature #3        | Verifies incoming Stripe webhooks.                           |
| `STRIPE_TERMINAL_LOCATION_ID` | feature #3        | Terminal location for the simulated card reader.             |
| `NEXT_PUBLIC_STRIPE_PK`       | feature #3        | Stripe publishable key (browser-safe).                       |

See `.env.example` for the full template.

## Deploy to the web (Render)

The repo ships a [`render.yaml`](./render.yaml) Blueprint that provisions a free
Postgres database + a free Next.js web service, runs the migration and demo seed
on build, and auto-generates `DATABASE_URL` and `SESSION_SECRET`.

1. Push this branch to GitHub (already done).
2. In [Render](https://dashboard.render.com/): **New → Blueprint**.
3. Connect this repo and pick the branch that contains `render.yaml`.
4. **Apply**. Render builds the web service and database from the blueprint.
5. Open the generated `https://wrenchos-*.onrender.com` URL and sign in with a
   demo account.

Notes:

- Free Render web services cold-start after inactivity (first hit ~50s) and the
  free Postgres instance expires after 30 days — fine for a demo.
- The seed only runs when the database is empty, so redeploys keep your data.
  Set `FORCE_SEED=true` to wipe and reseed the demo data.
- Swap the Stripe placeholder env vars for real test keys when feature #3 lands.

## Useful scripts

| Script               | What it does                                  |
| -------------------- | --------------------------------------------- |
| `npm run dev`        | Start the dev server.                         |
| `npm run build`      | Production build.                             |
| `npm run db:migrate` | Create/apply a migration + regenerate client. |
| `npm run db:seed`    | (Re)seed demo data (idempotent).              |
| `npm run db:reset`   | Drop, re-migrate, and re-seed the database.   |
| `npm run db:studio`  | Open Prisma Studio to browse the data.        |

## Project structure

```
app/
  (app)/            Authenticated shell (sidebar nav + topbar) and feature routes
    dashboard/      Live shop overview (real data)
    pos/ inventory/ work-orders/ customers/ suppliers/ purchasing/ reports/ notifications/
  login/            Login page + auth server actions
  layout.tsx        Root layout (PWA manifest, fonts)
  manifest.ts       PWA web app manifest
lib/
  prisma.ts         Prisma client singleton (pg driver adapter)
  session.ts        iron-session config
  auth.ts           Password hashing + getCurrentUser/requireUser
  money.ts          Øre formatting + VAT math
  nav.ts            Sidebar nav config
  generated/prisma/ Generated Prisma client (gitignored)
prisma/
  schema.prisma     Data model
  seed.ts           Demo data
```
