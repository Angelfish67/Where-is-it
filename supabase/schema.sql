create table if not exists public.profiles (
  id          uuid primary key references auth.users (id) on delete cascade,
  username    text not null unique
              check (username ~ '^[a-z0-9_.]{3,20}$'),
  friend_code text not null unique
              default upper(substr(md5(random()::text), 1, 6)),
  created_at  timestamptz not null default now()
);

create table if not exists public.friendships (
  id           bigint generated always as identity primary key,
  requester_id uuid not null references public.profiles (id) on delete cascade,
  addressee_id uuid not null references public.profiles (id) on delete cascade,
  status       text not null default 'pending'
               check (status in ('pending', 'accepted')),
  created_at   timestamptz not null default now(),
  check (requester_id <> addressee_id)
);
create unique index if not exists friendships_pair_idx
  on public.friendships (least(requester_id, addressee_id), greatest(requester_id, addressee_id));

create table if not exists public.spots (
  id          uuid primary key default gen_random_uuid(),
  creator_id  uuid not null references public.profiles (id) on delete cascade,
  photo_path  text not null,
  hint        text check (char_length(hint) <= 80),
  post_date   date not null default (now() at time zone 'Europe/Zurich')::date,
  created_at  timestamptz not null default now(),
  expires_at  timestamptz not null default now() + interval '24 hours',
  unique (creator_id, post_date)
);

create table if not exists public.spot_solutions (
  spot_id uuid primary key references public.spots (id) on delete cascade,
  lat     double precision not null check (lat between -90 and 90),
  lng     double precision not null check (lng between -180 and 180)
);

create table if not exists public.guesses (
  id          bigint generated always as identity primary key,
  spot_id     uuid not null references public.spots (id) on delete cascade,
  user_id     uuid not null references public.profiles (id) on delete cascade,
  lat         double precision not null,
  lng         double precision not null,
  distance_m  integer not null,
  points      integer not null,
  created_at  timestamptz not null default now(),
  unique (spot_id, user_id)
);

alter table public.profiles add column if not exists avatar_path text;
alter table public.profiles drop constraint if exists profiles_avatar_path_own;
alter table public.profiles add constraint profiles_avatar_path_own
  check (avatar_path is null or avatar_path like id::text || '/%');

create index if not exists spots_creator_idx on public.spots (creator_id, created_at desc);
create index if not exists guesses_user_idx  on public.guesses (user_id);

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, username)
  values (new.id, lower(new.raw_user_meta_data ->> 'username'));
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

create or replace function public.are_friends(a uuid, b uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.friendships
    where status = 'accepted'
      and ((requester_id = a and addressee_id = b) or (requester_id = b and addressee_id = a))
  );
$$;

create or replace function public.has_guessed(p_spot uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.guesses where spot_id = p_spot and user_id = auth.uid());
$$;

create or replace function public.is_spot_creator(p_spot uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.spots where id = p_spot and creator_id = auth.uid());
$$;

create or replace function public.distance_m(lat1 float8, lng1 float8, lat2 float8, lng2 float8)
returns float8 language sql immutable as $$
  select 2 * 6371000 * asin(sqrt(
    power(sin(radians(lat2 - lat1) / 2), 2) +
    cos(radians(lat1)) * cos(radians(lat2)) * power(sin(radians(lng2 - lng1) / 2), 2)
  ));
$$;

alter table public.profiles       enable row level security;
alter table public.friendships    enable row level security;
alter table public.spots          enable row level security;
alter table public.spot_solutions enable row level security;
alter table public.guesses        enable row level security;

drop policy if exists "profiles lesen" on public.profiles;
create policy "profiles lesen" on public.profiles
  for select to authenticated using (true);
drop policy if exists "eigenes profil ändern" on public.profiles;
create policy "eigenes profil ändern" on public.profiles
  for update to authenticated using (id = auth.uid()) with check (id = auth.uid());

drop policy if exists "freundschaften lesen" on public.friendships;
create policy "freundschaften lesen" on public.friendships
  for select to authenticated
  using (auth.uid() in (requester_id, addressee_id));
drop policy if exists "anfrage annehmen" on public.friendships;
create policy "anfrage annehmen" on public.friendships
  for update to authenticated
  using (addressee_id = auth.uid()) with check (status = 'accepted');
revoke update on public.friendships from anon, authenticated;
grant update (status) on public.friendships to authenticated;
drop policy if exists "freundschaft löschen" on public.friendships;
create policy "freundschaft löschen" on public.friendships
  for delete to authenticated
  using (auth.uid() in (requester_id, addressee_id));

drop policy if exists "spots lesen" on public.spots;
create policy "spots lesen" on public.spots
  for select to authenticated
  using (creator_id = auth.uid() or public.are_friends(auth.uid(), creator_id));
drop policy if exists "eigenen spot löschen" on public.spots;
create policy "eigenen spot löschen" on public.spots
  for delete to authenticated using (creator_id = auth.uid());

