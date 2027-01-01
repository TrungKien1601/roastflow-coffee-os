-- RoastFlow Multi-Tenant Specialty Coffee Ordering & Live Kitchen OS
-- Migration 0001: Core Multi-Tenant Schema

create extension if not exists "pgcrypto";

create type user_role as enum ('super_admin', 'manager', 'barista', 'customer');
create type order_type as enum ('pickup', 'dine_in', 'delivery');
create type order_status as enum (
  'pending', 'confirmed', 'preparing', 'ready', 'delivering', 'completed', 'cancelled'
);
create type payment_provider as enum ('stripe', 'vietqr', 'cash');
create type payment_status as enum ('pending', 'paid', 'failed', 'refunded');
create type discount_type as enum ('percent', 'fixed_usd_cents');

create table tenants (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  name text not null,
  default_locale text not null default 'en' check (default_locale in ('en', 'vi')),
  currency text not null default 'USD' check (currency in ('USD', 'VND')),
  vnd_per_usd integer not null default 25000 check (vnd_per_usd > 0),
  tax_rate_bps integer not null default 825 check (tax_rate_bps >= 0 and tax_rate_bps <= 3000),
  tip_presets jsonb not null default '[0, 10, 15, 20]'::jsonb,
  loyalty_target_stamps integer not null default 9 check (loyalty_target_stamps >= 1),
  theme_config jsonb not null default '{}'::jsonb,
  is_demo boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  tenant_id uuid not null references tenants(id) on delete cascade,
  full_name text not null,
  phone text,
  role user_role not null default 'customer',
  created_at timestamptz not null default now()
);

create table branches (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  code text not null,
  name text not null,
  address text not null,
  timezone text not null default 'America/Los_Angeles',
  hours_label text not null default '07:00 - 19:00',
  max_orders_per_slot integer not null default 8 check (max_orders_per_slot > 0),
  is_open boolean not null default true,
  unique (tenant_id, code)
);

create table cafe_tables (
  id uuid primary key default gen_random_uuid(),
  branch_id uuid not null references branches(id) on delete cascade,
  code text not null,
  qr_token text unique not null,
  is_active boolean not null default true,
  unique (branch_id, code)
);

create table categories (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  slug text not null,
  name_en text not null,
  name_vi text not null,
  sort_order integer not null default 0,
  is_active boolean not null default true,
  unique (tenant_id, slug)
);

create table products (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  category_id uuid not null references categories(id) on delete restrict,
  slug text not null,
  name_en text not null,
  name_vi text not null,
  description_en text not null default '',
  description_vi text not null default '',
  base_price_usd_cents integer not null check (base_price_usd_cents >= 0),
  image_url text not null,
  calories integer not null default 0,
  caffeine_mg integer not null default 0,
  allergens jsonb not null default '[]'::jsonb,
  flavor_tags jsonb not null default '[]'::jsonb,
  ingredient_keys jsonb not null default '[]'::jsonb,
  paired_product_ids jsonb not null default '[]'::jsonb,
  is_featured boolean not null default false,
  is_available boolean not null default true,
  created_at timestamptz not null default now(),
  unique (tenant_id, slug)
);

create table modifier_groups (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  slug text not null,
  name_en text not null,
  name_vi text not null,
  min_select integer not null default 0 check (min_select >= 0),
  max_select integer not null default 1 check (max_select >= min_select),
  unique (tenant_id, slug)
);

create table modifier_options (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references modifier_groups(id) on delete cascade,
  name_en text not null,
  name_vi text not null,
  price_delta_usd_cents integer not null default 0 check (price_delta_usd_cents >= 0),
  ingredient_key text,
  calories_delta integer not null default 0,
  is_default boolean not null default false,
  is_available boolean not null default true
);

create table product_modifier_groups (
  product_id uuid not null references products(id) on delete cascade,
  group_id uuid not null references modifier_groups(id) on delete cascade,
  primary key (product_id, group_id)
);

-- Instant per-branch "86'd / Sold Out" flags pushed over Supabase Realtime
create table branch_stock_flags (
  branch_id uuid not null references branches(id) on delete cascade,
  kind text not null check (kind in ('product', 'ingredient', 'option')),
  target_id text not null,
  sold_out boolean not null default true,
  updated_at timestamptz not null default now(),
  primary key (branch_id, kind, target_id)
);

