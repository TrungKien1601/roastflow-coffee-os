-- RoastFlow Seed Data (Demo Specialty Coffee Tenant: "RoastFlow Atelier")
-- Run after 0001_initial_schema.sql and 0002_rls_and_rpcs.sql

insert into tenants (id, slug, name, default_locale, currency, vnd_per_usd, tax_rate_bps, tip_presets, loyalty_target_stamps, theme_config, is_demo)
values (
  '00000000-0000-0000-0000-000000000001',
  'roastflow-atelier',
  'RoastFlow Atelier',
  'en',
  'USD',
  25000,
  825,
  '[0, 10, 15, 20]'::jsonb,
  9,
  '{
    "primaryHex": "#1F140E",
    "primaryHoverHex": "#3A261B",
    "surfaceHex": "#F7F3EE",
    "surfaceAltHex": "#FFFFFF",
    "accentHex": "#B46B3A",
    "inkHex": "#1F140E",
    "borderRadiusPx": 16,
    "logoText": "RoastFlow",
    "taglineEn": "Single-origin espresso & craft pastries, brewed to your exact minute.",
    "taglineVi": "Cà phê đặc sản nguyên bản & bánh thủ công, pha chế chuẩn từng phút."
  }'::jsonb,
  true
) on conflict (id) do nothing;

insert into branches (id, tenant_id, code, name, address, timezone, hours_label, max_orders_per_slot, is_open)
values
  ('00000000-0000-0000-0000-000000000101', '00000000-0000-0000-0000-000000000001', 'DTLA', 'Downtown Roastery', '418 S Spring St, Los Angeles, CA', 'America/Los_Angeles', '07:00 - 18:30', 6, true),
  ('00000000-0000-0000-0000-000000000102', '00000000-0000-0000-0000-000000000001', 'SGN-D1', 'Saigon Garden Bar', '24 Nguyen Sieu, District 1, HCMC', 'Asia/Ho_Chi_Minh', '07:30 - 21:00', 8, true)
on conflict (id) do nothing;

insert into vouchers (id, tenant_id, code, description_en, description_vi, discount_type, discount_value, min_order_usd_cents, usage_limit, used_count, is_active)
values
  ('00000000-0000-0000-0000-000000000401', '00000000-0000-0000-0000-000000000001', 'FIRSTCUP', '20% off your first order ($6+)', 'Giảm 20% cho đơn đầu tiên (từ $6)', 'percent', 20, 600, 500, 42, true),
  ('00000000-0000-0000-0000-000000000402', '00000000-0000-0000-0000-000000000001', 'MORNING3', '$3.00 off orders $12+', 'Giảm $3 cho đơn từ $12', 'fixed_usd_cents', 300, 1200, 250, 19, true)
on conflict (id) do nothing;

insert into categories (id, tenant_id, slug, name_en, name_vi, sort_order, is_active)
values
  ('00000000-0000-0000-0000-000000000201', '00000000-0000-0000-0000-000000000001', 'espresso', 'Espresso Bar', 'Cà phê Espresso', 1, true),
  ('00000000-0000-0000-0000-000000000202', '00000000-0000-0000-0000-000000000001', 'cold-brew', 'Cold & Signature', 'Ủ lạnh & Đặc trưng', 2, true),
  ('00000000-0000-0000-0000-000000000203', '00000000-0000-0000-0000-000000000001', 'tea', 'Matcha & Pour-Over', 'Matcha & Thủ công', 3, true),
  ('00000000-0000-0000-0000-000000000204', '00000000-0000-0000-0000-000000000001', 'bakery', 'Artisan Bakery', 'Bánh nướng thủ công', 4, true)
on conflict (id) do nothing;
