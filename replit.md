# Workspace

## Overview

pnpm workspace monorepo using TypeScript. Each package manages its own dependencies.

## Application: GYWCatalogue

**Yacht and cruise digital catalog** — replaces static WhatsApp catalogs with a full-featured web app.

### Features
- **Public catalog** (`/`): Cards with yacht/cruise name, photo carousel, offer price (with strikethrough), selling price, video icon, WhatsApp icon, "View Details" + "Book Now" buttons
- **Detail page** (`/listing/:id`): Full listing — description, gallery, Instagram/YouTube/Reel links, payment link, QR code, Add to Cart button, extras toggle
- **Cart** (`/cart`): Single-listing cart stored in localStorage; shows extras, price breakdown, WhatsApp inquiry, Proceed to Booking
- **Booking flow** (`/booking`): Customer details form, coupon code + visible offers, UPI/Card/Cash payment type selector, part/full payment toggle, QR display, confirms booking to DB + WhatsApp. Success screen has "Track My Booking" button.
- **My Bookings** (`/my-bookings`): Email OTP login → view all bookings by email → edit pending bookings (date/guests/notes). Navbar bookmark icon. OTP shown on-screen if SMTP not configured.
- **Admin panel** (`/admin`): Password-protected with 5 tabs:
  - **Catalog**: Add/edit/delete listings
  - **Inquiries**: View/update status (new → shared → callback → lost)
  - **Bookings**: View booking records, confirm/cancel, WhatsApp customer
  - **Coupons**: Create/edit/delete discount codes (% or fixed, with expiry, min pax, max bookings)
  - **Settings**: Toggle payment methods, configure part-payment, set global WhatsApp number, configure SMTP email (host/port/user/app-password/from) for OTP delivery

### Auth
- **Admin**: password `admin123` → token in `localStorage` as `gyw_admin_token`, sent as `X-Admin-Token` header
- **Customer (My Bookings)**: email OTP → session token in `localStorage` as `gyw_user_token`, sent as `Authorization: Bearer` header
  - DB tables: `users`, `otp_codes`, `user_sessions`
  - SMTP settings stored in `payment_settings` table (smtpEnabled, smtpHost, smtpPort, smtpUser, smtpPass, smtpFrom)
  - If SMTP not configured, OTP is returned in API response and shown on screen

### Admin Access
- Default password: `admin123` (configure via `ADMIN_PASSWORD` env var)
- Token stored in `localStorage` after login

### Seed Data
15 real Goa yacht listings have been imported from goaboatrentals.com with actual photos, descriptions, capacity, inclusions and prices:
Phoenix Yacht (₹12k, 12pax), Ciao Bella (₹25k, 15pax), Prestige 36 (₹17k, 8pax), Amzonite (₹20k, 20pax), Baystar (₹10k, 10pax), Blue Diamond (₹24k, 20pax), Ferretti 460 (₹32k, 12pax), Ferretti 550 (₹35k, 15pax), Foxy Lady/Majesty 66 (₹34k, 25pax), Ahilo (₹29k, 30pax), Desire (₹11k, 10pax), Sea Ray 330 (₹14k, 10pax), Venus (₹12k, 8pax), Nauka Yacht (₹21k, 10pax), Sea Eagle (₹12k, 14pax). Photos hosted on goaboatrentals.com WP CDN.

### Data Fields per Listing
- Name, description, photos (array of URLs), offer price, selling price
- WhatsApp number, video URL, reel URL, Instagram URL, YouTube URL
- Gallery URLs, payment link, payment QR code URL
- Published/unpublished toggle, sort order

## Stack

- **Monorepo tool**: pnpm workspaces
- **Node.js version**: 24
- **Package manager**: pnpm
- **TypeScript version**: 5.9
- **API framework**: Express 5
- **Database**: PostgreSQL + Drizzle ORM
- **Validation**: Zod (`zod/v4`), `drizzle-zod`
- **API codegen**: Orval (from OpenAPI spec)
- **Build**: esbuild (CJS bundle)

## Structure

