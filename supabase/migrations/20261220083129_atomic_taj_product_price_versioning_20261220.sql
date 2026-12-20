
create or replace function public.alfa_dragon_commit_product_price_version(
  p_organization_id uuid,p_product_id uuid,p_price_label text,p_unit text,p_currency text,
  p_price numeric,p_effective_from date,p_notes text,p_confirm_final_write boolean
)
returns uuid language plpgsql security invoker
set search_path = pg_catalog, public, private
as $$
declare v_price_id uuid;
begin
  if auth.uid() is null then raise exception 'AUTHENTICATED_SESSION_REQUIRED'; end if;
  if coalesce(p_confirm_final_write,false) is not true then raise exception 'FINAL_CONFIRMATION_REQUIRED'; end if;
  if p_organization_id is null or not private.can_write_org(p_organization_id) then raise exception 'ORGANIZATION_WRITE_ACCESS_DENIED'; end if;
  if p_product_id is null or nullif(btrim(p_price_label),'') is null or nullif(btrim(p_unit),'') is null
     or nullif(btrim(p_currency),'') is null or p_effective_from is null or p_price is null or p_price<=0 then
    raise exception 'INVALID_PRODUCT_PRICE_INPUT';
  end if;
  if not exists(select 1 from public.products p where p.id=p_product_id and p.organization_id=p_organization_id and p.is_active=true) then
    raise exception 'PRODUCT_NOT_FOUND_OR_INACTIVE';
  end if;
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(
    p_organization_id::text||'|'||p_product_id::text||'|'||lower(btrim(p_price_label))||'|'||
    lower(btrim(p_unit))||'|'||upper(btrim(p_currency)),0
  ));
  if exists(select 1 from public.product_price_versions v
    where v.organization_id=p_organization_id and v.product_id=p_product_id
      and lower(v.price_label)=lower(btrim(p_price_label)) and lower(v.unit)=lower(btrim(p_unit))
      and upper(coalesce(v.currency,''))=upper(btrim(p_currency))
      and v.is_current=true and v.effective_from>=p_effective_from) then
    raise exception 'EFFECTIVE_DATE_MUST_FOLLOW_CURRENT_VERSION';
  end if;
  update public.product_price_versions v set is_current=false,effective_to=p_effective_from-1,updated_by=auth.uid()
    where v.organization_id=p_organization_id and v.product_id=p_product_id
      and lower(v.price_label)=lower(btrim(p_price_label)) and lower(v.unit)=lower(btrim(p_unit))
      and upper(coalesce(v.currency,''))=upper(btrim(p_currency)) and v.is_current=true;
  insert into public.product_price_versions(organization_id,product_id,price_label,unit,currency,price,effective_from,effective_to,is_current,notes,created_by,updated_by)
    values(p_organization_id,p_product_id,btrim(p_price_label),btrim(p_unit),upper(btrim(p_currency)),p_price,p_effective_from,null,true,nullif(btrim(p_notes),''),auth.uid(),auth.uid())
    returning id into v_price_id;
  return v_price_id;
end;
$$;
revoke all on function public.alfa_dragon_commit_product_price_version(uuid,uuid,text,text,text,numeric,date,text,boolean) from public,anon;
grant execute on function public.alfa_dragon_commit_product_price_version(uuid,uuid,text,text,text,numeric,date,text,boolean) to authenticated;
