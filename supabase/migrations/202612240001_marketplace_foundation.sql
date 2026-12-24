-- ZURI marketplace foundation for Supabase (PostgreSQL)
-- Apply with: Supabase Dashboard -> SQL Editor, or supabase db push.
-- Never put the service-role key in browser code.

create extension if not exists pgcrypto;

create type public.user_role as enum ('customer', 'seller', 'admin');
create type public.boutique_status as enum ('pending', 'verified', 'rejected', 'suspended');
create type public.product_status as enum ('draft', 'active', 'archived');
create type public.order_status as enum ('pending_acceptance', 'accepted', 'preparing', 'dispatched', 'delivered', 'cancelled', 'rejected');
create type public.payment_status as enum ('pending', 'paid', 'failed', 'refunded', 'partially_refunded');

create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end;
$$;

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  role public.user_role not null default 'customer',
  full_name text,
  phone text,
  avatar_url text,
  preferred_currency char(3) not null default 'UGX',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Role is assigned only by trusted server-side/admin workflows, never by profile self-update.
revoke update on public.profiles from authenticated;
grant update (full_name, phone, avatar_url, preferred_currency) on public.profiles to authenticated;

create table public.boutiques (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null unique references public.profiles(id) on delete restrict,
  name text not null,
  slug text not null unique,
  description text,
  logo_url text,
  contact_phone text,
  status public.boutique_status not null default 'pending',
  verified_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.categories (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  parent_id uuid references public.categories(id) on delete set null,
  sort_order int not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.products (
  id uuid primary key default gen_random_uuid(),
  boutique_id uuid not null references public.boutiques(id) on delete restrict,
  category_id uuid references public.categories(id) on delete set null,
  name text not null,
  slug text not null,
  description text,
  brand text,
  price_ugx bigint not null check (price_ugx >= 0),
  status public.product_status not null default 'draft',
  featured boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (boutique_id, slug)
);

create table public.product_images (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  storage_path text not null,
  alt_text text,
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);

create table public.product_variants (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  sku text unique,
  size text,
  colour text,
  stock_on_hand int not null default 0 check (stock_on_hand >= 0),
  stock_reserved int not null default 0 check (stock_reserved >= 0 and stock_reserved <= stock_on_hand),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.carts (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null unique references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.cart_items (
  id uuid primary key default gen_random_uuid(),
  cart_id uuid not null references public.carts(id) on delete cascade,
  variant_id uuid not null references public.product_variants(id) on delete restrict,
  quantity int not null check (quantity > 0),
  created_at timestamptz not null default now(),
  unique (cart_id, variant_id)
);

-- One checkout can produce multiple boutique_orders, one per seller.
create table public.orders (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references public.profiles(id) on delete restrict,
  order_number bigint generated always as identity unique,
  currency char(3) not null default 'UGX',
  subtotal_ugx bigint not null default 0 check (subtotal_ugx >= 0),
  delivery_fee_ugx bigint not null default 0 check (delivery_fee_ugx >= 0),
  total_ugx bigint not null default 0 check (total_ugx >= 0),
  payment_status public.payment_status not null default 'pending',
  payment_provider text,
  payment_reference text,
  delivery_address jsonb not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.boutique_orders (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  boutique_id uuid not null references public.boutiques(id) on delete restrict,
  status public.order_status not null default 'pending_acceptance',
  acceptance_deadline timestamptz not null,
  accepted_at timestamptz,
  dispatched_at timestamptz,
  cancelled_at timestamptz,
  subtotal_ugx bigint not null default 0 check (subtotal_ugx >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (order_id, boutique_id)
);

create table public.order_items (
  id uuid primary key default gen_random_uuid(),
  boutique_order_id uuid not null references public.boutique_orders(id) on delete cascade,
  product_id uuid not null references public.products(id) on delete restrict,
  variant_id uuid not null references public.product_variants(id) on delete restrict,
  product_name text not null,
  variant_label text,
  unit_price_ugx bigint not null check (unit_price_ugx >= 0),
  quantity int not null check (quantity > 0),
  created_at timestamptz not null default now()
);

create table public.reviews (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  customer_id uuid not null references public.profiles(id) on delete restrict,
  order_item_id uuid not null unique references public.order_items(id) on delete restrict,
  rating int not null check (rating between 1 and 5),
  body text,
  created_at timestamptz not null default now(),
  unique (product_id, customer_id)
);

create index products_category_status_idx on public.products(category_id, status);
create index products_boutique_status_idx on public.products(boutique_id, status);
create index variants_product_idx on public.product_variants(product_id);
create index boutique_orders_boutique_status_idx on public.boutique_orders(boutique_id, status);
create index orders_customer_created_idx on public.orders(customer_id, created_at desc);
create index order_items_variant_idx on public.order_items(variant_id);

-- Create a customer profile when Supabase Auth creates a user.
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, full_name)
  values (new.id, coalesce(new.raw_user_meta_data ->> 'full_name', ''));
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
for each row execute procedure public.handle_new_user();

-- RLS is enabled on every user-facing table.
alter table public.profiles enable row level security;
alter table public.boutiques enable row level security;
alter table public.categories enable row level security;
alter table public.products enable row level security;
alter table public.product_images enable row level security;
alter table public.product_variants enable row level security;
alter table public.carts enable row level security;
alter table public.cart_items enable row level security;
alter table public.orders enable row level security;
alter table public.boutique_orders enable row level security;
alter table public.order_items enable row level security;
alter table public.reviews enable row level security;

create policy "Profiles visible to owner" on public.profiles for select to authenticated using (id = (select auth.uid()));
create policy "Public can read active categories" on public.categories for select to anon, authenticated using (is_active = true);

create policy "Verified boutiques are public; owners see own" on public.boutiques
for select to anon, authenticated using (status = 'verified' or owner_id = (select auth.uid()));
create policy "Sellers create own boutique" on public.boutiques
for insert to authenticated with check (owner_id = (select auth.uid()));
create policy "Owners update own boutique details" on public.boutiques
for update to authenticated using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));
-- Status/verification changes must be performed by trusted admin server workflows.

create policy "Active products are public; owners see own" on public.products
for select to anon, authenticated using (
  status = 'active' and exists (select 1 from public.boutiques b where b.id = boutique_id and b.status = 'verified')
  or exists (select 1 from public.boutiques b where b.id = boutique_id and b.owner_id = (select auth.uid()))
);
create policy "Boutique owners create products" on public.products for insert to authenticated
with check (exists (select 1 from public.boutiques b where b.id = boutique_id and b.owner_id = (select auth.uid()) and b.status in ('pending','verified')));
create policy "Boutique owners update products" on public.products for update to authenticated
using (exists (select 1 from public.boutiques b where b.id = boutique_id and b.owner_id = (select auth.uid())))
with check (exists (select 1 from public.boutiques b where b.id = boutique_id and b.owner_id = (select auth.uid())));

create policy "Product images follow product visibility" on public.product_images for select to anon, authenticated
using (exists (select 1 from public.products p where p.id = product_id));
create policy "Owners manage product images" on public.product_images for all to authenticated
using (exists (select 1 from public.products p join public.boutiques b on b.id=p.boutique_id where p.id=product_id and b.owner_id=(select auth.uid())))
with check (exists (select 1 from public.products p join public.boutiques b on b.id=p.boutique_id where p.id=product_id and b.owner_id=(select auth.uid())));

create policy "Variants readable with product" on public.product_variants for select to anon, authenticated
using (exists (select 1 from public.products p where p.id=product_id and (p.status='active' or exists(select 1 from public.boutiques b where b.id=p.boutique_id and b.owner_id=(select auth.uid())))));
create policy "Owners manage variants" on public.product_variants for all to authenticated
using (exists (select 1 from public.products p join public.boutiques b on b.id=p.boutique_id where p.id=product_id and b.owner_id=(select auth.uid())))
with check (exists (select 1 from public.products p join public.boutiques b on b.id=p.boutique_id where p.id=product_id and b.owner_id=(select auth.uid())));

create policy "Customers manage own cart" on public.carts for all to authenticated
using (customer_id=(select auth.uid())) with check (customer_id=(select auth.uid()));
create policy "Customers manage own cart items" on public.cart_items for all to authenticated
using (exists(select 1 from public.carts c where c.id=cart_id and c.customer_id=(select auth.uid())))
with check (exists(select 1 from public.carts c where c.id=cart_id and c.customer_id=(select auth.uid())));

create policy "Customers view own orders" on public.orders for select to authenticated using (customer_id=(select auth.uid()));
create policy "Customers view own boutique orders" on public.boutique_orders for select to authenticated
using (exists(select 1 from public.orders o where o.id=order_id and o.customer_id=(select auth.uid())) or exists(select 1 from public.boutiques b where b.id=boutique_id and b.owner_id=(select auth.uid())));
create policy "Customers and relevant sellers view order items" on public.order_items for select to authenticated
using (exists(select 1 from public.boutique_orders bo join public.orders o on o.id=bo.order_id where bo.id=boutique_order_id and (o.customer_id=(select auth.uid()) or exists(select 1 from public.boutiques b where b.id=bo.boutique_id and b.owner_id=(select auth.uid())))));

create policy "Published reviews are public" on public.reviews for select to anon, authenticated using (true);
-- Review creation is intentionally server-mediated so purchase completion can be verified.

-- No client-side INSERT/UPDATE policies for orders, boutique_orders, order_items or reviews.
-- Implement checkout, stock reservation, seller acceptance, cancellation, payouts and verified reviews
-- as server-side transactions/RPCs after payment-provider and webhook verification.

-- Harden boutique onboarding: sellers cannot self-verify or change ownership.
drop policy if exists "Sellers create own boutique" on public.boutiques;
create policy "Sellers create pending own boutique" on public.boutiques
for insert to authenticated with check (
  owner_id = (select auth.uid()) and status = 'pending' and verified_at is null
);
revoke update on public.boutiques from authenticated;
grant update (name, slug, description, logo_url, contact_phone) on public.boutiques to authenticated;
