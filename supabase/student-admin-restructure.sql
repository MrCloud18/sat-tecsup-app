create extension if not exists pgcrypto;

alter type public.app_role add value if not exists 'student';

insert into public.role_access_pins (role, access_pin)
values ('admin', '999888')
on conflict (role) do nothing;

insert into public.user_roles (user_id, role)
select distinct user_id, 'student'::public.app_role
from public.user_roles
where role in ('employer', 'medical_center')
on conflict (user_id, role) do nothing;

delete from public.user_roles
where role in ('employer', 'medical_center');

update public.reports
set role_used = 'student'
where role_used in ('employer', 'medical_center');

create or replace function public.role_allows_report_type(p_role public.app_role, p_report_type public.report_type)
returns boolean
language sql
stable
as $$
  select case
    when p_role = 'student' then p_report_type in ('accident_mortal', 'incident_peligroso', 'accident_no_mortal', 'enfermedad_ocupacional')
    when p_role = 'admin' then true
    else false
  end;
$$;

create or replace function public.admin_list_reports(
  p_status public.report_status default null,
  p_report_type public.report_type default null,
  p_role_used public.app_role default null,
  p_limit integer default 1000
)
returns setof public.reports
language sql
security definer
set search_path = public
as $$
  select r.*
  from public.reports r
  where public.has_role(auth.uid(), 'admin')
    and (p_status is null or r.status = p_status)
    and (p_report_type is null or r.report_type = p_report_type)
    and (p_role_used is null or r.role_used = p_role_used)
  order by r.updated_at desc
  limit greatest(coalesce(p_limit, 1000), 1);
$$;

grant execute on function public.admin_list_reports(public.report_status, public.report_type, public.app_role, integer) to authenticated;

create or replace function public.admin_get_report(p_report_id uuid)
returns public.reports
language sql
security definer
set search_path = public
as $$
  select r.*
  from public.reports r
  where public.has_role(auth.uid(), 'admin')
    and r.id = p_report_id
  limit 1;
$$;

grant execute on function public.admin_get_report(uuid) to authenticated;

drop policy if exists "user_roles_insert_own" on public.user_roles;
create policy "user_roles_insert_own"
on public.user_roles
for insert
to authenticated
with check (false);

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
using (
  (created_by = auth.uid() and status = 'draft')
  or public.has_role(auth.uid(), 'admin')
)
with check (
  (created_by = auth.uid())
  or public.has_role(auth.uid(), 'admin')
);

create or replace function public.handle_auth_user_created()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_role public.app_role := coalesce((new.raw_user_meta_data ->> 'role')::public.app_role, 'student');
  v_identifier text := nullif(trim(coalesce(new.raw_user_meta_data ->> 'identifier', '')), '');
  v_full_name text := nullif(trim(coalesce(new.raw_user_meta_data ->> 'full_name', '')), '');
  v_admin_code text := nullif(trim(coalesce(new.raw_user_meta_data ->> 'admin_code', '')), '');
  v_expected_admin_code text;
begin
  if v_role not in ('student', 'admin') then
    v_role := 'student';
  end if;

  if v_role = 'admin' then
    select access_pin
    into v_expected_admin_code
    from public.role_access_pins
    where role = 'admin';

    if coalesce(v_expected_admin_code, '') = '' then
      raise exception 'No existe codigo admin configurado';
    end if;

    if coalesce(v_admin_code, '') <> v_expected_admin_code then
      raise exception 'Codigo de administrador invalido';
    end if;
  end if;

  if v_identifier is null then
    v_identifier := lower(coalesce(new.email, new.phone, new.id::text));
  end if;

  insert into public.profiles (id, identifier_type, identifier, full_name)
  values (new.id, 'DNI'::public.identifier_type, v_identifier, v_full_name)
  on conflict (id) do update
    set identifier = excluded.identifier,
        full_name = excluded.full_name;

  insert into public.user_roles (user_id, role)
  values (new.id, v_role)
  on conflict (user_id, role) do nothing;

  return new;
end;
$$;

do $$
declare
  trg record;
begin
  for trg in
    select t.tgname
    from pg_trigger t
    join pg_class c on c.oid = t.tgrelid
    join pg_namespace n on n.oid = c.relnamespace
    where n.nspname = 'auth'
      and c.relname = 'users'
      and not t.tgisinternal
  loop
    execute format('drop trigger if exists %I on auth.users', trg.tgname);
  end loop;
end $$;

create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_auth_user_created();
