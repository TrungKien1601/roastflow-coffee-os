-- RoastFlow Migration 0002: Row Level Security (RLS) & Atomic RPC Helpers

alter table tenants enable row level security;
alter table profiles enable row level security;
alter table branches enable row level security;
alter table cafe_tables enable row level security;
alter table categories enable row level security;
alter table products enable row level security;
alter table modifier_groups enable row level security;
alter table modifier_options enable row level security;
alter table product_modifier_groups enable row level security;
alter table branch_stock_flags enable row level security;
alter table pickup_slots enable row level security;
alter table vouchers enable row level security;
alter table orders enable row level security;
alter table order_items enable row level security;
alter table order_item_modifiers enable row level security;
alter table payments enable row level security;
alter table webhook_events enable row level security;
alter table loyalty_accounts enable row level security;

-- Helper: current authenticated user's tenant & role
create or replace function current_user_tenant_id()
returns uuid
language sql
stable
security definer
as $$
  select tenant_id from profiles where id = auth.uid();
$$;

create or replace function current_user_role()
returns user_role
language sql
stable
security definer
as $$
  select role from profiles where id = auth.uid();
$$;

-- Public read-only catalog access (strictly non-sensitive menu data)
create policy "public_read_tenants" on tenants for select using (true);
create policy "public_read_branches" on branches for select using (true);
create policy "public_read_categories" on categories for select using (is_active = true);
create policy "public_read_products" on products for select using (true);
create policy "public_read_modifier_groups" on modifier_groups for select using (true);
create policy "public_read_modifier_options" on modifier_options for select using (true);
create policy "public_read_product_mod_links" on product_modifier_groups for select using (true);
create policy "public_read_stock_flags" on branch_stock_flags for select using (true);
create policy "public_read_pickup_slots" on pickup_slots for select using (true);

-- Staff (manager/barista/super_admin) scoped strictly to their own tenant
create policy "staff_manage_stock_flags" on branch_stock_flags
  for all
  using (
    current_user_role() in ('super_admin', 'manager', 'barista')
    and exists (
      select 1 from branches b
      where b.id = branch_stock_flags.branch_id
        and b.tenant_id = current_user_tenant_id()
    )
  );

create policy "staff_read_tenant_orders" on orders
  for select
  using (
    (tenant_id = current_user_tenant_id() and current_user_role() in ('super_admin', 'manager', 'barista'))
    or user_id = auth.uid()
  );

create policy "manager_update_tenant" on tenants
  for update
  using (
    id = current_user_tenant_id()
    and current_user_role() in ('super_admin', 'manager')
    and is_demo = false
  );

-- Sensitive tables (payments, webhook_events, vouchers, orders writes) are mutated
-- exclusively via the Node.js API using service_role key + atomic transactions.

-- Atomic pickup slot reservation (prevents overbooking under concurrent checkout)
create or replace function reserve_pickup_slot(p_slot_id uuid)
returns boolean
language plpgsql
security definer
as $$
declare
  v_updated integer;
begin
  update pickup_slots
  set reserved_count = reserved_count + 1
  where id = p_slot_id
    and reserved_count < capacity;

  get diagnostics v_updated = row_count;
  return v_updated = 1;
end;
$$;

-- Atomic voucher redemption (prevents race-condition double spend)
create or replace function redeem_voucher_atomic(p_tenant_id uuid, p_code text)
returns vouchers
language plpgsql
security definer
as $$
declare
  v_voucher vouchers;
begin
  update vouchers
  set used_count = used_count + 1
  where tenant_id = p_tenant_id
    and upper(code) = upper(p_code)
    and is_active = true
    and used_count < usage_limit
    and (expires_at is null or expires_at > now())
  returning * into v_voucher;

  return v_voucher;
end;
$$;

-- Atomic idempotent payment webhook recorder
create or replace function record_webhook_event(
  p_event_id text,
  p_provider payment_provider,
  p_payload_hash text
)
returns boolean
language plpgsql
security definer
as $$
declare
  v_inserted integer;
begin
  insert into webhook_events (event_id, provider, payload_hash)
  values (p_event_id, p_provider, p_payload_hash)
  on conflict (event_id) do nothing;

  get diagnostics v_inserted = row_count;
  return v_inserted = 1;
end;
$$;
