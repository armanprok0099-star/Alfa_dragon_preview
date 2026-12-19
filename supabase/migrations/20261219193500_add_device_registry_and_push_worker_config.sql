create table if not exists public.user_devices (
 id uuid primary key default gen_random_uuid(),organization_id uuid not null references public.organizations(id) on delete restrict,
 user_id uuid not null references auth.users(id) on delete cascade,identity text not null,
 device_type text not null default 'other' check(device_type in ('android_pwa','android_browser','desktop_pwa','desktop_web','other')),
 device_label text,browser_name text,notification_permission text not null default 'default' check(notification_permission in ('default','granted','denied','unsupported')),
 push_enabled boolean not null default false,file_picker_supported boolean not null default false,directory_picker_supported boolean not null default false,
 last_seen_at timestamptz not null default now(),created_at timestamptz not null default now(),updated_at timestamptz not null default now(),
 unique(organization_id,user_id,identity)
);
alter table public.user_devices enable row level security;
grant select,insert,update on public.user_devices to authenticated;
create policy user_devices_member_select on public.user_devices for select to authenticated using(user_id=(select auth.uid()) or private.can_write_org(organization_id));
create policy user_devices_owner_insert on public.user_devices for insert to authenticated with check(user_id=(select auth.uid()) and private.is_org_member(organization_id));
create policy user_devices_owner_update on public.user_devices for update to authenticated using(user_id=(select auth.uid()) and private.is_org_member(organization_id)) with check(user_id=(select auth.uid()) and private.is_org_member(organization_id));
drop policy if exists push_subscriptions_owner_insert on public.push_subscriptions;
create policy push_subscriptions_owner_insert on public.push_subscriptions for insert to authenticated with check(user_id=(select auth.uid()) and private.is_org_member(organization_id));
drop policy if exists push_subscriptions_owner_update on public.push_subscriptions;
create policy push_subscriptions_owner_update on public.push_subscriptions for update to authenticated using(user_id=(select auth.uid()) and private.is_org_member(organization_id)) with check(user_id=(select auth.uid()) and private.is_org_member(organization_id));
drop policy if exists push_subscriptions_owner_delete on public.push_subscriptions;
create policy push_subscriptions_owner_delete on public.push_subscriptions for delete to authenticated using(user_id=(select auth.uid()) and private.is_org_member(organization_id));
insert into storage.buckets(id,name,public,file_size_limit) values('alfa-dragon-user-files','alfa-dragon-user-files',false,52428800) on conflict(id) do nothing;
create policy alfa_user_files_member_select on storage.objects for select to authenticated using(bucket_id='alfa-dragon-user-files' and (storage.foldername(name))[1] in (select om.organization_id::text from public.organization_members om where om.user_id=(select auth.uid()) and om.status='active') and (storage.foldername(name))[2]=(select auth.uid())::text);
create policy alfa_user_files_member_insert on storage.objects for insert to authenticated with check(bucket_id='alfa-dragon-user-files' and (storage.foldername(name))[1] in (select om.organization_id::text from public.organization_members om where om.user_id=(select auth.uid()) and om.status='active') and (storage.foldername(name))[2]=(select auth.uid())::text);
create table if not exists public.push_worker_config(singleton boolean primary key default true check(singleton),worker_token text not null,created_at timestamptz not null default now());
alter table public.push_worker_config enable row level security;
revoke all on public.push_worker_config from public,anon,authenticated;
insert into public.push_worker_config(singleton,worker_token) values(true,encode(gen_random_bytes(32),'hex')) on conflict(singleton) do nothing;
create or replace function public.get_push_vapid_config() returns jsonb language plpgsql security definer set search_path='pg_catalog','public','vault','pg_temp'
as $function$ declare v jsonb; begin
 select jsonb_build_object('worker_token',(select worker_token from public.push_worker_config where singleton=true),'public_key',(select decrypted_secret from vault.decrypted_secrets where name='alfa_push_vapid_public'),'private_key',(select decrypted_secret from vault.decrypted_secrets where name='alfa_push_vapid_private'),'subject',(select decrypted_secret from vault.decrypted_secrets where name='alfa_push_vapid_subject')) into v;return v;end;$function$;
revoke all on function public.get_push_vapid_config() from public,anon,authenticated;
grant execute on function public.get_push_vapid_config() to service_role;