create table pickup_slots (
  id uuid primary key default gen_random_uuid(),
  branch_id uuid not null references branches(id) on delete cascade,
  slot_start timestamptz not null,
  capacity integer not null check (capacity > 0),
  reserved_count integer not null default 0 check (reserved_count >= 0 and reserved_count <= capacity),
  unique (branch_id, slot_start)
);

create table vouchers (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  code text not null,
  description_en text not null,
  description_vi text not null,
  discount_type discount_type not null,
  discount_value integer not null check (discount_value > 0),
  min_order_usd_cents integer not null default 0,
  usage_limit integer not null default 100,
  used_count integer not null default 0 check (used_count >= 0 and used_count <= usage_limit),
  is_active boolean not null default true,
  expires_at timestamptz,
  unique (tenant_id, code)
);

create table orders (
  id uuid primary key default gen_random_uuid(),
  order_code text unique not null,
  tenant_id uuid not null references tenants(id) on delete cascade,
  branch_id uuid not null references branches(id) on delete restrict,
  user_id uuid references auth.users(id) on delete set null,
  pickup_slot_id uuid references pickup_slots(id) on delete set null,
  order_type order_type not null,
  table_code text,
  customer_name text not null,
  customer_phone text not null,
  customer_email text,
  delivery_address text,
  currency text not null check (currency in ('USD', 'VND')),
  subtotal_minor integer not null check (subtotal_minor >= 0),
  discount_minor integer not null default 0 check (discount_minor >= 0),
  tax_minor integer not null default 0 check (tax_minor >= 0),
  tip_minor integer not null default 0 check (tip_minor >= 0),
  shipping_fee_minor integer not null default 0 check (shipping_fee_minor >= 0),
  total_minor integer not null check (total_minor >= 0),
  voucher_code text,
  loyalty_reward_applied boolean not null default false,
  status order_status not null default 'pending',
  cancel_reason text,
  idempotency_key text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  confirmed_at timestamptz,
  prep_started_at timestamptz,
  ready_at timestamptz,
  completed_at timestamptz,
  unique (tenant_id, idempotency_key)
);

create table order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references orders(id) on delete cascade,
  product_id uuid not null references products(id) on delete restrict,
  product_name_en_snapshot text not null,
  product_name_vi_snapshot text not null,
  unit_price_minor_snapshot integer not null check (unit_price_minor_snapshot >= 0),
  quantity integer not null check (quantity > 0),
  note text
);

create table order_item_modifiers (
  id uuid primary key default gen_random_uuid(),
  order_item_id uuid not null references order_items(id) on delete cascade,
  option_id uuid not null references modifier_options(id) on delete restrict,
  group_name_en_snapshot text not null,
  group_name_vi_snapshot text not null,
  option_name_en_snapshot text not null,
  option_name_vi_snapshot text not null,
  price_delta_minor_snapshot integer not null check (price_delta_minor_snapshot >= 0)
);

create table payments (
  id uuid primary key default gen_random_uuid(),
  order_id uuid unique not null references orders(id) on delete cascade,
  provider payment_provider not null,
  provider_ref text not null,
  amount_minor integer not null check (amount_minor >= 0),
  currency text not null check (currency in ('USD', 'VND')),
  status payment_status not null default 'pending',
  qr_payload text,
  paid_at timestamptz,
  created_at timestamptz not null default now()
);

create table webhook_events (
  event_id text primary key,
  provider payment_provider not null,
  payload_hash text not null,
  status text not null default 'processed',
  processed_at timestamptz not null default now()
);

create table loyalty_accounts (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  customer_phone text not null,
  customer_name text not null,
  stamps integer not null default 0 check (stamps >= 0),
  rewards_available integer not null default 0 check (rewards_available >= 0),
  lifetime_orders integer not null default 0,
  lifetime_spend_usd_cents integer not null default 0,
  updated_at timestamptz not null default now(),
  unique (tenant_id, customer_phone)
);

create index idx_orders_branch_status_created on orders (branch_id, status, created_at desc);
create index idx_orders_tenant_created on orders (tenant_id, created_at desc);
create index idx_products_tenant_category on products (tenant_id, category_id);
create index idx_pickup_slots_branch_time on pickup_slots (branch_id, slot_start);

-- Enable Supabase Realtime publications for live KDS, customer tracking & 86 sync
alter publication supabase_realtime add table orders;
alter publication supabase_realtime add table branch_stock_flags;
alter publication supabase_realtime add table pickup_slots;
