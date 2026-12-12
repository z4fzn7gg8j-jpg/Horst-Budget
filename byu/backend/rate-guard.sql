begin;
create table public.byu_stadium_rate_limits (
 bucket text not null,
 minute timestamptz not null,
 requests integer not null default 1,
 primary key(bucket, minute)
);
alter table public.byu_stadium_rate_limits enable row level security;
revoke all on public.byu_stadium_rate_limits from public,anon,authenticated;
grant select,insert,update,delete on public.byu_stadium_rate_limits to service_role;
create function public.byu_stadium_rate_check(p_bucket text,p_limit integer)
returns boolean
language plpgsql
security invoker
set search_path = ''
as '
declare
 v_minute timestamptz := pg_catalog.date_trunc(''minute'',pg_catalog.now());
 v_count integer;
begin
 insert into public.byu_stadium_rate_limits as r(bucket,minute,requests) values(p_bucket,v_minute,1)
 on conflict(bucket,minute) do update set requests=r.requests+1
 returning requests into v_count;
 if v_count=1 and p_bucket=''global'' then
   delete from public.byu_stadium_rate_limits where minute<v_minute-interval ''5 minutes'';
   delete from public.byu_stadium_messages where created_at<pg_catalog.now()-interval ''2 minutes'';
 end if;
 return v_count<=p_limit;
end';
revoke all on function public.byu_stadium_rate_check(text,integer) from public,anon,authenticated;
grant execute on function public.byu_stadium_rate_check(text,integer) to service_role;
commit;