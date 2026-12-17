-- =====================================================================
-- SMOKE ALONE: database su Supabase (Tappa 2)
--
-- Come si usa: su supabase.com apri il progetto, poi "SQL Editor",
-- "New query", incolla TUTTO questo file e premi "Run".
-- Si può rieseguire senza problemi: non cancella i dati già salvati.
--
-- Regola generale: i telefoni non possono scrivere direttamente nelle
-- tabelle. Possono solo chiamare le "funzioni" qui sotto (RPC), che
-- controllano tutto: nickname, PIN, limiti di velocità.
-- =====================================================================

create extension if not exists pgcrypto with schema extensions;

-- ---------------------------------------------------------------------
-- 1. PAROLE VIETATE nei nickname
--    Basta che il nickname CONTENGA una di queste radici.
--    Prima del confronto: 0→o 1→i 3→e 4→a 5→s 7→t e lettere doppie
--    ridotte a una ("cazzzo" → "cazo"), così i trucchetti non passano.
-- ---------------------------------------------------------------------
create table if not exists public.parole_vietate (radice text primary key);
alter table public.parole_vietate enable row level security;   -- nessuno la legge da fuori
revoke all on public.parole_vietate from anon, authenticated;

insert into public.parole_vietate (radice) values
  ('cazzo'),('merda'),('troia'),('puttan'),('stronz'),('vaffanc'),('fanculo'),
  ('coglion'),('minchi'),('zoccol'),('bastard'),('porcodio'),('dioporco'),
  ('diocan'),('madonnaputt'),('culo'),('tette'),('suca'),('pompin'),('mignott'),
  ('frocio'),('froci'),('ricchion'),('negro'),('negri'),('nazi'),('hitler'),
  ('fuck'),('shit'),('bitch'),('cunt'),('nigga'),('nigger'),('faggot'),
  ('whore'),('slut'),('pussy'),('porn'),('sex'),('dick'),('penis'),('vagin'),
  ('admin'),('ospite'),('smokealone'),('moderator')
on conflict do nothing;

create or replace function public.normalizza(t text) returns text
language sql immutable set search_path = '' as $$
  select regexp_replace(translate(lower(t), '013457', 'oieast'), '(.)\1+', '\1', 'g')
$$;

create or replace function public.nick_ok(n text) returns boolean
language sql stable security definer set search_path = '' as $$
  select n ~ '^[a-z0-9]{2,10}$'
     and not exists (
       select 1 from public.parole_vietate v
       where position(public.normalizza(v.radice) in public.normalizza(n)) > 0
          or position(public.normalizza(v.radice) in public.normalizza(regexp_replace(n, '[0-9]', '', 'g'))) > 0
     )
$$;

-- ---------------------------------------------------------------------
-- 2. PROFILI: nickname, PIN (solo come hash, mai in chiaro), aspetto
--    Invisibile ai telefoni: si passa solo dalle funzioni.
-- ---------------------------------------------------------------------
create table if not exists public.profili (
  id                uuid primary key default gen_random_uuid(),
  nick              text not null unique check (nick ~ '^[a-z0-9]{2,10}$'),
  pin_hash          text not null,
  proprietario      uuid not null,          -- la "sessione anonima" del telefono che lo usa
  aspetto           jsonb not null default '{}',
  tentativi_falliti int  not null default 0,
  bloccato_fino     timestamptz,
  ultimo_mozzicone  timestamptz,
  ultima_firma      timestamptz,
  creato            timestamptz not null default now(),
  visto             timestamptz not null default now()
);
create index if not exists profili_proprietario on public.profili (proprietario, visto desc);
alter table public.profili enable row level security;
revoke all on public.profili from anon, authenticated;

-- ---------------------------------------------------------------------
-- 3. MOZZICONI a terra (restano gli ultimi 50) e FIRME (le ultime 30)
--    Tutti possono leggerli; nessuno li scrive direttamente.
-- ---------------------------------------------------------------------
create table if not exists public.mozziconi (
  id     bigint generated always as identity primary key,
  x      smallint not null check (x between 0 and 360),
  y      smallint not null check (y between 0 and 504),
  creato timestamptz not null default now()
);
create table if not exists public.firme (
  id     bigint generated always as identity primary key,
  nick   text not null,
  creato timestamptz not null default now()
);
alter table public.mozziconi enable row level security;
alter table public.firme     enable row level security;
revoke all on public.mozziconi, public.firme from anon, authenticated;
grant select on public.mozziconi, public.firme to authenticated;
drop policy if exists "tutti leggono i mozziconi" on public.mozziconi;
create policy "tutti leggono i mozziconi" on public.mozziconi for select to authenticated using (true);
drop policy if exists "tutti leggono le firme" on public.firme;
create policy "tutti leggono le firme" on public.firme for select to authenticated using (true);

