-- Apply once after supabase.sql. Old rows stay owner-only.
begin;
drop policy "read guild workouts" on public.workouts;
create policy own_workouts on public.workouts for select to authenticated using (user_id=auth.uid());
alter table public.workouts add column shared boolean not null default false;
alter table public.workouts add column details jsonb;
create policy visible_workouts on public.workouts for select to authenticated using
 (shared and exists(select 1 from public.members m where m.user_id=workouts.user_id));
create policy revise on public.workouts for update to authenticated using (user_id=auth.uid()) with check(user_id=auth.uid());
grant update on public.workouts to authenticated;
create table public.saves(
 user_id uuid primary key default auth.uid() references auth.users on delete cascade,
 version integer not null default 1, snapshot jsonb not null, updated timestamptz default now()
);
alter table public.saves enable row level security;
create policy private_save on public.saves for all to authenticated using(user_id=auth.uid()) with check(user_id=auth.uid());
revoke all on public.saves from anon,authenticated;
grant select,insert,update,delete on public.saves to authenticated;
create table public.respects(
 sender uuid default auth.uid() references public.members on delete cascade,
 recipient uuid references public.members on delete cascade,
 day date default current_date, primary key(sender,recipient,day),check(sender<>recipient)
);
alter table public.respects enable row level security;
create policy guild_respect on public.respects for select to authenticated using
 (exists(select 1 from public.members where user_id=recipient));
create policy send_respect on public.respects for insert to authenticated with check
 (sender=auth.uid() and day=current_date and exists(select 1 from public.members where user_id=recipient));
revoke all on public.respects from anon,authenticated;
grant insert(recipient),select on public.respects to authenticated;
create table public.fallen(
 owner uuid references public.members on delete cascade, last_day date,
 claimant uuid references public.members on delete cascade, route text check(route in ('consume','guard','offer')),
 claimed timestamptz default now(),activated boolean default false,returned boolean default false,
 primary key(owner,last_day),check(owner<>claimant)
);
alter table public.fallen enable row level security;
create policy guild_fallen on public.fallen for select to authenticated using
 (exists(select 1 from public.members where user_id=owner));
revoke all on public.fallen from anon,authenticated;
grant select on public.fallen to authenticated;
create function public.activity() returns table(person uuid, training_day date)
language sql stable security definer set search_path='' as $$
 select distinct w.user_id,w.date from public.workouts w join public.members m on w.user_id=m.user_id
 where m.guild_id=public.my_guild() and w.date<=current_date+1
 and (w.date>=current_date-35 or w.date=(select max(z.date) from public.workouts z where z.user_id=w.user_id))
$$;
create function public.claim_fallen(friend uuid,path text) returns void
language plpgsql security definer set search_path='' as $$
declare d date;
begin
 perform 1 from public.members where user_id=friend and guild_id=public.my_guild() for update;
 if not found or friend=auth.uid() or path is null then raise exception 'Invalid companion'; end if;
 select max(date) into d from public.workouts where user_id=friend;
 if d is null or current_date-d<8 then raise exception 'No fallen ember available'; end if;
 insert into public.fallen(owner,last_day,claimant,route) values(friend,d,auth.uid(),path);
end $$;
create function public.activate_ember() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if new.date between current_date-1 and current_date+1 then
 update public.fallen set activated=true where claimant=new.user_id and not activated and claimed::date<=new.date+1;
 update public.fallen set returned=true where owner=new.user_id and not returned and new.date>last_day;
 end if;
 return new;
end $$;
create trigger on_train after insert on public.workouts for each row execute function public.activate_ember();
create function public.delete_player() returns void language sql security definer set search_path='' as $$
 delete from auth.users where id=auth.uid()
$$;
revoke execute on function public.claim_fallen(uuid,text),public.activity(),public.activate_ember(),public.delete_player() from public,anon;
grant execute on function public.claim_fallen(uuid,text),public.activity(),public.delete_player() to authenticated;
commit;
