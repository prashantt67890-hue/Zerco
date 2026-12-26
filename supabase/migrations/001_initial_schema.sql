-- ZERCO commerce schema. Apply in Supabase SQL Editor or through Supabase CLI.
-- Public catalogue reads are restricted to active records. Private operations run server-side.

create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  phone text,
  role text not null default 'customer' check (role in ('customer','admin')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, full_name)
  values (new.id, coalesce(new.raw_user_meta_data->>'full_name', ''))
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
for each row execute procedure public.handle_new_user();

create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = 'admin');
$$;

create or replace function public.protect_profile_role()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is not null and not public.is_admin() then
    new.role := old.role;
  end if;
  return new;
end;
$$;
drop trigger if exists protect_profile_role_trigger on public.profiles;
create trigger protect_profile_role_trigger before update on public.profiles
for each row execute procedure public.protect_profile_role();

create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  description text not null default '',
  image_url text,
  position integer not null default 0,
  is_visible boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

insert into public.categories(name, slug, description, position, is_visible) values
  ('T-shirts','t-shirts','Everyday and oversized tees.',1,true),
  ('Oversized T-shirts','oversized-t-shirts','Relaxed-cut T-shirts.',2,true),
  ('Shirts','shirts','Casual and smart-casual shirts.',3,true),
  ('Hoodies','hoodies','Hooded layers.',4,true),
  ('Sweatshirts','sweatshirts','Crew-neck and fleece layers.',5,true),
  ('Jackets','jackets','Outerwear and overshirts.',6,true),
  ('Jeans','jeans','Denim trousers.',7,true),
  ('Cargo pants','cargo-pants','Utility-inspired trousers.',8,true),
  ('Trousers','trousers','Everyday tailored and relaxed trousers.',9,true),
  ('Joggers','joggers','Relaxed joggers.',10,true)
on conflict(slug) do update set name=excluded.name, description=excluded.description, position=excluded.position, is_visible=true;

create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  category_id uuid references public.categories(id) on delete set null,
  slug text not null unique,
  name text not null,
  description text not null default '',
  fit text not null default '',
  fabric text not null default '',
  care_instructions text not null default '',
  pattern text not null default '',
  tags text[] not null default '{}'::text[],
  size_chart jsonb not null default '[]'::jsonb,
  price_paise bigint not null check (price_paise >= 0),
  compare_at_paise bigint check (compare_at_paise is null or compare_at_paise >= price_paise),
  status text not null default 'draft' check (status in ('draft','active','archived')),
  is_new boolean not null default false,
  is_best_seller boolean not null default false,
  is_featured boolean not null default false,
  seo_title text,
  seo_description text,
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists products_status_created_idx on public.products(status, created_at desc);
create index if not exists products_category_idx on public.products(category_id);
create index if not exists products_featured_idx on public.products(is_featured) where status = 'active';

