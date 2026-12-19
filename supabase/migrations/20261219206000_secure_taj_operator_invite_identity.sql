-- Requires the private Vault secret alfa_taj_operator_invite_email to be provisioned outside source control.
create or replace function private.assign_taj_operator_role()
returns trigger language plpgsql security definer
set search_path='pg_catalog','public','auth','pg_temp'
as $function$
declare v_target_email text;
begin
 select decrypted_secret into v_target_email from vault.decrypted_secrets where name='alfa_taj_operator_invite_email';
 if v_target_email is not null and lower(coalesce(new.email,''))=lower(v_target_email) then
  new.raw_app_meta_data:=coalesce(new.raw_app_meta_data,'{}'::jsonb)||jsonb_build_object('dashboard_role','taj_operator');
 end if;
 return new;
end;$function$;

create or replace function private.sync_taj_operator_membership()
returns trigger language plpgsql security definer
set search_path='pg_catalog','public','auth','pg_temp'
as $function$
declare v_org uuid;v_status text;v_target_email text;
begin
 select decrypted_secret into v_target_email from vault.decrypted_secrets where name='alfa_taj_operator_invite_email';
 if v_target_email is null or lower(coalesce(new.email,''))<>lower(v_target_email) then return new;end if;
 select id into v_org from public.organizations order by created_at limit 1;
 if v_org is null then return new;end if;
 v_status:=case when new.email_confirmed_at is not null then 'active' else 'invited' end;
 insert into public.organization_members(organization_id,user_id,role,status)
 values(v_org,new.id,'member',v_status)
 on conflict(organization_id,user_id) do update
 set role='member',status=case when excluded.status='active' then 'active' else public.organization_members.status end;
 return new;
end;$function$;

drop trigger if exists sync_taj_operator_membership_on_auth_user on auth.users;
create trigger sync_taj_operator_membership_on_auth_user after insert or update of email_confirmed_at on auth.users
for each row execute function private.sync_taj_operator_membership();

create or replace function public.provision_taj_operator_membership(p_email text)
returns jsonb language plpgsql security definer
set search_path='pg_catalog','public','auth','pg_temp'
as $function$
declare v_user auth.users%rowtype;v_org uuid;v_status text;v_target_email text;
begin
 select decrypted_secret into v_target_email from vault.decrypted_secrets where name='alfa_taj_operator_invite_email';
 if v_target_email is null or lower(coalesce(p_email,''))<>lower(v_target_email) then raise exception 'EMAIL_NOT_ALLOWED';end if;
 select * into v_user from auth.users where lower(email)=lower(p_email) limit 1;
 if not found then return jsonb_build_object('status','not_registered');end if;
 update auth.users set raw_app_meta_data=coalesce(raw_app_meta_data,'{}'::jsonb)||jsonb_build_object('dashboard_role','taj_operator') where id=v_user.id;
 select id into v_org from public.organizations order by created_at limit 1;
 if v_org is null then raise exception 'ORGANIZATION_NOT_FOUND';end if;
 v_status:=case when v_user.email_confirmed_at is not null then 'active' else 'invited' end;
 insert into public.organization_members(organization_id,user_id,role,status) values(v_org,v_user.id,'member',v_status)
 on conflict(organization_id,user_id) do update set role='member',status=case when excluded.status='active' then 'active' else public.organization_members.status end;
 return jsonb_build_object('status',v_status,'organization_id',v_org);
end;$function$;
revoke all on function public.provision_taj_operator_membership(text) from public,anon,authenticated;
grant execute on function public.provision_taj_operator_membership(text) to service_role;

create or replace function public.get_taj_operator_invite_config()
returns jsonb language plpgsql security definer set search_path='pg_catalog','public','vault','pg_temp'
as $function$
begin return jsonb_build_object('email',(select decrypted_secret from vault.decrypted_secrets where name='alfa_taj_operator_invite_email'));end;$function$;
revoke all on function public.get_taj_operator_invite_config() from public,anon,authenticated;
grant execute on function public.get_taj_operator_invite_config() to service_role;