drop policy if exists "lösung lesen" on public.spot_solutions;
create policy "lösung lesen" on public.spot_solutions
  for select to authenticated
  using (public.is_spot_creator(spot_id) or public.has_guessed(spot_id));

drop policy if exists "tipps lesen" on public.guesses;
create policy "tipps lesen" on public.guesses
  for select to authenticated
  using (user_id = auth.uid() or public.has_guessed(spot_id) or public.is_spot_creator(spot_id));

create or replace function public.username_available(p_username text)
returns boolean language sql stable security definer set search_path = public as $$
  select not exists (select 1 from public.profiles where username = lower(trim(p_username)));
$$;
grant execute on function public.username_available(text) to anon, authenticated;

create or replace function public.send_friend_request(p_query text)
returns text language plpgsql security definer set search_path = public as $$
declare
  me     uuid := auth.uid();
  target uuid;
  fs     public.friendships;
begin
  if me is null then raise exception 'Not signed in'; end if;

  select id into target from public.profiles
  where username = lower(trim(p_query)) or friend_code = upper(trim(p_query))
  order by (username = lower(trim(p_query))) desc
  limit 1;
  if target is null then raise exception 'No one found with that username or code'; end if;
  if target = me then raise exception 'You can’t add yourself'; end if;

  select * into fs from public.friendships
  where least(requester_id, addressee_id) = least(me, target)
    and greatest(requester_id, addressee_id) = greatest(me, target);

  if fs.id is null then
    insert into public.friendships (requester_id, addressee_id) values (me, target);
    return 'requested';
  elsif fs.status = 'accepted' then
    return 'already_friends';
  elsif fs.requester_id = target then
    update public.friendships set status = 'accepted' where id = fs.id;
    return 'accepted';
  else
    return 'already_requested';
  end if;
end $$;

create or replace function public.create_spot(p_photo_path text, p_hint text, p_lat float8, p_lng float8)
returns uuid language plpgsql security definer set search_path = public as $$
declare
  me uuid := auth.uid();
  new_id uuid;
begin
  if me is null then raise exception 'Not signed in'; end if;
  if split_part(p_photo_path, '/', 1) <> me::text then raise exception 'Invalid photo path'; end if;
  if exists (select 1 from public.spots where creator_id = me
             and post_date = (now() at time zone 'Europe/Zurich')::date) then
    raise exception 'You’ve already posted a photo today';
  end if;

  insert into public.spots (creator_id, photo_path, hint)
  values (me, p_photo_path, nullif(trim(p_hint), ''))
  returning id into new_id;

  insert into public.spot_solutions (spot_id, lat, lng) values (new_id, p_lat, p_lng);
  return new_id;
end $$;

create or replace function public.submit_guess(p_spot uuid, p_lat float8, p_lng float8)
returns table (distance_m integer, points integer, place bigint, total bigint)
language plpgsql security definer set search_path = public as $$
#variable_conflict use_column
declare
  me  uuid := auth.uid();
  s   public.spots;
  sol public.spot_solutions;
  d   float8;
begin
  if me is null then raise exception 'Not signed in'; end if;
  select * into s from public.spots where id = p_spot;
  if s.id is null then raise exception 'Photo not found'; end if;
  if s.creator_id = me then raise exception 'You can’t guess your own photo'; end if;
  if not public.are_friends(me, s.creator_id) then raise exception 'Only friends can guess this photo'; end if;
  if now() > s.expires_at then raise exception 'This photo is closed'; end if;
  if not exists (select 1 from public.spots where creator_id = me
                 and post_date = (now() at time zone 'Europe/Zurich')::date) then
    raise exception 'Post today’s photo first to unlock guessing';
  end if;

  select * into sol from public.spot_solutions where spot_id = p_spot;
  d := public.distance_m(sol.lat, sol.lng, p_lat, p_lng);

  insert into public.guesses (spot_id, user_id, lat, lng, distance_m, points)
  values (p_spot, me, p_lat, p_lng, round(d)::int,
          case when d > 100000 then 0 else round(5000 * exp(-(d / 1000) / 2))::int end);

  return query
    select l.distance_m, l.points, l.place, count(*) over ()
    from public.spot_leaderboard_all(p_spot) l
    order by (l.user_id = me) desc limit 1;
end $$;

drop function if exists public.get_leaderboard(uuid);
drop function if exists public.spot_leaderboard_all(uuid);
create or replace function public.spot_leaderboard_all(p_spot uuid)
returns table (user_id uuid, username text, avatar_path text, lat float8, lng float8,
               distance_m integer, points integer, created_at timestamptz, place bigint)
language sql stable security definer set search_path = public as $$
  select g.user_id, p.username, p.avatar_path, g.lat, g.lng, g.distance_m, g.points, g.created_at,
         row_number() over (order by g.distance_m, g.created_at) as place
  from public.guesses g join public.profiles p on p.id = g.user_id
  where g.spot_id = p_spot;
