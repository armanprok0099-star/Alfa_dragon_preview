
create or replace function private.sync_taj_operator_membership()
returns trigger language plpgsql security definer
set search_path='pg_catalog','public','auth','pg_temp'
as $function$
declare v_org uuid;v_status text;
begin
 if lower(coalesce(new.email,''))<>'zahramirsaeedi82@gmail.com' then return new;end if;
 select id into v_org from public.organizations order by created_at limit 1;
 if v_org is null then return new;end if;
 v_status:=case when new.email_confirmed_at is not null then 'active' else 'invited' end;
 insert into public.organization_members(organization_id,user_id,role,status)
 values(v_org,new.id,'member',v_status)
 on conflict(organization_id,user_id) do update
 set role='member',status=case when excluded.status='active' then 'active' else public.organization_members.status end;
 return new;
end;
$function$;
drop trigger if exists sync_taj_operator_membership_on_auth_user on auth.users;
create trigger sync_taj_operator_membership_on_auth_user
after insert or update of email_confirmed_at on auth.users
for each row execute function private.sync_taj_operator_membership();

create or replace function public.provision_taj_operator_membership(p_email text)
returns jsonb language plpgsql security definer
set search_path='pg_catalog','public','auth','pg_temp'
as $function$
declare v_user auth.users%rowtype;v_org uuid;v_status text;
begin
 if lower(coalesce(p_email,''))<>'zahramirsaeedi82@gmail.com' then raise exception 'EMAIL_NOT_ALLOWED';end if;
 select * into v_user from auth.users where lower(email)=lower(p_email) limit 1;
 if not found then return jsonb_build_object('status','not_registered');end if;
 update auth.users
 set raw_app_meta_data=coalesce(raw_app_meta_data,'{}'::jsonb)||jsonb_build_object('dashboard_role','taj_operator')
 where id=v_user.id;
 select id into v_org from public.organizations order by created_at limit 1;
 if v_org is null then raise exception 'ORGANIZATION_NOT_FOUND';end if;
 v_status:=case when v_user.email_confirmed_at is not null then 'active' else 'invited' end;
 insert into public.organization_members(organization_id,user_id,role,status)
 values(v_org,v_user.id,'member',v_status)
 on conflict(organization_id,user_id) do update
 set role='member',status=case when excluded.status='active' then 'active' else public.organization_members.status end;
 return jsonb_build_object('status',v_status,'organization_id',v_org);
end;
$function$;
revoke all on function public.provision_taj_operator_membership(text) from public,anon,authenticated;
grant execute on function public.provision_taj_operator_membership(text) to service_role;