create table if not exists public.product_images (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  url text not null,
  alt_text text not null default '',
  position integer not null default 0,
  is_primary boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists product_images_product_position_idx on public.product_images(product_id, position);
create unique index if not exists product_images_product_url_uidx on public.product_images(product_id, url);

create table if not exists public.product_variants (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  sku text not null unique,
  size text not null,
  color text not null,
  stock_quantity integer not null default 0 check (stock_quantity >= 0),
  price_override_paise bigint check (price_override_paise is null or price_override_paise >= 0),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (product_id, size, color)
);
create index if not exists product_variants_product_idx on public.product_variants(product_id);
create index if not exists product_variants_stock_idx on public.product_variants(stock_quantity) where is_active = true;

create table if not exists public.inventory_movements (
  id uuid primary key default gen_random_uuid(),
  variant_id uuid not null references public.product_variants(id),
  quantity_delta integer not null,
  movement_type text not null,
  reason text not null default '',
  order_id uuid,
  actor_id uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);
create index if not exists inventory_movements_variant_created_idx on public.inventory_movements(variant_id, created_at desc);

create table if not exists public.carts (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid references auth.users(id) on delete cascade,
  session_key text unique,
  status text not null default 'active' check (status in ('active','converted','abandoned')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (customer_id is not null or session_key is not null)
);
create table if not exists public.cart_items (
  id uuid primary key default gen_random_uuid(),
  cart_id uuid not null references public.carts(id) on delete cascade,
  variant_id uuid not null references public.product_variants(id),
  quantity integer not null check (quantity between 1 and 25),
  unique(cart_id, variant_id)
);
create table if not exists public.wishlists (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references auth.users(id) on delete cascade,
  product_id uuid not null references public.products(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique(customer_id, product_id)
);

create table if not exists public.addresses (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references auth.users(id) on delete cascade,
  full_name text not null,
  phone text not null,
  line1 text not null,
  line2 text not null default '',
  city text not null,
  state text not null,
  postal_code text not null,
  country text not null default 'India',
  is_default boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists addresses_customer_idx on public.addresses(customer_id);

create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  order_number text not null unique,
  idempotency_key text not null unique,
  customer_id uuid references auth.users(id) on delete set null,
  customer_name text not null,
  email text not null,
  phone text not null,
  shipping_address jsonb not null,
  status text not null default 'pending_confirmation' check (status in ('pending_confirmation','pending_payment','confirmed','processing','packed','shipped','delivered','cancelled','payment_failed')),
  payment_method text not null check (payment_method in ('cod','razorpay')),
  payment_status text not null default 'pending' check (payment_status in ('pending','paid','failed','refunded','partially_refunded','cod_due')),
  subtotal_paise bigint not null default 0 check (subtotal_paise >= 0),
  shipping_paise bigint not null default 0 check (shipping_paise >= 0),
  discount_paise bigint not null default 0 check (discount_paise >= 0),
  tax_paise bigint not null default 0 check (tax_paise >= 0),
  total_paise bigint not null default 0 check (total_paise >= 0),
  razorpay_order_id text unique,
  razorpay_payment_id text unique,
  tracking_number text,
  carrier text,
  tracking_url text,
  notes text not null default '',
  paid_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists orders_customer_created_idx on public.orders(customer_id, created_at desc);
create index if not exists orders_email_created_idx on public.orders(email, created_at desc);
create index if not exists orders_status_created_idx on public.orders(status, created_at desc);

create table if not exists public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  product_id uuid references public.products(id) on delete set null,
  variant_id uuid references public.product_variants(id) on delete restrict,
  product_name text not null,
  sku text not null,
  size text not null,
  color text not null,
  unit_price_paise bigint not null check (unit_price_paise >= 0),
  quantity integer not null check (quantity between 1 and 25),
  line_total_paise bigint not null check (line_total_paise >= 0),
  created_at timestamptz not null default now()
);
create index if not exists order_items_order_idx on public.order_items(order_id);

create table if not exists public.payments (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  provider text not null,
  provider_reference text,
  provider_payment_id text,
  status text not null check (status in ('created','pending','captured','failed','refunded')),
  amount_paise bigint not null check (amount_paise >= 0),
  captured_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(provider, provider_reference)
);
create index if not exists payments_order_idx on public.payments(order_id);

create table if not exists public.coupons (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  discount_type text not null check (discount_type in ('percentage','fixed')),
  discount_value integer not null check (discount_value > 0),
  minimum_order_paise bigint not null default 0,
  max_discount_paise bigint,
  usage_limit integer,
  usage_count integer not null default 0,
  starts_at timestamptz,
  expires_at timestamptz,
  is_active boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.shipments (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null unique references public.orders(id) on delete cascade,
  carrier text,
  tracking_number text,
  tracking_url text,
  status text not null default 'pending',
  shipped_at timestamptz,
  delivered_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.reviews (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  customer_id uuid not null references auth.users(id) on delete cascade,
  order_id uuid not null references public.orders(id) on delete restrict,
  rating integer not null check (rating between 1 and 5),
  title text not null default '',
  body text not null default '',
  status text not null default 'pending' check (status in ('pending','published','rejected')),
  created_at timestamptz not null default now(),
  unique(customer_id, product_id, order_id)
);

create table if not exists public.store_settings (
  key text primary key,
  value jsonb not null default '{}'::jsonb,
  is_public boolean not null default false,
  updated_at timestamptz not null default now()
);
create table if not exists public.activity_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references auth.users(id) on delete set null,
  action text not null,
  entity_type text not null,
  entity_id uuid,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index if not exists activity_logs_created_idx on public.activity_logs(created_at desc);

create table if not exists public.newsletter_subscribers (
  id uuid primary key default gen_random_uuid(),
  email text not null unique,
  status text not null default 'subscribed' check (status in ('subscribed','unsubscribed')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Atomic order creation: locks each selected variant, rechecks inventory and price,
-- reserves inventory, snapshots line items, and calculates the current shipping rule.
create or replace function public.zerco_place_order(
  p_idempotency_key text,
  p_customer_id uuid,
  p_customer_name text,
  p_email text,
  p_phone text,
  p_shipping_address jsonb,
  p_payment_method text,
  p_items jsonb
) returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_order_id uuid;
  v_order_number text;
  v_existing public.orders%rowtype;
  v_item jsonb;
  v_variant record;
  v_quantity integer;
  v_price bigint;
  v_subtotal bigint := 0;
  v_shipping bigint := 0;
  v_total bigint := 0;
begin
  if p_payment_method not in ('cod','razorpay') then raise exception 'invalid payment method'; end if;
  if jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) < 1 or jsonb_array_length(p_items) > 30 then raise exception 'invalid items'; end if;

  select * into v_existing from public.orders where idempotency_key = p_idempotency_key;
  if found then
    return jsonb_build_object('order_id', v_existing.id, 'order_number', v_existing.order_number,
      'subtotal_paise', v_existing.subtotal_paise, 'shipping_paise', v_existing.shipping_paise, 'total_paise', v_existing.total_paise,
      'razorpay_order_id', v_existing.razorpay_order_id, 'status', v_existing.status, 'payment_status', v_existing.payment_status);
  end if;

  v_order_id := gen_random_uuid();
  v_order_number := 'ZRC-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 10));
  insert into public.orders(id, order_number, idempotency_key, customer_id, customer_name, email, phone, shipping_address,
    status, payment_method, payment_status)
  values (v_order_id, v_order_number, p_idempotency_key, p_customer_id, p_customer_name, lower(p_email), p_phone,
    p_shipping_address, case when p_payment_method = 'cod' then 'pending_confirmation' else 'pending_payment' end,
    p_payment_method, case when p_payment_method = 'cod' then 'cod_due' else 'pending' end);

  for v_item in select * from jsonb_array_elements(p_items) loop
    v_quantity := (v_item->>'quantity')::integer;
    if v_quantity < 1 or v_quantity > 10 then raise exception 'invalid quantity'; end if;
    select pv.id, pv.product_id, pv.sku, pv.size, pv.color, pv.stock_quantity, pv.price_override_paise,
      p.name as product_name, p.price_paise, p.status as product_status
    into v_variant
    from public.product_variants pv
    join public.products p on p.id = pv.product_id
    where pv.id = (v_item->>'variant_id')::uuid and pv.is_active = true and p.status = 'active'
    for update of pv;
    if not found then raise exception 'variant unavailable'; end if;
    if v_variant.stock_quantity < v_quantity then raise exception 'insufficient stock'; end if;
    v_price := coalesce(v_variant.price_override_paise, v_variant.price_paise);
    update public.product_variants set stock_quantity = stock_quantity - v_quantity, updated_at = now() where id = v_variant.id;
    insert into public.order_items(order_id, product_id, variant_id, product_name, sku, size, color, unit_price_paise, quantity, line_total_paise)
      values (v_order_id, v_variant.product_id, v_variant.id, v_variant.product_name, v_variant.sku, v_variant.size, v_variant.color, v_price, v_quantity, v_price * v_quantity);
    insert into public.inventory_movements(variant_id, quantity_delta, movement_type, reason, order_id)
      values (v_variant.id, -v_quantity, 'order_reserved', 'Reserved at checkout', v_order_id);
    v_subtotal := v_subtotal + (v_price * v_quantity);
  end loop;

  v_shipping := case when v_subtotal >= 199900 then 0 else 9900 end;
  v_total := v_subtotal + v_shipping;
  update public.orders set subtotal_paise = v_subtotal, shipping_paise = v_shipping, total_paise = v_total, updated_at = now() where id = v_order_id;
  return jsonb_build_object('order_id', v_order_id, 'order_number', v_order_number, 'subtotal_paise', v_subtotal,
    'shipping_paise', v_shipping, 'total_paise', v_total,
    'status', case when p_payment_method = 'cod' then 'pending_confirmation' else 'pending_payment' end,
    'payment_status', case when p_payment_method = 'cod' then 'cod_due' else 'pending' end);
end;
$$;

create or replace function public.zerco_cancel_unpaid_order(p_order_id uuid, p_reason text default 'Cancelled')
returns boolean language plpgsql security definer set search_path = public as $$
declare
  v_order public.orders%rowtype;
  v_line record;
begin
  select * into v_order from public.orders where id = p_order_id for update;
  if not found or v_order.payment_status = 'paid' or v_order.status = 'cancelled' then return false; end if;
  update public.orders set status = 'cancelled', notes = coalesce(notes, '') || E'\n' || p_reason, updated_at = now() where id = p_order_id;
  for v_line in select variant_id, quantity from public.order_items where order_id = p_order_id loop
    update public.product_variants set stock_quantity = stock_quantity + v_line.quantity, updated_at = now() where id = v_line.variant_id;
    insert into public.inventory_movements(variant_id, quantity_delta, movement_type, reason, order_id)
      values (v_line.variant_id, v_line.quantity, 'order_release', p_reason, p_order_id);
  end loop;
  return true;
end;
$$;

-- Captured-payment reconciliation is row-locked and safe against a concurrent admin cancellation.
-- If payment captures after cancellation, preserve the cancelled fulfilment status and raise a review log.
create or replace function public.zerco_mark_payment_captured(
  p_gateway_order_id text,
  p_payment_id text,
  p_amount_paise bigint
) returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_order public.orders%rowtype;
  v_manual_review boolean;
  v_was_paid boolean;
begin
  select * into v_order from public.orders where razorpay_order_id = p_gateway_order_id for update;
  if not found then raise exception 'Gateway order does not match a store order'; end if;
  if v_order.total_paise <> p_amount_paise then raise exception 'Captured amount does not match the store order'; end if;
  if v_order.payment_status = 'paid' and v_order.razorpay_payment_id is distinct from p_payment_id then
    raise exception 'A different payment is already recorded for this order';
  end if;
  v_was_paid := v_order.payment_status = 'paid';
  v_manual_review := v_order.status = 'cancelled';
  if not v_was_paid then
    update public.orders
      set payment_status = 'paid',
          status = case when status = 'cancelled' then 'cancelled' else 'confirmed' end,
          razorpay_payment_id = p_payment_id,
          paid_at = coalesce(paid_at, now()),
          updated_at = now()
      where id = v_order.id;
  end if;
  insert into public.payments(order_id, provider, provider_reference, provider_payment_id, status, amount_paise, captured_at, updated_at)
    values(v_order.id, 'razorpay', p_gateway_order_id, p_payment_id, 'captured', p_amount_paise, now(), now())
    on conflict(provider, provider_reference) do update
      set provider_payment_id = excluded.provider_payment_id, status = 'captured', amount_paise = excluded.amount_paise,
          captured_at = coalesce(public.payments.captured_at, excluded.captured_at), updated_at = now();
  if v_manual_review and not v_was_paid then
    insert into public.activity_logs(action, entity_type, entity_id, metadata)
      values('payment.captured_after_cancellation', 'order', v_order.id,
        jsonb_build_object('gateway_order_id', p_gateway_order_id, 'payment_id', p_payment_id, 'requires_manual_review', true));
  end if;
  return jsonb_build_object('success', true, 'manual_review', v_manual_review, 'already_paid', v_was_paid);
end;
$$;

revoke all on function public.zerco_place_order(text,uuid,text,text,text,jsonb,text,jsonb) from public, anon, authenticated;
revoke all on function public.zerco_cancel_unpaid_order(uuid,text) from public, anon, authenticated;
revoke all on function public.zerco_mark_payment_captured(text,text,bigint) from public, anon, authenticated;
grant execute on function public.zerco_place_order(text,uuid,text,text,text,jsonb,text,jsonb) to service_role;
grant execute on function public.zerco_cancel_unpaid_order(uuid,text) to service_role;
grant execute on function public.zerco_mark_payment_captured(text,text,bigint) to service_role;

-- Row-level security. Server routes use the service role only after admin checks.
alter table public.profiles enable row level security;
alter table public.categories enable row level security;
alter table public.products enable row level security;
alter table public.product_images enable row level security;
alter table public.product_variants enable row level security;
alter table public.inventory_movements enable row level security;
alter table public.carts enable row level security;
alter table public.cart_items enable row level security;
alter table public.wishlists enable row level security;
alter table public.addresses enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.payments enable row level security;
alter table public.coupons enable row level security;
alter table public.shipments enable row level security;
alter table public.reviews enable row level security;
alter table public.store_settings enable row level security;
alter table public.activity_logs enable row level security;
alter table public.newsletter_subscribers enable row level security;

create policy "profile_read_own_or_admin" on public.profiles for select to authenticated using (id = auth.uid() or public.is_admin());
create policy "profile_update_own_or_admin" on public.profiles for update to authenticated using (id = auth.uid() or public.is_admin()) with check (id = auth.uid() or public.is_admin());
create policy "categories_public_visible" on public.categories for select to anon, authenticated using (is_visible = true or public.is_admin());
create policy "categories_admin_all" on public.categories for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "products_public_active" on public.products for select to anon, authenticated using (status = 'active' or public.is_admin());
create policy "products_admin_all" on public.products for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "images_public_active_product" on public.product_images for select to anon, authenticated using (exists(select 1 from public.products p where p.id = product_id and (p.status = 'active' or public.is_admin())));
create policy "images_admin_all" on public.product_images for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "variants_public_active_product" on public.product_variants for select to anon, authenticated using (is_active = true and exists(select 1 from public.products p where p.id = product_id and (p.status = 'active' or public.is_admin())));
create policy "variants_admin_all" on public.product_variants for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "inventory_admin_only" on public.inventory_movements for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "carts_customer_own" on public.carts for all to authenticated using (customer_id = auth.uid()) with check (customer_id = auth.uid());
create policy "cart_items_customer_own" on public.cart_items for all to authenticated using (exists(select 1 from public.carts c where c.id = cart_id and c.customer_id = auth.uid())) with check (exists(select 1 from public.carts c where c.id = cart_id and c.customer_id = auth.uid()));
create policy "wishlist_customer_own" on public.wishlists for all to authenticated using (customer_id = auth.uid()) with check (customer_id = auth.uid());
create policy "addresses_customer_own" on public.addresses for all to authenticated using (customer_id = auth.uid()) with check (customer_id = auth.uid());
create policy "orders_customer_or_admin_read" on public.orders for select to authenticated using (customer_id = auth.uid() or public.is_admin());
create policy "orders_admin_update" on public.orders for update to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "order_items_customer_or_admin_read" on public.order_items for select to authenticated using (exists(select 1 from public.orders o where o.id = order_id and (o.customer_id = auth.uid() or public.is_admin())));
create policy "payments_customer_or_admin_read" on public.payments for select to authenticated using (exists(select 1 from public.orders o where o.id = order_id and (o.customer_id = auth.uid() or public.is_admin())));
create policy "payments_admin_update" on public.payments for update to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "coupons_active_read" on public.coupons for select to anon, authenticated using (is_active = true or public.is_admin());
create policy "coupons_admin_all" on public.coupons for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "shipments_customer_or_admin_read" on public.shipments for select to authenticated using (exists(select 1 from public.orders o where o.id = order_id and (o.customer_id = auth.uid() or public.is_admin())));
create policy "shipments_admin_all" on public.shipments for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "reviews_public_published" on public.reviews for select to anon, authenticated using (status = 'published' or customer_id = auth.uid() or public.is_admin());
create policy "reviews_customer_create" on public.reviews for insert to authenticated with check (
  customer_id = auth.uid() and status = 'pending' and exists (
    select 1 from public.orders o join public.order_items oi on oi.order_id = o.id
    where o.id = reviews.order_id and o.customer_id = auth.uid() and o.status = 'delivered' and oi.product_id = reviews.product_id
  )
);
create policy "reviews_admin_update" on public.reviews for update to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "settings_public_read" on public.store_settings for select to anon, authenticated using (is_public = true or public.is_admin());
create policy "settings_admin_all" on public.store_settings for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "activity_admin_only" on public.activity_logs for all to authenticated using (public.is_admin()) with check (public.is_admin());
-- Newsletter writes are server-only; there is intentionally no anon insert policy.

-- No review rows, prices, variants or real product records are seeded here.
-- Owner must replace the sample preview catalogue with verified products and stock.


-- Bulk CSV import: one row per size/colour variant; grouped product JSON is applied atomically.
create or replace function public.zerco_bulk_import_products(p_products jsonb)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_product jsonb;
  v_variant jsonb;
  v_image jsonb;
  v_product_id uuid;
  v_category_id uuid;
  v_variant_id uuid;
  v_previous_stock integer;
  v_stock_delta integer;
  v_product_count integer := 0;
  v_variant_count integer := 0;
  v_image_count integer := 0;
begin
  if jsonb_typeof(p_products) <> 'array' or jsonb_array_length(p_products) < 1 or jsonb_array_length(p_products) > 500 then
    raise exception 'Invalid product batch size';
  end if;
  for v_product in select * from jsonb_array_elements(p_products) loop
    select id into v_category_id from public.categories where slug = v_product->>'category_slug' and is_visible = true;
    if v_category_id is null then raise exception 'Unknown category slug: %', v_product->>'category_slug'; end if;
    insert into public.products(category_id,slug,name,description,fit,fabric,care_instructions,price_paise,compare_at_paise,status,is_new,is_best_seller,is_featured)
    values(v_category_id, v_product->>'slug', v_product->>'name', coalesce(v_product->>'description',''), coalesce(v_product->>'fit',''), coalesce(v_product->>'fabric',''), coalesce(v_product->>'care_instructions',''), (v_product->>'price_paise')::bigint, nullif(v_product->>'compare_at_paise','')::bigint, 'draft', coalesce((v_product->>'is_new')::boolean,false), coalesce((v_product->>'is_best_seller')::boolean,false), coalesce((v_product->>'is_featured')::boolean,false))
    on conflict(slug) do update set category_id=excluded.category_id,name=excluded.name,description=excluded.description,fit=excluded.fit,fabric=excluded.fabric,care_instructions=excluded.care_instructions,price_paise=excluded.price_paise,compare_at_paise=excluded.compare_at_paise,status='draft',is_new=excluded.is_new,is_best_seller=excluded.is_best_seller,is_featured=excluded.is_featured,updated_at=now()
      where public.products.status = 'draft'
    returning id into v_product_id;
    if v_product_id is null then raise exception 'Product slug % already exists as a published or archived record; import it under a new slug or update it manually', v_product->>'slug'; end if;
    v_product_count := v_product_count + 1;
    for v_image in select * from jsonb_array_elements(coalesce(v_product->'images','[]'::jsonb)) loop
      if not exists(select 1 from public.product_images where product_id=v_product_id and url=v_image->>'url') then
        insert into public.product_images(product_id,url,alt_text,position,is_primary)
        values(v_product_id,v_image->>'url',coalesce(v_image->>'alt_text',''),coalesce((v_image->>'position')::integer,0),coalesce((v_image->>'position')::integer,0)=0);
        v_image_count := v_image_count + 1;
      end if;
    end loop;
    for v_variant in select * from jsonb_array_elements(coalesce(v_product->'variants','[]'::jsonb)) loop
      select id, stock_quantity into v_variant_id, v_previous_stock
      from public.product_variants
      where product_id=v_product_id and size=v_variant->>'size' and color=v_variant->>'color'
      for update;
      if found then
        update public.product_variants
        set sku=v_variant->>'sku', stock_quantity=(v_variant->>'stock_quantity')::integer,
            price_override_paise=nullif(v_variant->>'price_override_paise','')::bigint,
            is_active=true, updated_at=now()
        where id=v_variant_id;
        v_stock_delta := (v_variant->>'stock_quantity')::integer - v_previous_stock;
      else
        insert into public.product_variants(product_id,sku,size,color,stock_quantity,price_override_paise,is_active)
        values(v_product_id,v_variant->>'sku',v_variant->>'size',v_variant->>'color',(v_variant->>'stock_quantity')::integer,nullif(v_variant->>'price_override_paise','')::bigint,true)
        returning id into v_variant_id;
        v_stock_delta := (v_variant->>'stock_quantity')::integer;
      end if;
      if v_stock_delta <> 0 then
        insert into public.inventory_movements(variant_id,quantity_delta,movement_type,reason)
        values(v_variant_id,v_stock_delta,case when v_stock_delta > 0 then 'stock_received' else 'stock_adjustment' end,'Stock quantity set by CSV import');
      end if;
      v_variant_count := v_variant_count + 1;
    end loop;
  end loop;
  return jsonb_build_object('products',v_product_count,'variants',v_variant_count,'images',v_image_count);
end;
$$;
revoke all on function public.zerco_bulk_import_products(jsonb) from public, anon, authenticated;
grant execute on function public.zerco_bulk_import_products(jsonb) to service_role;

-- Atomic inventory adjustment: serialises owner edits with checkout stock reservations.
create or replace function public.zerco_adjust_inventory(p_variant_id uuid, p_target_quantity integer, p_actor_id uuid)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_current integer;
  v_delta integer;
begin
  if p_target_quantity < 0 or p_target_quantity > 100000 then raise exception 'Invalid stock quantity'; end if;
  select stock_quantity into v_current from public.product_variants where id=p_variant_id for update;
  if not found then raise exception 'Variant not found'; end if;
  v_delta := p_target_quantity - v_current;
  update public.product_variants set stock_quantity=p_target_quantity,updated_at=now() where id=p_variant_id;
  if v_delta <> 0 then
    insert into public.inventory_movements(variant_id,quantity_delta,movement_type,reason,actor_id)
    values(p_variant_id,v_delta,case when v_delta > 0 then 'stock_received' else 'stock_adjustment' end,'Owner dashboard stock adjustment',p_actor_id);
  end if;
  return jsonb_build_object('stock_quantity',p_target_quantity,'delta',v_delta);
end;
$$;
revoke all on function public.zerco_adjust_inventory(uuid,integer,uuid) from public, anon, authenticated;
grant execute on function public.zerco_adjust_inventory(uuid,integer,uuid) to service_role;

-- Public product imagery can be read by shoppers; owner mutations are server-authorised.
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values ('product-images','product-images',true,6291456,array['image/jpeg','image/png','image/webp'])
on conflict(id) do update set public=true,file_size_limit=6291456,allowed_mime_types=array['image/jpeg','image/png','image/webp'];
drop policy if exists "product_images_public_read" on storage.objects;
drop policy if exists "product_images_admin_insert" on storage.objects;
drop policy if exists "product_images_admin_update" on storage.objects;
drop policy if exists "product_images_admin_delete" on storage.objects;
drop policy if exists "Public product image read" on storage.objects;
drop policy if exists "Admin product image management" on storage.objects;
create policy "product_images_public_read" on storage.objects for select to anon, authenticated using (bucket_id='product-images');
drop policy if exists "product_images_admin_insert" on storage.objects;
create policy "product_images_admin_insert" on storage.objects for insert to authenticated with check (bucket_id='product-images' and public.is_admin());
drop policy if exists "product_images_admin_update" on storage.objects;
create policy "product_images_admin_update" on storage.objects for update to authenticated using (bucket_id='product-images' and public.is_admin()) with check (bucket_id='product-images' and public.is_admin());
drop policy if exists "product_images_admin_delete" on storage.objects;
create policy "product_images_admin_delete" on storage.objects for delete to authenticated using (bucket_id='product-images' and public.is_admin());
