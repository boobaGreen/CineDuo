-- CineDuo (Public Multi-Room Architecture)
-- Da eseguire su un NUOVO progetto Supabase dedicato alla versione pubblica.

-- 1. Stanze (coppie / gruppi privati)
create table if not exists public.rooms (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  invite_code text unique not null,      -- es. "7K4P9M"
  created_by uuid not null references auth.users(id),
  mode text not null default 'couple' check (mode in ('couple', 'group')),
  created_at timestamptz not null default now()
);

-- 2. Membri della stanza
create table if not exists public.room_members (
  room_id uuid not null references public.rooms(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  display_name text not null,
  color text not null default 'sky',
  avatar_emoji text not null default '🍿',
  role text not null default 'member' check (role in ('owner', 'member')),
  joined_at timestamptz not null default now(),
  primary key (room_id, user_id)
);

-- 3. Archivio PERSONALE globale (segue l'utente anche in più coppie o cambi stanza!)
create table if not exists public.user_movies (
  user_id uuid not null references auth.users(id) on delete cascade,
  tmdb_id integer not null,
  media_type text not null check (media_type in ('movie', 'tv')),
  watched boolean not null default false,
  rating integer check (rating between 1 and 5),
  personal_note text not null default '',
  personal_comment text not null default '',
  updated_at timestamptz not null default now(),
  primary key (user_id, media_type, tmdb_id)
);

-- 4. Titoli condivisi nella stanza
create table if not exists public.room_items (
  id text primary key,                   -- "<room_id>_<media_type>_<tmdb_id>"
  room_id uuid not null references public.rooms(id) on delete cascade,
  tmdb_id integer not null,
  media_type text not null check (media_type in ('movie', 'tv')),
  title text not null,
  year text default '',
  poster_path text,
  watchlist boolean not null default false,
  shared_note text not null default '',
  shared_comment text not null default '',
  added_by uuid references auth.users(id),
  updated_at bigint not null default (extract(epoch from now()) * 1000)::bigint
);

-- 5. Swipe per modalità Match di coppia
create table if not exists public.room_swipes (
  id text primary key,                   -- "<room_id>_<user_id>_<mode>_<media_type>_<tmdb_id>"
  room_id uuid not null references public.rooms(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  mode text not null check (mode in ('tonight', 'discover')),
  tmdb_id integer not null,
  media_type text not null check (media_type in ('movie', 'tv')),
  vote text not null check (vote in ('yes', 'no')),
  title text not null,
  year text default '',
  poster_path text,
  updated_at bigint not null default (extract(epoch from now()) * 1000)::bigint
);

-- Helper: verifica appartenenza dell'utente autenticato alla stanza
create or replace function public.is_room_member(target_room uuid)
returns boolean
language sql
security definer
stable
as $$
  select exists (
    select 1
    from public.room_members m
    where m.room_id = target_room
      and m.user_id = auth.uid()
  );
$$;

-- RLS su tutte le tabelle
alter table public.rooms enable row level security;
alter table public.room_members enable row level security;
alter table public.user_movies enable row level security;
alter table public.room_items enable row level security;
alter table public.room_swipes enable row level security;

-- Policy rooms
create policy "rooms_select_member" on public.rooms
  for select using (auth.uid() = created_by or public.is_room_member(id));
create policy "rooms_insert_auth" on public.rooms
  for insert with check (auth.uid() = created_by);
create policy "rooms_update_owner" on public.rooms
  for update using (auth.uid() = created_by);
create policy "rooms_delete_owner" on public.rooms
  for delete using (auth.uid() = created_by);

-- RPC sicura: permette di entrare in una stanza conoscendo SOLO il codice invito esatto
-- (senza rendere pubblica l'intera lista delle stanze!)
create or replace function public.join_room_by_code(
  p_invite_code text,
  p_display_name text
)
returns public.rooms
language plpgsql
security definer
set search_path = public
as $$
declare
  v_room public.rooms;
  v_uid uuid := auth.uid();
begin
  if v_uid is null then
    raise exception 'Authentication required';
  end if;

  select * into v_room
  from public.rooms
  where upper(invite_code) = upper(trim(p_invite_code))
  limit 1;

  if v_room.id is null then
    raise exception 'Invite code not found';
  end if;

  insert into public.room_members (room_id, user_id, display_name, color, role)
  values (v_room.id, v_uid, trim(p_display_name), 'orange', 'member')
  on conflict (room_id, user_id) do update
    set display_name = excluded.display_name;

  return v_room;
end;
$$;

grant execute on function public.join_room_by_code(text, text) to authenticated;

-- Policy room_members
create policy "members_select_same_room" on public.room_members
  for select using (public.is_room_member(room_id));
create policy "members_insert_self" on public.room_members
  for insert with check (auth.uid() = user_id);
create policy "members_update_self" on public.room_members
  for update using (auth.uid() = user_id);
create policy "members_delete_self_or_owner" on public.room_members
  for delete using (auth.uid() = user_id);

-- Policy user_movies: l'utente gestisce i propri dati personali e legge quelli dei propri partner di stanza
create policy "user_movies_self_all" on public.user_movies
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "user_movies_select_partner" on public.user_movies
  for select using (
    exists (
      select 1
      from public.room_members my_m
      join public.room_members other_m on other_m.room_id = my_m.room_id
      where my_m.user_id = auth.uid()
        and other_m.user_id = user_movies.user_id
    )
  );

-- Policy room_items & room_swipes
create policy "room_items_member_all" on public.room_items
  for all using (public.is_room_member(room_id)) with check (public.is_room_member(room_id));
create policy "room_swipes_member_all" on public.room_swipes
  for all using (public.is_room_member(room_id)) with check (public.is_room_member(room_id));

-- Abilita Realtime
alter publication supabase_realtime add table public.room_items;
alter publication supabase_realtime add table public.room_swipes;
alter publication supabase_realtime add table public.user_movies;
alter publication supabase_realtime add table public.room_members;