create or replace function public.tieni_ultimi() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if tg_table_name = 'mozziconi' then
    delete from public.mozziconi where id <= (select id from public.mozziconi order by id desc offset 50 limit 1);
  else
    delete from public.firme where id <= (select id from public.firme order by id desc offset 30 limit 1);
  end if;
  return null;
end $$;
drop trigger if exists tieni_ultimi on public.mozziconi;
create trigger tieni_ultimi after insert on public.mozziconi for each statement execute function public.tieni_ultimi();
drop trigger if exists tieni_ultimi on public.firme;
create trigger tieni_ultimi after insert on public.firme for each statement execute function public.tieni_ultimi();

-- i telefoni ricevono in tempo reale aggiunte e cancellazioni (Postgres Changes)
do $$ begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and tablename = 'mozziconi') then
      alter publication supabase_realtime add table public.mozziconi;
    end if;
    if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and tablename = 'firme') then
      alter publication supabase_realtime add table public.firme;
    end if;
  end if;
end $$;

-- ---------------------------------------------------------------------
-- 4. FUNZIONI che i telefoni possono chiamare
-- ---------------------------------------------------------------------

-- aspetto: accetta solo valori sensati, il resto torna al default
create or replace function public.valida_aspetto(a jsonb) returns jsonb
language sql immutable set search_path = '' as $$
  select jsonb_build_object(
    'hat',   case when a->>'hat' in ('berretto','cappellino','cappuccio','nessuno') then a->>'hat' else 'berretto' end,
    'cap',   case when a->>'cap'   ~ '^#[0-9a-f]{6}$' then a->>'cap'   else '#8a5ad6' end,
    'shirt', case when a->>'shirt' ~ '^#[0-9a-f]{6}$' then a->>'shirt' else '#d9dde6' end,
    'skin',  case when a->>'skin'  ~ '^#[0-9a-f]{6}$' then a->>'skin'  else '#f0c8a0' end)
$$;

-- il profilo in uso su questo telefono (l'ultimo con cui è entrato)
create or replace function public.mio_profilo() returns public.profili
language sql stable security definer set search_path = '' as $$
  select * from public.profili where proprietario = auth.uid() order by visto desc limit 1
$$;

create or replace function public.ho_profilo() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.profili where proprietario = auth.uid())
$$;

-- ENTRA: crea il personaggio, oppure lo riprende con il PIN.
-- Risponde sempre con un oggetto: {stato: nuovo|stesso|ripreso, ...} oppure {errore: ...}
create or replace function public.entra(p_nick text, p_pin text, p_aspetto jsonb) returns json
language plpgsql security definer set search_path = '' as $$
declare
  u uuid := auth.uid();
  n text := lower(trim(coalesce(p_nick, '')));
  a jsonb := public.valida_aspetto(coalesce(p_aspetto, '{}'));
  p public.profili;
  falliti int;
begin
  if u is null then return json_build_object('errore', 'non_autenticato'); end if;
  if n !~ '^[a-z0-9]{2,10}$' then return json_build_object('errore', 'nick_non_valido'); end if;

  select * into p from public.profili where nick = n for update;

  if not found then                                   -- nickname libero: nuovo personaggio
    if not public.nick_ok(n) then return json_build_object('errore', 'nick_vietato'); end if;
    if p_pin is null or p_pin !~ '^[0-9]{4}$' then return json_build_object('errore', 'pin_non_valido'); end if;
    begin
      insert into public.profili (nick, pin_hash, proprietario, aspetto)
      values (n, extensions.crypt(p_pin, extensions.gen_salt('bf')), u, a)
      returning * into p;
    exception when unique_violation then
      return json_build_object('errore', 'nick_preso');
    end;
    return json_build_object('stato', 'nuovo', 'id', p.id, 'nick', p.nick, 'aspetto', p.aspetto);
  end if;

  if p.proprietario = u and p_pin is null then        -- stesso telefono: niente PIN
    update public.profili set aspetto = a, visto = now() where id = p.id;
    return json_build_object('stato', 'stesso', 'id', p.id, 'nick', p.nick, 'aspetto', a);
  end if;

  if p.bloccato_fino is not null and p.bloccato_fino > now() then
    return json_build_object('errore', 'bloccato', 'minuti', ceil(extract(epoch from p.bloccato_fino - now()) / 60));
  end if;
  if p_pin is null then return json_build_object('errore', 'serve_pin'); end if;

  if p_pin !~ '^[0-9]{4}$' or extensions.crypt(p_pin, p.pin_hash) <> p.pin_hash then
    falliti := p.tentativi_falliti + 1;
    if falliti >= 5 then                              -- 5 errori: bloccato 15 minuti
      update public.profili set tentativi_falliti = 0, bloccato_fino = now() + interval '15 minutes' where id = p.id;
      return json_build_object('errore', 'bloccato', 'minuti', 15);
    end if;
    update public.profili set tentativi_falliti = falliti where id = p.id;
    return json_build_object('errore', 'pin_sbagliato', 'rimasti', 5 - falliti);
  end if;

  if p.proprietario = u then                          -- PIN giusto, stesso telefono: aggiorna l'aspetto
    update public.profili set aspetto = a, tentativi_falliti = 0, visto = now() where id = p.id;
    return json_build_object('stato', 'stesso', 'id', p.id, 'nick', p.nick, 'aspetto', a);
  end if;
  -- PIN giusto da un altro telefono: il personaggio passa qui, con il suo aspetto salvato
  update public.profili set proprietario = u, tentativi_falliti = 0, bloccato_fino = null, visto = now() where id = p.id;
  return json_build_object('stato', 'ripreso', 'id', p.id, 'nick', p.nick, 'aspetto', p.aspetto);
