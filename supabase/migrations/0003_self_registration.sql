-- Apply after 0002_api_grants.sql. New public signups need admin approval.
-- Admin roles must be assigned by an existing admin or the project owner.
alter table public.profiles add column if not exists approved boolean not null default true;

create or replace function public.has_role(required_role public.app_role) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists(select 1 from public.profiles where id = (select auth.uid()) and role = required_role and approved);
$$;
create or replace function public.is_staff() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists(select 1 from public.profiles where id = (select auth.uid()) and role in ('admin', 'operator') and approved);
$$;

create or replace function public.create_signup_profile()
returns trigger
language plpgsql security definer set search_path = '' as $$
declare requested_name text;
begin
  requested_name := btrim(coalesce(new.raw_user_meta_data ->> 'display_name', ''));
  if char_length(requested_name) < 2 then
    requested_name := 'Operator';
  end if;
  insert into public.profiles (id, display_name, role, approved)
  values (new.id, left(requested_name, 100), 'operator', false)
  on conflict (id) do nothing;
  return new;
end;
$$;
revoke all on function public.create_signup_profile() from public;

drop trigger if exists on_flowra_auth_user_created on auth.users;
create trigger on_flowra_auth_user_created
after insert on auth.users
for each row execute function public.create_signup_profile();

-- Give older Auth accounts without profiles the same limited role.
insert into public.profiles (id, display_name, role, approved)
select u.id,
       left(case when char_length(btrim(coalesce(u.raw_user_meta_data ->> 'display_name', ''))) >= 2
         then btrim(u.raw_user_meta_data ->> 'display_name') else 'Operator' end, 100),
       'operator', false
from auth.users u
where not exists (select 1 from public.profiles p where p.id = u.id);
