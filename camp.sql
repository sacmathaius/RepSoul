-- Apply once, after winter.sql. Social data is separate from private backups.
begin;
create table public.camp_players(
 player uuid primary key references auth.users(id) on delete cascade,
 nickname text not null check(length(trim(nickname)) between 1 and 24),
 hero int check(hero between 0 and 5), goal int check(goal between 1 and 7),
 days date[] not null default '{}', posts jsonb not null default '[]',
 invitation uuid unique default gen_random_uuid()
);
create table public.companions(
 a uuid references public.camp_players on delete cascade,
 b uuid references public.camp_players on delete cascade,
 since date default current_date,primary key(a,b),check(a<b)
);
create index companion_b on public.companions(b);
create table public.camp_events(
 sender uuid references public.camp_players on delete cascade,
 recipient uuid references public.camp_players on delete cascade,
 kind text check(kind in ('respect','challenge','together')),
 sent date default current_date,primary key(sender,recipient,kind,sent)
);
create index event_recipient on public.camp_events(recipient);
alter table public.camp_players enable row level security;
alter table public.companions enable row level security;
alter table public.camp_events enable row level security;
revoke all on public.camp_players,public.companions,public.camp_events from public,anon,authenticated;
grant select,insert,update on public.camp_players to authenticated;
create policy self_player on public.camp_players for all to authenticated using(player=auth.uid()) with check(player=auth.uid());
create function public.camp_action(op text, target uuid default null) returns jsonb
language plpgsql security definer set search_path='' as $$
declare me uuid:=auth.uid(); other uuid; outdata jsonb;
begin
 if me is null or not exists(select from public.camp_players where player=me) then raise exception 'Create a camp profile first'; end if;
 if op='accept' then
 select player into other from public.camp_players where invitation=target for update;
 if other is null or other=me then raise exception 'Invalid or used invitation';end if;
 insert into public.companions(a,b) values(least(me,other),greatest(me,other)) on conflict do nothing;
 update public.camp_players set invitation=gen_random_uuid() where player=other;
 elsif op='renew' then
 update public.camp_players set invitation=gen_random_uuid() where player=me;
 elsif op in ('respect','together','challenge','remove') then
 if target is null or not exists(select from public.companions where a=least(me,target) and b=greatest(me,target)) then raise exception 'Connect as friends first'; end if;
 if op='remove' then
 delete from public.companions where a=least(me,target) and b=greatest(me,target);
 delete from public.camp_events where (sender=me and recipient=target) or (recipient=me and sender=target);
 else
 insert into public.camp_events(sender,recipient,kind) values(me,target,op) on conflict do nothing;
 end if;
 elsif op<>'list' then raise exception 'Unknown action'; end if;
 select jsonb_build_object('code',(select invitation from public.camp_players where player=me),
 'friends',coalesce(jsonb_agg(jsonb_build_object('id',p.player,'nickname',p.nickname,'hero',p.hero,'goal',p.goal,'dates',p.days,'posts',p.posts,'since',c.since,
 'events',coalesce((select jsonb_agg(jsonb_build_object('kind',kind,'day',sent,'incoming',recipient=me) order by sent desc) from public.camp_events where sent>=current_date-7 and ((sender=me and recipient=p.player) or (sender=p.player and recipient=me))),'[]'::jsonb)) order by p.nickname,p.player),'[]'::jsonb)) into outdata
 from public.companions c join public.camp_players p on p.player=case when c.a=me then c.b else c.a end where me in (c.a,c.b);
 return outdata;
end $$;
revoke execute on function public.camp_action(text,uuid) from public,anon;
grant execute on function public.camp_action(text,uuid) to authenticated;
commit;
