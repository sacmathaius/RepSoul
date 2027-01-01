-- Run once in Supabase: SQL Editor > New query > paste > Run.
create table public.guilds (
  id uuid primary key default gen_random_uuid(),
  code text not null unique default substr(replace(gen_random_uuid()::text,'-',''),1,16)
);
create table public.members (
  user_id uuid primary key references auth.users on delete cascade,
  guild_id uuid not null references public.guilds on delete cascade,
  nickname text not null check (char_length(btrim(nickname)) between 1 and 24),
  goal int not null default 3 check (goal between 1 and 7)
);
create table public.workouts (
  user_id uuid not null default auth.uid() references public.members on delete cascade,
  id uuid not null,
  date date not null,
  name text not null check (char_length(name) between 1 and 60),
  sets int not null check (sets between 1 and 99),
  reps int not null check (reps between 1 and 999),
  kg numeric check (kg between 0 and 999),
  primary key (user_id, id)
);

create function public.my_guild() returns uuid
language sql stable security definer set search_path = ''
as $$ select guild_id from public.members where user_id = auth.uid() $$;

create function public.create_guild(nick text) returns void
language plpgsql security definer set search_path = ''
as $$
declare g uuid;
begin
  insert into public.guilds default values returning id into g;
  insert into public.members values (auth.uid(), g, btrim(nick));
end $$;

create function public.join_guild(invite text, nick text) returns void
language plpgsql security definer set search_path = ''
as $$
declare g uuid;
begin
  select id into g from public.guilds where code = invite for update;
  if g is null then raise exception 'That invite link is not valid.'; end if;
  if (select count(*) from public.members where guild_id = g) >= 20 then
    raise exception 'That guild is full.';
  end if;
  insert into public.members values (auth.uid(), g, btrim(nick));
end $$;

alter table public.guilds enable row level security;
alter table public.members enable row level security;
alter table public.workouts enable row level security;

create policy "own guild" on public.guilds for select to authenticated
  using (id = public.my_guild());
create policy "guildmates" on public.members for select to authenticated
  using (guild_id = public.my_guild());
create policy "set own goal" on public.members for update to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "leave" on public.members for delete to authenticated
  using (user_id = auth.uid());
-- The members policy above limits this subquery to your own guild.
create policy "read guild workouts" on public.workouts for select to authenticated
  using (exists (select 1 from public.members m where m.user_id = workouts.user_id));
create policy "add own" on public.workouts for insert to authenticated
  with check (user_id = auth.uid());
create policy "delete own" on public.workouts for delete to authenticated
  using (user_id = auth.uid());

revoke all on public.guilds, public.members, public.workouts from anon, authenticated;
grant select on public.guilds to authenticated;
grant select, delete on public.members to authenticated;
grant update (goal) on public.members to authenticated;
grant select, insert, delete on public.workouts to authenticated;
revoke execute on function public.my_guild(), public.create_guild(text), public.join_guild(text,text) from public, anon;
grant execute on function public.my_guild(), public.create_guild(text), public.join_guild(text,text) to authenticated;

-- Ember gifts: a friend spends 50 Souls to keep your ember lit on a rest day.
create table public.gifts (
  giver uuid not null references public.members on delete cascade,
  receiver uuid not null references public.members on delete cascade,
  date date not null,
  primary key (receiver, date),
  check (giver <> receiver)
);
create index gifts_giver on public.gifts (giver);
alter table public.gifts enable row level security;
create policy "read guild gifts" on public.gifts for select to authenticated
  using (exists (select 1 from public.members m where m.user_id = gifts.receiver));
revoke all on public.gifts from anon, authenticated;
grant select on public.gifts to authenticated;

create function public.share_ember(friend uuid, day date) returns void
language plpgsql security definer set search_path = ''
as $$
declare g uuid; balance int;
begin
  select guild_id into g from public.members where user_id = auth.uid() for update;
  if g is null or friend = auth.uid()
     or not exists (select 1 from public.members where user_id = friend and guild_id = g) then
    raise exception 'You can only share with someone in your guild.';
  end if;
  if day not between current_date - 1 and current_date + 1 then
    raise exception 'You can only share for today.';
  end if;
  if exists (select 1 from public.workouts where user_id = friend and date = day) then
    raise exception 'Their ember is already lit today.';
  end if;
  if exists (select 1 from public.gifts where receiver = friend and date = day) then
    raise exception 'Someone has already kept their ember lit today.';
  end if;
  select 100 * (select count(distinct date) from public.workouts where user_id = auth.uid())
       - 50 * (select count(*) from public.gifts where giver = auth.uid()) into balance;
  if balance < 50 then raise exception 'You need 50 Souls to share.'; end if;
  insert into public.gifts values (auth.uid(), friend, day);
end $$;
revoke execute on function public.share_ember(uuid,date) from public, anon;
grant execute on function public.share_ember(uuid,date) to authenticated;
