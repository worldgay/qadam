-- Qadam cloud: specialist templates + consented aggregated summaries.
-- No personal data: template = list of steps; summary = nickname + percentages.
-- Tables are closed (RLS on, no policies). Access only through the functions below.

create extension if not exists pgcrypto with schema extensions;

create table if not exists public.templates (
  code text primary key,
  owner_key uuid not null default gen_random_uuid(),
  title text not null check (char_length(title) between 1 and 80),
  routine jsonb not null check (octet_length(routine::text) < 50000),
  created_at timestamptz not null default now()
);

create table if not exists public.summaries (
  code text not null references public.templates(code) on delete cascade,
  device_id uuid not null,
  nick text not null check (char_length(nick) between 1 and 40),
  payload jsonb not null check (octet_length(payload::text) < 20000),
  updated_at timestamptz not null default now(),
  primary key (code, device_id)
);

alter table public.templates enable row level security;
alter table public.summaries enable row level security;
revoke all on public.templates, public.summaries from anon, authenticated;

create or replace function public.create_template(p_title text, p_routine jsonb)
returns table (code text, owner_key uuid)
language plpgsql security definer set search_path = public as $$
declare v_code text;
begin
  loop
    v_code := substr(translate(upper(encode(extensions.gen_random_bytes(8), 'base64')), '+/=0O1IL', ''), 1, 6);
    exit when char_length(v_code) = 6 and not exists (select 1 from templates t where t.code = v_code);
  end loop;
  return query insert into templates (code, title, routine) values (v_code, p_title, p_routine)
    returning templates.code, templates.owner_key;
end $$;

create or replace function public.get_template(p_code text)
returns table (title text, routine jsonb)
language sql security definer set search_path = public as $$
  select t.title, t.routine from templates t where t.code = upper(p_code);
$$;

create or replace function public.upsert_summary(p_code text, p_device uuid, p_nick text, p_payload jsonb)
returns void
language sql security definer set search_path = public as $$
  insert into summaries (code, device_id, nick, payload) values (upper(p_code), p_device, p_nick, p_payload)
  on conflict (code, device_id) do update set nick = excluded.nick, payload = excluded.payload, updated_at = now();
$$;

create or replace function public.get_summaries(p_code text, p_owner_key uuid)
returns table (nick text, payload jsonb, updated_at timestamptz)
language sql security definer set search_path = public as $$
  select s.nick, s.payload, s.updated_at from summaries s
  join templates t on t.code = s.code
  where t.code = upper(p_code) and t.owner_key = p_owner_key
  order by s.updated_at desc;
$$;

revoke all on function public.create_template(text, jsonb), public.get_template(text),
  public.upsert_summary(text, uuid, text, jsonb), public.get_summaries(text, uuid) from public;
grant execute on function public.create_template(text, jsonb), public.get_template(text),
  public.upsert_summary(text, uuid, text, jsonb), public.get_summaries(text, uuid) to anon;
