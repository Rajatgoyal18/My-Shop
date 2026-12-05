-- ═══════════════════════════════════════════════════════════════
--  Goyal Garments — Supabase setup
--  Supabase dashboard → SQL Editor → New query → paste this whole file → Run.
--  Safe to re-run: every statement is idempotent.
-- ═══════════════════════════════════════════════════════════════

-- 1) Products table
create table if not exists public.products (
  id          uuid primary key default gen_random_uuid(),
  title       text not null,
  description text,
  price       numeric(10,2) not null check (price >= 0),
  mrp         numeric(10,2),
  category    text not null check (category in ('men', 'women', 'kids')),
  brand       text,
  sizes       text[] not null default '{}',
  images      text[] not null default '{}',
  in_stock    boolean not null default true,
  created_at  timestamptz not null default now()
);

create index if not exists products_created_at_idx on public.products (created_at desc);

-- 2) Admin allow-list: only users listed here can change products
create table if not exists public.admins (
  user_id uuid primary key references auth.users (id) on delete cascade
);

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (select 1 from public.admins where user_id = auth.uid());
$$;

grant execute on function public.is_admin() to anon, authenticated;

-- 3) Access rules: anyone can view products, only admins can change them.
--    Explicit grants keep this working even when "auto-grant API access" is off;
--    the admins table is never exposed through the API.
grant usage on schema public to anon, authenticated;
grant select on public.products to anon, authenticated;
grant insert, update, delete on public.products to authenticated;
revoke all on public.admins from anon, authenticated;

alter table public.products enable row level security;
alter table public.admins   enable row level security;

drop policy if exists "Anyone can view products" on public.products;
drop policy if exists "Admins can add products"  on public.products;
drop policy if exists "Admins can edit products" on public.products;
drop policy if exists "Admins can delete products" on public.products;

create policy "Anyone can view products"   on public.products for select using (true);
create policy "Admins can add products"    on public.products for insert to authenticated with check (public.is_admin());
create policy "Admins can edit products"   on public.products for update to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "Admins can delete products" on public.products for delete to authenticated using (public.is_admin());
-- (No policies on admins = nobody can read or modify it via the API; is_admin() still works.)

-- 4) Public storage bucket for product photos (only admins can upload/delete)
insert into storage.buckets (id, name, public)
values ('product-images', 'product-images', true)
on conflict (id) do update set public = true;

drop policy if exists "Admins can read product images"   on storage.objects;
drop policy if exists "Admins can upload product images" on storage.objects;
drop policy if exists "Admins can update product images" on storage.objects;
drop policy if exists "Admins can delete product images" on storage.objects;

create policy "Admins can read product images"   on storage.objects for select to authenticated using (bucket_id = 'product-images' and public.is_admin());
create policy "Admins can upload product images" on storage.objects for insert to authenticated with check (bucket_id = 'product-images' and public.is_admin());
create policy "Admins can update product images" on storage.objects for update to authenticated using (bucket_id = 'product-images' and public.is_admin());
create policy "Admins can delete product images" on storage.objects for delete to authenticated using (bucket_id = 'product-images' and public.is_admin());


-- ═══════════════════════════════════════════════════════════════
--  5) MAKE THE OWNER AN ADMIN
--     First create the user in Authentication → Users → Add user
--     (tick "Auto Confirm User"). Then replace the email below and run only this line:
-- ═══════════════════════════════════════════════════════════════
-- insert into public.admins (user_id) select id from auth.users where email = 'owner@example.com';