end $$;

-- nickname e aspetto di chi è in piazza (mai il PIN)
create or replace function public.chi_sono(p_ids uuid[]) returns table (id uuid, nick text, aspetto jsonb)
language sql stable security definer set search_path = '' as $$
  select id, nick, aspetto from public.profili where id = any (p_ids[1:60])
$$;

-- lascia il mozzicone a terra (al massimo uno ogni 20 secondi)
create or replace function public.lascia_mozzicone(p_x int, p_y int) returns bigint
language plpgsql security definer set search_path = '' as $$
declare p public.profili := public.mio_profilo(); nuovo bigint;
begin
  if p.id is null then return null; end if;
  if p.ultimo_mozzicone is not null and p.ultimo_mozzicone > now() - interval '20 seconds' then return null; end if;
  update public.profili set ultimo_mozzicone = now() where id = p.id;
  insert into public.mozziconi (x, y) values (greatest(0, least(360, p_x)), greatest(0, least(504, p_y))) returning id into nuovo;
  return nuovo;
end $$;

-- raccoglie un mozzicone: true se l'hai preso tu (se due lo prendono insieme, vince il primo)
create or replace function public.raccogli_mozzicone(p_id bigint) returns boolean
language plpgsql security definer set search_path = '' as $$
declare p public.profili := public.mio_profilo();
begin
  if p.id is null then return false; end if;
  delete from public.mozziconi where id = p_id;
  return found;
end $$;

-- firma la panchina murales (al massimo una volta ogni 10 minuti)
create or replace function public.firma_panchina() returns boolean
language plpgsql security definer set search_path = '' as $$
declare p public.profili := public.mio_profilo();
begin
  if p.id is null then return false; end if;
  if p.ultima_firma is not null and p.ultima_firma > now() - interval '10 minutes' then return false; end if;
  update public.profili set ultima_firma = now() where id = p.id;
  insert into public.firme (nick) values (p.nick);
  return true;
end $$;

-- chi può chiamare cosa: solo i telefoni "autenticati" (anche anonimi), mai gli sconosciuti
revoke execute on all functions in schema public from public, anon;
grant execute on function
  public.entra(text, text, jsonb), public.chi_sono(uuid[]), public.lascia_mozzicone(int, int),
  public.raccogli_mozzicone(bigint), public.firma_panchina(), public.ho_profilo()
  to authenticated;

-- ---------------------------------------------------------------------
-- 5. TEMPO REALE: chi può entrare nei canali "piazza:N" e "panchina:..."
--    Solo chi ha un personaggio. Vale per presenza e messaggi.
-- ---------------------------------------------------------------------
drop policy if exists "smokealone ascolta" on realtime.messages;
create policy "smokealone ascolta" on realtime.messages for select to authenticated
using (
  realtime.messages.extension in ('broadcast', 'presence')
  and ((select realtime.topic()) like 'piazza:%' or (select realtime.topic()) like 'panchina:%')
  and (select public.ho_profilo())
);
drop policy if exists "smokealone parla" on realtime.messages;
create policy "smokealone parla" on realtime.messages for insert to authenticated
with check (
  realtime.messages.extension in ('broadcast', 'presence')
  and ((select realtime.topic()) like 'piazza:%' or (select realtime.topic()) like 'panchina:%')
  and (select public.ho_profilo())
);