```text
artifacts-monorepo/
├── artifacts/              # Deployable applications
│   └── api-server/         # Express API server
├── lib/                    # Shared libraries
│   ├── api-spec/           # OpenAPI spec + Orval codegen config
│   ├── api-client-react/   # Generated React Query hooks
│   ├── api-zod/            # Generated Zod schemas from OpenAPI
│   └── db/                 # Drizzle ORM schema + DB connection
├── scripts/                # Utility scripts (single workspace package)
│   └── src/                # Individual .ts scripts, run via `pnpm --filter @workspace/scripts run <script>`
├── pnpm-workspace.yaml     # pnpm workspace (artifacts/*, lib/*, lib/integrations/*, scripts)
├── tsconfig.base.json      # Shared TS options (composite, bundler resolution, es2022)
├── tsconfig.json           # Root TS project references
└── package.json            # Root package with hoisted devDeps
```

## TypeScript & Composite Projects

Every package extends `tsconfig.base.json` which sets `composite: true`. The root `tsconfig.json` lists all packages as project references. This means:

- **Always typecheck from the root** — run `pnpm run typecheck` (which runs `tsc --build --emitDeclarationOnly`). This builds the full dependency graph so that cross-package imports resolve correctly. Running `tsc` inside a single package will fail if its dependencies haven't been built yet.
- **`emitDeclarationOnly`** — we only emit `.d.ts` files during typecheck; actual JS bundling is handled by esbuild/tsx/vite...etc, not `tsc`.
- **Project references** — when package A depends on package B, A's `tsconfig.json` must list B in its `references` array. `tsc --build` uses this to determine build order and skip up-to-date packages.

## Root Scripts

- `pnpm run build` — runs `typecheck` first, then recursively runs `build` in all packages that define it
- `pnpm run typecheck` — runs `tsc --build --emitDeclarationOnly` using project references

## Packages

### `artifacts/api-server` (`@workspace/api-server`)

Express 5 API server. Routes live in `src/routes/` and use `@workspace/api-zod` for request and response validation and `@workspace/db` for persistence.

- Entry: `src/index.ts` — reads `PORT`, starts Express
- App setup: `src/app.ts` — mounts CORS, JSON/urlencoded parsing, routes at `/api`
- Routes: `src/routes/index.ts` mounts sub-routers; `src/routes/health.ts` exposes `GET /health` (full path: `/api/health`)
- Depends on: `@workspace/db`, `@workspace/api-zod`
- `pnpm --filter @workspace/api-server run dev` — run the dev server
- `pnpm --filter @workspace/api-server run build` — production esbuild bundle (`dist/index.cjs`)
- Build bundles an allowlist of deps (express, cors, pg, drizzle-orm, zod, etc.) and externalizes the rest

### `lib/db` (`@workspace/db`)

Database layer using Drizzle ORM with PostgreSQL. Exports a Drizzle client instance and schema models.

- `src/index.ts` — creates a `Pool` + Drizzle instance, exports schema
- `src/schema/index.ts` — barrel re-export of all models
- `src/schema/<modelname>.ts` — table definitions with `drizzle-zod` insert schemas (no models definitions exist right now)
- `drizzle.config.ts` — Drizzle Kit config (requires `DATABASE_URL`, automatically provided by Replit)
- Exports: `.` (pool, db, schema), `./schema` (schema only)

Production migrations are handled by Replit when publishing. In development, we just use `pnpm --filter @workspace/db run push`, and we fallback to `pnpm --filter @workspace/db run push-force`.

### `lib/api-spec` (`@workspace/api-spec`)

Owns the OpenAPI 3.1 spec (`openapi.yaml`) and the Orval config (`orval.config.ts`). Running codegen produces output into two sibling packages:

1. `lib/api-client-react/src/generated/` — React Query hooks + fetch client
2. `lib/api-zod/src/generated/` — Zod schemas

Run codegen: `pnpm --filter @workspace/api-spec run codegen`

### `lib/api-zod` (`@workspace/api-zod`)

Generated Zod schemas from the OpenAPI spec (e.g. `HealthCheckResponse`). Used by `api-server` for response validation.

### `lib/api-client-react` (`@workspace/api-client-react`)

Generated React Query hooks and fetch client from the OpenAPI spec (e.g. `useHealthCheck`, `healthCheck`).

### `scripts` (`@workspace/scripts`)

Utility scripts package. Each script is a `.ts` file in `src/` with a corresponding npm script in `package.json`. Run scripts via `pnpm --filter @workspace/scripts run <script>`. Scripts can import any workspace package (e.g., `@workspace/db`) by adding it as a dependency in `scripts/package.json`.