$$;
revoke execute on function public.spot_leaderboard_all(uuid) from public, anon, authenticated;

create or replace function public.get_leaderboard(p_spot uuid)
returns table (user_id uuid, username text, avatar_path text, lat float8, lng float8,
               distance_m integer, points integer, created_at timestamptz, place bigint)
language plpgsql stable security definer set search_path = public as $$
#variable_conflict use_column
begin
  if not (public.has_guessed(p_spot) or public.is_spot_creator(p_spot)) then
    raise exception 'Make your own guess first';
  end if;
  return query select * from public.spot_leaderboard_all(p_spot) order by place;
end $$;

drop function if exists public.get_feed();
create or replace function public.get_feed()
returns table (id uuid, creator_id uuid, creator_name text, creator_avatar text, photo_path text, hint text,
               created_at timestamptz, expires_at timestamptz, guess_count bigint,
               my_points integer, my_place bigint)
language sql stable security definer set search_path = public as $$
  select s.id, s.creator_id, p.username, p.avatar_path, s.photo_path, s.hint, s.created_at, s.expires_at,
         (select count(*) from public.guesses g where g.spot_id = s.id),
         mg.points,
         (select l.place from public.spot_leaderboard_all(s.id) l where l.user_id = auth.uid())
  from public.spots s
  join public.profiles p on p.id = s.creator_id
  left join public.guesses mg on mg.spot_id = s.id and mg.user_id = auth.uid()
  where public.are_friends(auth.uid(), s.creator_id)
    and s.expires_at > now() - interval '3 days'
  order by (s.expires_at > now() and mg.id is null) desc, s.created_at desc;
$$;

create or replace function public.get_my_spots()
returns table (id uuid, photo_path text, hint text, created_at timestamptz, expires_at timestamptz,
               guess_count bigint, leader_name text, leader_distance integer)
language sql stable security definer set search_path = public as $$
  select s.id, s.photo_path, s.hint, s.created_at, s.expires_at,
         (select count(*) from public.guesses g where g.spot_id = s.id),
         l.username, l.distance_m
  from public.spots s
  left join lateral (select * from public.spot_leaderboard_all(s.id) x where x.place = 1) l on true
  where s.creator_id = auth.uid()
  order by s.created_at desc;
$$;

create or replace function public.get_my_stats()
returns table (guesses bigint, wins bigint, podiums bigint, avg_distance integer,
               posts bigint, streak integer)
language plpgsql stable security definer set search_path = public as $$
#variable_conflict use_column
declare
  me uuid := auth.uid();
  d date := (now() at time zone 'Europe/Zurich')::date;
  s integer := 0;
  days date[];
begin
  select array_agg(distinct x.day) into days from (
    select (created_at at time zone 'Europe/Zurich')::date as day from public.guesses where user_id = me
    union select post_date from public.spots where creator_id = me
  ) x;
  if days is not null then
    if not (d = any(days)) then d := d - 1; end if;
    while d = any(days) loop s := s + 1; d := d - 1; end loop;
  end if;

  return query
  with mine as (
    select l.place from public.guesses g
    join public.spots sp on sp.id = g.spot_id and sp.expires_at < now()
    cross join lateral (select x.place from public.spot_leaderboard_all(g.spot_id) x where x.user_id = me) l
    where g.user_id = me
  )
  select (select count(*) from public.guesses where user_id = me),
         (select count(*) from mine where place = 1),
         (select count(*) from mine where place <= 3),
         (select round(avg(distance_m))::int from public.guesses where user_id = me),
         (select count(*) from public.spots where creator_id = me),
         s;
end $$;

insert into storage.buckets (id, name, public)
values ('spot-photos', 'spot-photos', false)
on conflict (id) do nothing;

drop policy if exists "eigene fotos hochladen" on storage.objects;
create policy "eigene fotos hochladen" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'spot-photos' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "eigene fotos löschen" on storage.objects;
create policy "eigene fotos löschen" on storage.objects
  for delete to authenticated
  using (bucket_id = 'spot-photos' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "fotos von freunden ansehen" on storage.objects;
create policy "fotos von freunden ansehen" on storage.objects
  for select to authenticated
  using (
    bucket_id = 'spot-photos' and (
      (storage.foldername(name))[1] = auth.uid()::text
      or public.are_friends(auth.uid(), ((storage.foldername(name))[1])::uuid)
    )
  );

insert into storage.buckets (id, name, public)
values ('avatars', 'avatars', true)
on conflict (id) do nothing;

drop policy if exists "eigenes profilbild hochladen" on storage.objects;
create policy "eigenes profilbild hochladen" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "eigenes profilbild löschen" on storage.objects;
create policy "eigenes profilbild löschen" on storage.objects
  for delete to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "eigene profilbilder sehen" on storage.objects;
create policy "eigene profilbilder sehen" on storage.objects
  for select to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);

do $$ begin
  alter publication supabase_realtime add table public.guesses;
exception when duplicate_object then null;
end $$;
