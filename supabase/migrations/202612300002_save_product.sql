begin;
-- One transaction for a product and its children. RLS also applies to every statement.
create function public.save_product(p_product jsonb, p_images jsonb, p_variants jsonb)
returns uuid language plpgsql security invoker set search_path = '' as $$
declare product_uuid uuid := (p_product->>'id')::uuid;
begin
  if not public.is_admin() then raise exception 'Administrator access required' using errcode = '42501'; end if;
  if product_uuid is null then raise exception 'Product ID required'; end if;
  insert into public.products (id,name,slug,description,details,price,original_price,category_id,available,is_published,is_featured,is_new,sort_order)
  select id,name,slug,description,details,price,original_price,category_id,available,is_published,is_featured,is_new,sort_order
  from jsonb_to_record(p_product) as x(id uuid,name text,slug text,description text,details text,price numeric,
    original_price numeric,category_id uuid,available boolean,is_published boolean,is_featured boolean,is_new boolean,sort_order integer)
  on conflict (id) do update set name=excluded.name,slug=excluded.slug,description=excluded.description,
    details=excluded.details,price=excluded.price,original_price=excluded.original_price,category_id=excluded.category_id,
    available=excluded.available,is_published=excluded.is_published,is_featured=excluded.is_featured,
    is_new=excluded.is_new,sort_order=excluded.sort_order;
  delete from public.product_images where product_id=product_uuid;
  insert into public.product_images (id,product_id,path,alt,sort_order)
  select id,product_uuid,path,alt,sort_order from jsonb_to_recordset(p_images) as x(id uuid,path text,alt text,sort_order integer);
  delete from public.product_variants where product_id=product_uuid;
  insert into public.product_variants (id,product_id,size,color,color_hex,available)
  select id,product_uuid,size,color,color_hex,available from jsonb_to_recordset(p_variants) as x(id uuid,size text,color text,color_hex text,available boolean);
  return product_uuid;
end;
$$;
revoke all on function public.save_product(jsonb,jsonb,jsonb) from public, anon;
grant execute on function public.save_product(jsonb,jsonb,jsonb) to authenticated;
commit;
