begin;
create extension if not exists pgcrypto;

create table public.admin_users (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);
alter table public.admin_users enable row level security;
revoke all on public.admin_users from anon, authenticated;
grant select on public.admin_users to authenticated;
create policy admin_self_read on public.admin_users for select to authenticated
  using (user_id = (select auth.uid()));

create function public.is_admin() returns boolean
language sql stable security definer set search_path = ''
as $$ select exists (select 1 from public.admin_users where user_id = (select auth.uid())) $$;
revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to anon, authenticated;

create table public.categories (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 100),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  sort_order integer not null default 0
);
create table public.products (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 160),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  description text not null default '',
  details text not null default '',
  price numeric(12,2) not null check (price > 0),
  original_price numeric(12,2) check (original_price is null or original_price >= price),
  category_id uuid not null references public.categories(id) on delete restrict,
  available boolean not null default true,
  is_published boolean not null default false,
  is_featured boolean not null default false,
  is_new boolean not null default false,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index products_category_idx on public.products(category_id);
create table public.product_images (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  path text not null check (char_length(path) between 1 and 1000),
  alt text not null default '',
  sort_order integer not null default 0
);
create index product_images_product_idx on public.product_images(product_id);
create table public.product_variants (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  size text not null check (char_length(size) between 1 and 40),
  color text not null check (char_length(color) between 1 and 80),
  color_hex text not null default '#888888' check (color_hex ~ '^#[0-9a-fA-F]{6}$'),
  available boolean not null default true,
  unique (product_id, size, color)
);
create index product_variants_product_idx on public.product_variants(product_id);
create table public.website_content (
  id text primary key,
  kind text not null check (kind in ('text','image','url')),
  value text not null default '',
  is_published boolean not null default true
);
create function public.touch_product() returns trigger
language plpgsql set search_path = '' as $$
begin new.updated_at = now(); return new; end;
$$;
create trigger products_updated before update on public.products
for each row execute function public.touch_product();

alter table public.categories enable row level security;
alter table public.products enable row level security;
alter table public.product_images enable row level security;
alter table public.product_variants enable row level security;
alter table public.website_content enable row level security;
revoke all on public.categories, public.products, public.product_images, public.product_variants, public.website_content from anon, authenticated;
grant select on public.categories, public.products, public.product_images, public.product_variants, public.website_content to anon, authenticated;
grant insert, update, delete on public.categories, public.products, public.product_images, public.product_variants to authenticated;
-- Content slots are predefined. Administrators may change values and publication only.
grant update (value, is_published) on public.website_content to authenticated;

create policy categories_read on public.categories for select using (true);
create policy categories_write on public.categories for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy products_read on public.products for select using (is_published or (select public.is_admin()));
create policy products_write on public.products for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy images_read on public.product_images for select using (
  (select public.is_admin()) or exists (select 1 from public.products p where p.id = product_id and p.is_published)
);
create policy images_write on public.product_images for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy variants_read on public.product_variants for select using (
  (select public.is_admin()) or exists (select 1 from public.products p where p.id = product_id and p.is_published)
);
create policy variants_write on public.product_variants for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy content_read on public.website_content for select using (is_published or (select public.is_admin()));
create policy content_update on public.website_content for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('merch-images','merch-images',true,8388608,array['image/jpeg','image/png','image/webp','image/avif'])
on conflict (id) do update set public = excluded.public, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;
create policy merch_storage_read on storage.objects for select using (bucket_id = 'merch-images');
create policy merch_storage_insert on storage.objects for insert to authenticated with check (
  bucket_id = 'merch-images' and (select public.is_admin())
  and (storage.foldername(name))[1] in ('products','banners','gallery','brand')
);
create policy merch_storage_update on storage.objects for update to authenticated using (
  bucket_id = 'merch-images' and (select public.is_admin())
) with check (
  bucket_id = 'merch-images' and (select public.is_admin())
  and (storage.foldername(name))[1] in ('products','banners','gallery','brand')
);
create policy merch_storage_delete on storage.objects for delete to authenticated using (
  bucket_id = 'merch-images' and (select public.is_admin())
);
commit;
