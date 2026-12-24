# ZURI — Neon setup

ZURI uses Neon PostgreSQL as its database and Vercel for hosting. Authentication is intentionally provider-agnostic; the application must verify the signed-in user on the server and use that provider's stable user ID as `profiles.id`.

## Environment

Configure a Neon connection string in Vercel as `POSTGRES_URL` for Production, Preview, and Development as appropriate. Keep it server-only; do not prefix it with `NEXT_PUBLIC_`. The code also accepts `DATABASE_URL` for local development. Never commit connection strings or paste them into chat.

## Database migration

1. Confirm the selected Neon project and branch are the intended development database.
2. Open the Neon SQL Editor for that branch.
3. Run `neon/migrations/202612240002_marketplace_foundation.sql` once.
4. Confirm the tables exist: profiles, boutiques, categories, products, product_images, product_variants, carts, cart_items, orders, boutique_orders, order_items, reviews.

The migration creates PostgreSQL tables, constraints, indexes, and initial ZURI categories. It does not configure authentication, storage, payment processing, row-level security, or seller/admin authorization. Those must be implemented in trusted server-side code before launch.

## Application database client

`lib/db.ts` exports a Drizzle client using Neon serverless HTTP. Never import it into Client Components. Keep database reads and writes in Server Components, Route Handlers, or Server Actions with authorization checks.

## Previous Supabase configuration

The earlier Supabase migration is not used by this Neon setup. Do not run it. Supabase environment variables can be removed from Vercel only after all Supabase code and services have been fully migrated and verified.
