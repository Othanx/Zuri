-- ZURI marketplace foundation for Neon PostgreSQL
-- Apply once to the intended Neon database. Authentication is provider-agnostic:
-- profiles.id stores the stable user ID issued by the chosen auth provider.

create extension if not exists pgcrypto;

create type user_role as enum ('customer', 'seller', 'admin');
create type boutique_status as enum ('pending', 'verified', 'rejected', 'suspended');
create type product_status as enum ('draft', 'active', 'archived');
create type order_status as enum ('pending_acceptance', 'accepted', 'preparing', 'dispatched', 'delivered', 'cancelled', 'rejected');
create type payment_status as enum ('pending', 'paid', 'failed', 'refunded', 'partially_refunded');

create table profiles (
  id text primary key,
  role user_role not null default 'customer',
  full_name text,
  phone text,
  avatar_url text,
  preferred_currency char(3) not null default 'UGX',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table boutiques (
  id uuid primary key default gen_random_uuid(),
  owner_id text not null unique references profiles(id) on delete restrict,
  name text not null,
  slug text not null unique,
  description text,
  logo_url text,
  contact_phone text,
  status boutique_status not null default 'pending',
  verified_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table categories (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  parent_id uuid references categories(id) on delete set null,
  sort_order integer not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table products (
  id uuid primary key default gen_random_uuid(),
  boutique_id uuid not null references boutiques(id) on delete restrict,
  category_id uuid references categories(id) on delete set null,
  name text not null,
  slug text not null,
  description text,
  brand text,
  price_ugx bigint not null check (price_ugx >= 0),
  status product_status not null default 'draft',
  featured boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (boutique_id, slug)
);

create table product_images (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references products(id) on delete cascade,
  storage_path text not null,
  alt_text text,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

create table product_variants (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references products(id) on delete cascade,
  sku text unique,
  size text,
  colour text,
  stock_on_hand integer not null default 0 check (stock_on_hand >= 0),
  stock_reserved integer not null default 0 check (stock_reserved >= 0 and stock_reserved <= stock_on_hand),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table carts (
  id uuid primary key default gen_random_uuid(),
  customer_id text not null unique references profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table cart_items (
  id uuid primary key default gen_random_uuid(),
  cart_id uuid not null references carts(id) on delete cascade,
  variant_id uuid not null references product_variants(id) on delete restrict,
  quantity integer not null check (quantity > 0),
  created_at timestamptz not null default now(),
  unique (cart_id, variant_id)
);

create table orders (
  id uuid primary key default gen_random_uuid(),
  customer_id text not null references profiles(id) on delete restrict,
  order_number bigint generated always as identity unique,
  currency char(3) not null default 'UGX',
  subtotal_ugx bigint not null default 0 check (subtotal_ugx >= 0),
  delivery_fee_ugx bigint not null default 0 check (delivery_fee_ugx >= 0),
  total_ugx bigint not null default 0 check (total_ugx >= 0),
  payment_status payment_status not null default 'pending',
  payment_provider text,
  payment_reference text,
  delivery_address jsonb not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table boutique_orders (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references orders(id) on delete cascade,
  boutique_id uuid not null references boutiques(id) on delete restrict,
  status order_status not null default 'pending_acceptance',
  acceptance_deadline timestamptz not null,
  accepted_at timestamptz,
  dispatched_at timestamptz,
  cancelled_at timestamptz,
  subtotal_ugx bigint not null default 0 check (subtotal_ugx >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (order_id, boutique_id)
);

create table order_items (
  id uuid primary key default gen_random_uuid(),
  boutique_order_id uuid not null references boutique_orders(id) on delete cascade,
  product_id uuid not null references products(id) on delete restrict,
  variant_id uuid not null references product_variants(id) on delete restrict,
  product_name text not null,
  variant_label text,
  unit_price_ugx bigint not null check (unit_price_ugx >= 0),
  quantity integer not null check (quantity > 0),
  created_at timestamptz not null default now()
);

create table reviews (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references products(id) on delete cascade,
  customer_id text not null references profiles(id) on delete restrict,
  order_item_id uuid not null unique references order_items(id) on delete restrict,
  rating integer not null check (rating between 1 and 5),
  body text,
  created_at timestamptz not null default now(),
  unique (product_id, customer_id)
);

create index products_category_status_idx on products(category_id, status);
create index products_boutique_status_idx on products(boutique_id, status);
create index variants_product_idx on product_variants(product_id);
create index boutique_orders_boutique_status_idx on boutique_orders(boutique_id, status);
create index orders_customer_created_idx on orders(customer_id, created_at desc);
create index order_items_variant_idx on order_items(variant_id);

-- Seed the initial ZURI category tree. Safe to re-run.
insert into categories (name, slug, sort_order) values
  ('Women', 'women', 1),
  ('Men', 'men', 2),
  ('Kids', 'kids', 3),
  ('Baby', 'baby', 4),
  ('Clothing', 'clothing', 5),
  ('Shoes and sneakers', 'shoes-sneakers', 6),
  ('Bags and handbags', 'bags-handbags', 7),
  ('Jewellery and watches', 'jewellery-watches', 8),
  ('Fashion accessories', 'fashion-accessories', 9),
  ('Sportswear', 'sportswear', 10),
  ('Beauty and personal care', 'beauty-personal-care', 11)
on conflict (slug) do nothing;
