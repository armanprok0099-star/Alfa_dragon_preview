
create table if not exists public.user_files(
 id uuid primary key default gen_random_uuid(),
 organization_id uuid not null references public.organizations(id) on delete restrict,
 user_id uuid not null references auth.users(id) on delete cascade,
 device_identity text not null,
 file_name text not null,
 object_path text not null,
 mime_type text,
 size_bytes bigint not null default 0,
 uploaded_at timestamptz not null default now(),
 created_at timestamptz not null default now()
);
alter table public.user_files enable row level security;
grant select,insert on public.user_files to authenticated;
create policy user_files_member_select on public.user_files for select to authenticated
using(user_id=(select auth.uid()) or private.can_write_org(organization_id));
create policy user_files_owner_insert on public.user_files for insert to authenticated
with check(user_id=(select auth.uid()) and private.is_org_member(organization_id));
