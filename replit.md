# Liana Sports Store

Liana is a mobile-first Algerian sports accessories shop launching with a magnetic gym bag and expanding into additional categories.

## Run & Operate

- `pnpm --filter @workspace/api-server run dev` — run the API server (port 5000)
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec
- `pnpm --filter @workspace/db run migrate` — apply versioned PostgreSQL migrations (requires `DATABASE_URL`)
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- Required env: `DATABASE_URL` — Postgres connection string

## Hosting

- Frontend: Netlify using `netlify.toml`; publish directory is `artifacts/windstyle-store/dist/public`.
- API: Render using `render.yaml`; it runs the Express server and connects to the existing Neon PostgreSQL database.
- Frontend variable: `VITE_API_ORIGIN=https://liana-api.onrender.com` (optional now; the production fallback uses this URL).
- Render variable: `PUBLIC_ORIGIN=https://<netlify-site-host>`.
- Deploy the Render API first, then use its URL in Netlify, then set the final Netlify URL in Render.

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- API: Express 5
- DB: PostgreSQL + Drizzle ORM
- Validation: Zod (`zod/v4`), `drizzle-zod`
- API codegen: Orval (from OpenAPI spec)
- Database migrations: versioned SQL in `lib/db/drizzle`; Render does not automatically apply migrations
- Build: esbuild (CJS bundle)

## Where things live

- `artifacts/windstyle-store/src/` — public Liana storefront, product landing page, COD checkout, and operations dashboard
- `artifacts/api-server/src/routes/storefront.ts` — storefront, order, delivery, analytics-event, and admin endpoints
- `lib/api-spec/openapi.yaml` — source of truth for the generated API client and Zod contracts
- `lib/db/src/schema/store.ts` — PostgreSQL schema for products, delivery rates, orders, and first-party events
- `artifacts/windstyle-store/src/index.css` — Liana visual tokens and global styling
- `artifacts/windstyle-store/public/product-assets/` — attached Liana logo variants and magnetic gym bag imagery

## Architecture decisions

- The first release is a single-product funnel, not a generic multi-product catalog; each future product can get its own landing route.
- Checkout is cash-on-delivery and stays on the product page to reduce friction from social-ad traffic.
- Wilaya delivery fees are data-driven so operations can adjust them without changing the checkout UI.
- Conversion events are stored first-party in PostgreSQL and preserve source/campaign attribution for later ad integrations.
- Product specs intentionally mark uncertain supplier details as pending confirmation rather than inventing claims.

## Product

- Arabic-first mixed-language storefront for Liana
- Homepage category discovery for future sports-accessories collections
- Shop homepage and dedicated magnetic gym bag landing page
- On-page COD checkout with wilaya, commune, address, delivery type, quantity, and total
- Admin order operations with status workflow and summary metrics
- Admin order status history, explicit inventory controls, and manual archive/restore
- First-party tracking for page views, product views, checkout starts, and order submissions

## User preferences

- The user prefers Arabic as the main copy flow, with necessary French/English ecommerce expressions mixed in naturally.
- The primary launch product is a black magnetic gym bag priced at 3,900 DA; exact dimensions/material still need confirming.

## Gotchas

- Run `pnpm run typecheck:libs` after changing `lib/db` or regenerating the API client before checking leaf packages.
- Set `ADMIN_TOKEN` before deploying; admin API routes fail closed when it is missing.
- Set `STORE_PHONE` and `STORE_WHATSAPP` before launch; the storefront no longer returns placeholder contact values.
- Set `PUBLIC_ORIGIN` to the published storefront origin (or comma-separated origins) to restrict API CORS.
- Before deploying order-management schema changes, run `pnpm --filter @workspace/db run migrate` against the intended database from a trusted environment. Do not use the development-only `push` command for production.

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
