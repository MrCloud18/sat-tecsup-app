create extension if not exists pgcrypto;

do $$
begin
  if not exists (select 1 from pg_type where typname = 'identifier_type') then
    create type public.identifier_type as enum ('RUC', 'DNI');
  end if;
  if not exists (select 1 from pg_type where typname = 'app_role') then
    create type public.app_role as enum ('employer', 'medical_center', 'admin');
  end if;
  if not exists (select 1 from pg_type where typname = 'report_type') then
    create type public.report_type as enum (
      'accident_mortal',
      'incident_peligroso',
      'accident_no_mortal',
      'enfermedad_ocupacional'
    );
  end if;
  if not exists (select 1 from pg_type where typname = 'report_status') then
    create type public.report_status as enum ('draft', 'submitted');
  end if;
end $$;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  identifier_type public.identifier_type not null,
  identifier text not null,
  full_name text,
  created_at timestamptz not null default now(),
  unique (identifier_type, identifier)
);

create table if not exists public.user_roles (
  user_id uuid not null references auth.users(id) on delete cascade,
  role public.app_role not null,
  created_at timestamptz not null default now(),
  primary key (user_id, role)
);

create table if not exists public.lookup_items (
  category text not null,
  code text not null,
  label text not null,
  sort_order int not null default 0,
  is_active boolean not null default true,
  primary key (category, code)
);

create table if not exists public.ciiu_rev4 (
  code text primary key,
  description text not null,
  division text,
  grupo text,
  clase text
);

create table if not exists public.employer_profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  ruc text not null,
  razon_social text not null,
  domicilio_principal text,
  departamento text,
  provincia text,
  distrito text,
  telefono text,
  total_trabajadores int,
  tamano_empresa_code text,
  tipo_empresa_code text,
  ciiu_code text references public.ciiu_rev4(code),
  actividad_economica text,
  alto_riesgo boolean not null default false,
  updated_at timestamptz not null default now()
);

create table if not exists public.medical_center_profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  nombre text not null,
  ruc text,
  telefono text,
  direccion text,
  departamento text,
  provincia text,
  distrito text,
  updated_at timestamptz not null default now()
);

create table if not exists public.reports (
  id uuid primary key default gen_random_uuid(),
  report_type public.report_type not null,
  status public.report_status not null default 'draft',
  role_used public.app_role not null,
  created_by uuid not null references auth.users(id) on delete cascade,
  last_step int not null default 1,
  data jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  submitted_at timestamptz,
  constraint reports_last_step_positive check (last_step >= 1)
);

create index if not exists reports_created_by_idx on public.reports (created_by, created_at desc);
create index if not exists reports_type_idx on public.reports (report_type, created_at desc);
create index if not exists reports_status_idx on public.reports (status, created_at desc);
create index if not exists reports_data_gin on public.reports using gin (data);

create table if not exists public.report_attachments (
  id uuid primary key default gen_random_uuid(),
  report_id uuid not null references public.reports(id) on delete cascade,
  storage_path text not null,
  file_name text not null,
  mime_type text,
  file_size_bytes bigint,
  uploaded_by uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

create index if not exists report_attachments_report_id_idx on public.report_attachments (report_id);

create table if not exists public.push_tokens (
  user_id uuid primary key references auth.users(id) on delete cascade,
  token text not null,
  platform text,
  updated_at timestamptz not null default now()
);

create table if not exists public.role_access_pins (
  role public.app_role primary key,
  access_pin text not null,
  updated_at timestamptz not null default now()
);

create or replace function public.has_role(p_user_id uuid, p_role public.app_role)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.user_roles ur
    where ur.user_id = p_user_id
      and ur.role = p_role
  );
$$;

create or replace function public.role_allows_report_type(p_role public.app_role, p_report_type public.report_type)
returns boolean
language sql
stable
as $$
  select case
    when p_role = 'employer' then p_report_type in ('accident_mortal', 'incident_peligroso')
    when p_role = 'medical_center' then p_report_type in ('accident_no_mortal', 'enfermedad_ocupacional')
    when p_role = 'admin' then true
    else false
  end;
$$;

alter table public.profiles enable row level security;
alter table public.user_roles enable row level security;
alter table public.lookup_items enable row level security;
alter table public.ciiu_rev4 enable row level security;
alter table public.employer_profiles enable row level security;
alter table public.medical_center_profiles enable row level security;
alter table public.reports enable row level security;
alter table public.report_attachments enable row level security;
alter table public.push_tokens enable row level security;
alter table public.role_access_pins enable row level security;

drop policy if exists "profiles_select_own" on public.profiles;
create policy "profiles_select_own"
on public.profiles
for select
to authenticated
using (id = auth.uid());

drop policy if exists "profiles_insert_own" on public.profiles;
create policy "profiles_insert_own"
on public.profiles
for insert
to authenticated
with check (id = auth.uid());

drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own"
on public.profiles
for update
to authenticated
using (id = auth.uid())
with check (id = auth.uid());

