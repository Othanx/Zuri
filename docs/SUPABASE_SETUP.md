# ZURI Supabase setup

ZURI uses the Supabase project already configured in Vercel. This repository change does not create a Supabase project or modify its settings.

## 1. Apply the database migration

In the Supabase Dashboard for the project matching `NEXT_PUBLIC_SUPABASE_URL`:

1. Open **SQL Editor**.
2. Open `supabase/migrations/202612240001_marketplace_foundation.sql` from this repository.
3. Run the complete SQL once.
4. Confirm the tables exist under **Table Editor** and RLS is enabled.

Do not run this against a production database until you have checked the project and taken a backup. Prefer a Supabase development/preview project first.

## 2. Vercel environment

The Vercel project currently has `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY`. The Next.js client can use those public values.

For server-only operations, add `SUPABASE_SERVICE_ROLE_KEY` as an encrypted Vercel environment variable for the required environments. Never prefix it with `NEXT_PUBLIC_`, expose it to client components, commit it, or paste it into chat.

## 3. Important security boundary

- User signup creates a customer profile automatically.
- Seller onboarding creates a **pending** boutique.
- Only a trusted admin workflow may verify a boutique or assign the admin role.
- Checkout, inventory reservation, seller acceptance, cancellation, refunds, payouts and verified-purchase reviews must be implemented as server-side transactional operations and verified payment webhooks. The browser must never write order totals or payment state directly.
- Configure Supabase Auth redirect URLs for the deployed ZURI domains.
- Add private Storage policies for seller product uploads before enabling uploads.

## 4. Launch category structure

The categories table supports a parent/child hierarchy. Initial merchandising categories should include Women, Men, Kids, Baby, Clothing, Shoes and Sneakers, Bags and Handbags, Jewellery and Watches, Fashion Accessories, Sportswear, and Beauty and Personal Care. Seed and manage these through an admin-only workflow.

## 5. Next implementation steps

1. Add the Supabase JS client and typed database schema.
2. Build customer and seller signup/sign-in flows.
3. Add seller onboarding and admin-only boutique verification.
4. Build product, variant, image and stock management.
5. Implement transactional multi-boutique checkout and payment-provider webhooks.
