-- My Life: cuentas y guardado en la nube.
-- Pegar entero en Supabase → SQL Editor → Run. Se puede correr más de una vez.

-- 1. Progreso de cada persona: un documento por cuenta, solo lo ve su dueño.
create table if not exists public.user_state (
  user_id uuid primary key references auth.users (id) on delete cascade,
  data jsonb not null,
  updated_at timestamptz not null default now()
);

create or replace function public.touch_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists user_state_touch on public.user_state;
create trigger user_state_touch
  before insert or update on public.user_state
  for each row execute function public.touch_updated_at();

alter table public.user_state enable row level security;
-- Sin acceso anónimo: solo usuarios con sesión, y las políticas limitan a lo propio.
revoke all on public.user_state from anon;
grant select, insert, update, delete on public.user_state to authenticated;
revoke all on function public.touch_updated_at() from public, anon, authenticated;

drop policy if exists "user_state: leer lo propio" on public.user_state;
create policy "user_state: leer lo propio" on public.user_state
  for select to authenticated using ((select auth.uid()) = user_id);

drop policy if exists "user_state: crear lo propio" on public.user_state;
create policy "user_state: crear lo propio" on public.user_state
  for insert to authenticated with check ((select auth.uid()) = user_id);

drop policy if exists "user_state: cambiar lo propio" on public.user_state;
create policy "user_state: cambiar lo propio" on public.user_state
  for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

drop policy if exists "user_state: borrar lo propio" on public.user_state;
create policy "user_state: borrar lo propio" on public.user_state
  for delete to authenticated using ((select auth.uid()) = user_id);

-- 2. "Ayudanos a ayudarte": la bandeja de propuestas. Cada persona puede mandar y ver las suyas;
--    el equipo las lee desde Table Editor → proposals.
create table if not exists public.proposals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users (id) on delete set null default auth.uid(),
  email text default (auth.jwt() ->> 'email'),
  kind text not null check (kind in ('idea', 'mejora', 'premio', 'area', 'problema')),
  text text not null check (char_length(text) between 1 and 2000),
  interests text[] not null default '{}',
  created_at timestamptz not null default now()
);

alter table public.proposals enable row level security;
revoke all on public.proposals from anon;
grant select, insert on public.proposals to authenticated;

drop policy if exists "proposals: mandar" on public.proposals;
create policy "proposals: mandar" on public.proposals
  for insert to authenticated with check ((select auth.uid()) = user_id and email is not distinct from (select auth.jwt() ->> 'email'));

drop policy if exists "proposals: ver las propias" on public.proposals;
create policy "proposals: ver las propias" on public.proposals
  for select to authenticated using ((select auth.uid()) = user_id);

-- 3. Borrar la cuenta desde la app (lo exigen las tiendas de apps). Borra el acceso y, en cascada, el progreso.
create or replace function public.delete_my_account()
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null then
    raise exception 'not authenticated';
  end if;
  delete from auth.users where id = auth.uid();
end;
$$;

revoke all on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;
