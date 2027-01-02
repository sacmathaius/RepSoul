-- Opt-in exact usernames. No direct API access to either table.
create table public.camp_handles (
 player uuid primary key references public.camp_players on delete cascade,
 handle text unique not null check(handle ~ '^[a-z0-9_]{3,20}$')
);
create table public.camp_requests (
 sender uuid references public.camp_handles on delete cascade,
 recipient uuid references public.camp_handles on delete cascade,
 sent timestamptz not null default now(),
 declined boolean not null default false,
 primary key(sender,recipient), check(sender<>recipient)
);
create index camp_inbox on public.camp_requests(recipient);
alter table public.camp_handles enable row level security;
alter table public.camp_requests enable row level security;
revoke all on public.camp_handles,public.camp_requests from public,anon,authenticated;

create function public.camp_mail(action text, username text default '') returns jsonb
language plpgsql security definer set search_path='' as $$
declare
 me uuid:=auth.uid(); peer uuid; label text:=lower(trim(username)); mine text;
begin
 if me is null or not exists(select from auth.users where id=me and email_confirmed_at is not null and not is_anonymous)
 then raise exception 'Confirm your email first'; end if;
 perform 1 from public.camp_players where player=me for update;
 if not found then raise exception 'Enable friends first'; end if;
 select handle into mine from public.camp_handles where player=me;
 if action='register' then
   if mine is not null or label is null or label !~ '^[a-z0-9_]{3,20}$' then raise exception 'Use 3–20 letters, digits or underscores';end if;
   insert into public.camp_handles values(me,label) on conflict do nothing;
   if not found then raise exception 'Username unavailable'; end if;
   mine:=label;
 elsif action in ('find','send','accept','decline','cancel') then
   if mine is null then raise exception 'Choose your username first'; end if;
   select player into peer from public.camp_handles where handle=label;
   if peer is null or peer=me then raise exception 'Check the exact username'; end if;
   if action in ('find','send') then
     if exists(select from public.companions where a=least(me,peer) and b=greatest(me,peer)) then raise exception 'Already friends';end if;
     if action='find' then return jsonb_build_object('match',label);end if;
     perform pg_advisory_xact_lock(hashtext(least(me,peer)::text),hashtext(greatest(me,peer)::text));
     if exists(select from public.camp_requests where sender=peer and recipient=me and not declined) then raise exception 'Check your incoming requests';end if;
     if (select count(*) from public.camp_requests where sender=me and sent>now()-interval '1 day')>=12 then raise exception 'Daily request limit reached'; end if;
     insert into public.camp_requests(sender,recipient) values(me,peer)
       on conflict(sender,recipient) do update set sent=now(),declined=false
       where camp_requests.declined and camp_requests.sent<now()-interval '7 days';
     if not found then raise exception 'Request already sent recently';end if;
   elsif action='cancel' then
     update public.camp_requests set declined=true where sender=me and recipient=peer;
   else
     update public.camp_requests set declined=true where sender=peer and recipient=me and not declined;
     if not found then raise exception 'No pending request';end if;
     if action='accept' then
       insert into public.companions(a,b) values(least(me,peer),greatest(me,peer)) on conflict do nothing;
     end if;
   end if;
 elsif action is distinct from 'list' then raise exception 'Unknown action';
 end if;
 return jsonb_build_object('handle',mine,'items',coalesce((
   select jsonb_agg(jsonb_build_object('handle',h.handle,'incoming',r.recipient=me) order by r.sent desc)
   from public.camp_requests r join public.camp_handles h on h.player=case when r.sender=me then r.recipient else r.sender end
   where me in (r.sender,r.recipient) and not r.declined
 ),'[]'::jsonb));
end $$;
revoke all on function public.camp_mail(text,text) from public,anon;
grant execute on function public.camp_mail(text,text) to authenticated;
-- A link acceptance also retires any requests for this pair.
create function public.camp_close_requests() returns trigger language plpgsql security definer set search_path='' as $$
begin
 delete from public.camp_requests where (sender=new.a and recipient=new.b) or (sender=new.b and recipient=new.a);
 return new;
end $$;
revoke all on function public.camp_close_requests() from public,anon,authenticated;
create trigger camp_linked after insert on public.companions for each row execute function public.camp_close_requests();
