# ZURI — Uganda-first fashion marketplace

ZURI is a multi-boutique marketplace for fashion sellers and shoppers in Uganda, designed to support expansion across East Africa.

## Local development

- Node.js 20+
- Copy `.env.example` to `.env.local` and add a PostgreSQL connection string.
- `npm install`
- `npm run db:generate`
- `npm run db:push`
- `npm run db:seed`
- `npm run dev`

Open http://localhost:3000.

## Marketplace foundation

- Responsive storefront with Home, Explore, Videos, Cart, Orders and Profile sections.
- Traditional shopping categories seeded for Women, Men, Kids, Baby, Clothing, Shoes, Bags, Jewellery, Accessories, Sportswear and Beauty.
- PostgreSQL data model for users, multi-member boutiques, products, stock variants, combined customer orders, per-boutique seller orders, payments, delivery partners, payouts, reviews, videos and admin audit logs.
- Public API endpoints:
  - `GET /api/products` — search, category, boutique, colour, size, price and sort filters.
  - `GET /api/categories` — active top-level categories and subcategories.
  - `GET /api/boutiques` — approved boutique discovery.
- Prisma client singleton and database seed script.

## Important architecture decisions

- One customer checkout can create one parent order and separate seller orders for each boutique.
- Sellers can arrange their own deliveries or request a configured third-party delivery partner. ZURI does not claim to operate its own courier fleet.
- UGX is the launch currency; country and currency fields are included for later regional expansion.
- Payment methods are modelled for MTN MoMo, Airtel Money, Visa, Mastercard and Cash on Delivery.
- Boutique approval, admin roles, seller payouts and content moderation are represented in the data model.

## Not production-ready yet

The storefront still uses sample catalogue content when rendered. The API and schema are implemented, but the database has not yet been connected to this Vercel project or migrated. Authentication, role-protected seller/admin workspaces, payment-provider credentials and delivery-partner integrations must be configured and tested before real transactions are enabled. Do not collect real customer payments until those steps and security reviews are complete.

Never commit secrets. Configure production credentials in Vercel Project Settings → Environment Variables.