drop policy if exists "user_roles_select_own" on public.user_roles;
create policy "user_roles_select_own"
on public.user_roles
for select
to authenticated
using (user_id = auth.uid());

drop policy if exists "user_roles_insert_own" on public.user_roles;
create policy "user_roles_insert_own"
on public.user_roles
for insert
to authenticated
with check (user_id = auth.uid());

drop policy if exists "lookup_read_all" on public.lookup_items;
create policy "lookup_read_all"
on public.lookup_items
for select
to authenticated
using (true);

drop policy if exists "ciiu_read_all" on public.ciiu_rev4;
create policy "ciiu_read_all"
on public.ciiu_rev4
for select
to authenticated
using (true);

drop policy if exists "employer_profiles_self" on public.employer_profiles;
create policy "employer_profiles_self"
on public.employer_profiles
for all
to authenticated
using (user_id = auth.uid())
with check (user_id = auth.uid());

drop policy if exists "medical_center_profiles_self" on public.medical_center_profiles;
create policy "medical_center_profiles_self"
on public.medical_center_profiles
for all
to authenticated
using (user_id = auth.uid())
with check (user_id = auth.uid());

drop policy if exists "reports_select_own" on public.reports;
create policy "reports_select_own"
on public.reports
for select
to authenticated
using (created_by = auth.uid() or public.has_role(auth.uid(), 'admin'));

drop policy if exists "reports_insert_own" on public.reports;
create policy "reports_insert_own"
on public.reports
for insert
to authenticated
with check (
  created_by = auth.uid()
  and public.has_role(auth.uid(), role_used)
  and public.role_allows_report_type(role_used, report_type)
);

drop policy if exists "reports_update_own_draft" on public.reports;
create policy "reports_update_own_draft"
on public.reports
for update
to authenticated
using (created_by = auth.uid() and status = 'draft')
with check (
  created_by = auth.uid()
  and status = 'draft'
  and public.has_role(auth.uid(), role_used)
  and public.role_allows_report_type(role_used, report_type)
);

drop policy if exists "reports_submit_own" on public.reports;
create policy "reports_submit_own"
on public.reports
for update
to authenticated
using (created_by = auth.uid() and status = 'draft')
with check (
  created_by = auth.uid()
  and status = 'submitted'
  and submitted_at is not null
  and public.has_role(auth.uid(), role_used)
  and public.role_allows_report_type(role_used, report_type)
);

drop policy if exists "reports_delete_own_draft" on public.reports;
create policy "reports_delete_own_draft"
on public.reports
for delete
to authenticated
using (created_by = auth.uid() and status = 'draft');

drop policy if exists "attachments_select_own" on public.report_attachments;
create policy "attachments_select_own"
on public.report_attachments
for select
to authenticated
using (
  exists (
    select 1
    from public.reports r
    where r.id = report_id
      and r.created_by = auth.uid()
  )
);

drop policy if exists "attachments_insert_own" on public.report_attachments;
create policy "attachments_insert_own"
on public.report_attachments
for insert
to authenticated
with check (
  uploaded_by = auth.uid()
  and exists (
    select 1
    from public.reports r
    where r.id = report_id
      and r.created_by = auth.uid()
      and r.status = 'draft'
  )
);

drop policy if exists "attachments_delete_own" on public.report_attachments;
create policy "attachments_delete_own"
on public.report_attachments
for delete
to authenticated
using (
  uploaded_by = auth.uid()
  and exists (
    select 1
    from public.reports r
    where r.id = report_id
      and r.created_by = auth.uid()
      and r.status = 'draft'
  )
);

drop policy if exists "push_tokens_select_own" on public.push_tokens;
create policy "push_tokens_select_own"
on public.push_tokens
for select
to authenticated
using (user_id = auth.uid());

drop policy if exists "push_tokens_insert_own" on public.push_tokens;
create policy "push_tokens_insert_own"
on public.push_tokens
for insert
to authenticated
with check (user_id = auth.uid());

drop policy if exists "push_tokens_update_own" on public.push_tokens;
create policy "push_tokens_update_own"
on public.push_tokens
for update
to authenticated
using (user_id = auth.uid())
with check (user_id = auth.uid());

drop policy if exists "role_access_pins_select_medical_center" on public.role_access_pins;
create policy "role_access_pins_select_medical_center"
on public.role_access_pins
for select
to authenticated
using (role = 'medical_center' and public.has_role(auth.uid(), 'medical_center'));

drop policy if exists "role_access_pins_update_medical_center" on public.role_access_pins;
create policy "role_access_pins_update_medical_center"
on public.role_access_pins
for update
to authenticated
using (role = 'medical_center' and public.has_role(auth.uid(), 'medical_center'))
with check (role = 'medical_center' and public.has_role(auth.uid(), 'medical_center'));

insert into public.role_access_pins (role, access_pin)
values ('medical_center', '123456')
on conflict (role) do nothing;
