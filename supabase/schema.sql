-- RouteDex: sincronização de progresso por código (segurança básica).
-- Rode no Supabase: SQL Editor > New query > Run.
create table if not exists public.progress_saves (
  code text primary key check (char_length(code) between 10 and 40),
  data jsonb not null,
  updated_at timestamptz not null default now()
);

-- Ninguém acessa a tabela diretamente; só as funções abaixo (é preciso conhecer o código).
alter table public.progress_saves enable row level security;
revoke all on public.progress_saves from anon, authenticated;

create or replace function public.get_progress(p_code text)
returns table (data jsonb, updated_at timestamptz)
language sql security definer set search_path = public as $$
  select s.data, s.updated_at from public.progress_saves s where s.code = p_code;
$$;

create or replace function public.save_progress(p_code text, p_data jsonb)
returns timestamptz
language plpgsql security definer set search_path = public as $$
declare ts timestamptz := now();
begin
  if char_length(p_code) < 10 or pg_column_size(p_data) > 200000 then
    raise exception 'invalid';
  end if;
  insert into public.progress_saves(code, data, updated_at) values (p_code, p_data, ts)
  on conflict (code) do update set data = excluded.data, updated_at = ts;
  return ts;
end;
$$;

grant execute on function public.get_progress(text), public.save_progress(text, jsonb) to anon;
