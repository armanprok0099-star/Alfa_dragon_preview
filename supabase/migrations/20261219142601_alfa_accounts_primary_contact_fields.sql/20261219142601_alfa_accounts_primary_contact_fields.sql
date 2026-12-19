alter table public.alfa_accounts
  add column if not exists primary_contact_name text,
  add column if not exists primary_contact_role text,
  add column if not exists primary_contact_phone text,
  add column if not exists primary_contact_email text;

comment on column public.alfa_accounts.primary_contact_name is
  'Primary business contact name; optional, one contact per account.';
comment on column public.alfa_accounts.primary_contact_role is
  'Primary business contact role/title.';
comment on column public.alfa_accounts.primary_contact_phone is
  'Primary business contact phone.';
comment on column public.alfa_accounts.primary_contact_email is
  'Primary business contact email.';
