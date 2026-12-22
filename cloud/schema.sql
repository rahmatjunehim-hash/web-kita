begin;
create schema if not exists iseeyou_private;
revoke all on schema iseeyou_private from public, anon, authenticated;
create table if not exists public.iseeyou_journal (
 id smallint primary key check (id=1),
 rev integer not null check(rev>0),
 data jsonb not null check (jsonb_typeof(data)='object' and jsonb_typeof(data->'notes')='array'),
 changed_at timestamptz not null default now()
);
alter table public.iseeyou_journal enable row level security;
revoke all on public.iseeyou_journal from public, anon, authenticated;
grant select,insert,update on public.iseeyou_journal to service_role;
create table if not exists iseeyou_private.versions (
 rev integer primary key, data jsonb not null, archived_at timestamptz not null default now()
);
alter table iseeyou_private.versions enable row level security;
revoke all on iseeyou_private.versions from public, anon, authenticated;
create or replace function iseeyou_private.retain_version() returns trigger
language plpgsql security definer set search_path='' as $$
begin
 if new.rev <> old.rev + 1 then raise exception 'stale revision'; end if;
 insert into iseeyou_private.versions(rev,data) values(old.rev,old.data);
 delete from iseeyou_private.versions where rev < new.rev-60 and rev<>1;
 new.changed_at:=now();
 return new;
end;
$$;
revoke all on function iseeyou_private.retain_version() from public,anon,authenticated;
drop trigger if exists keep_previous on public.iseeyou_journal;
create trigger keep_previous before update on public.iseeyou_journal for each row execute function iseeyou_private.retain_version();
commit;
