-- BYU-only additive schema. Review in a test database before applying.
begin;
create table public.byu_stadium_sessions (
 id uuid primary key default gen_random_uuid(),
 owner_id uuid not null,
 created_at timestamptz not null default now(),
 expires_at timestamptz not null default now()+interval '8 hours',
 closed_at timestamptz
);
create index byu_session_owner on public.byu_stadium_sessions(owner_id,expires_at desc);
create unique index byu_one_open_session on public.byu_stadium_sessions(owner_id) where closed_at is null;
create table public.byu_stadium_messages (
 id bigint generated always as identity primary key,
 session_id uuid not null references public.byu_stadium_sessions(id) on delete cascade,
 to_role text not null check(to_role in ('host','projector','guest','reaction')),
 to_id uuid,
 from_id uuid not null,
 kind text not null check(kind in ('activity','leave','command','signal','reaction-status')),
 payload jsonb not null check(octet_length(payload::text)<65000),
 created_at timestamptz not null default now()
);
create index byu_messages_poll on public.byu_stadium_messages(session_id,to_role,id);
create index byu_messages_expiry on public.byu_stadium_messages(created_at);
create table public.byu_stadium_scores (
 session_id uuid not null references public.byu_stadium_sessions(id) on delete cascade,
 activity_id uuid not null,
 guest_id uuid not null,
 nickname text not null check(char_length(nickname) between 1 and 20),
 game text not null check(game in ('Cosmo Run','End Zone Dash','Cougar Tail Chase')),
 duration integer not null check(duration in (30,60,90)),
 score integer not null check(score between 0 and 100000),
 created_at timestamptz not null default now(),
 primary key(session_id,activity_id)
);
create index byu_scores_session on public.byu_stadium_scores(session_id,game,duration,score desc);
alter table public.byu_stadium_sessions enable row level security;
alter table public.byu_stadium_messages enable row level security;
alter table public.byu_stadium_scores enable row level security;
revoke all on public.byu_stadium_sessions,public.byu_stadium_messages,public.byu_stadium_scores from public,anon,authenticated;
revoke all on sequence public.byu_stadium_messages_id_seq from public,anon,authenticated;
grant select,insert,update,delete on public.byu_stadium_sessions,public.byu_stadium_messages,public.byu_stadium_scores to service_role;
grant usage,select on sequence public.byu_stadium_messages_id_seq to service_role;
create table public.byu_stadium_config (
 singleton boolean primary key default true check(singleton),
 owner_id uuid not null,
 signing_key text not null check(length(signing_key)>=64)
);
alter table public.byu_stadium_config enable row level security;
revoke all on public.byu_stadium_config from public,anon,authenticated;
grant select on public.byu_stadium_config to service_role;
insert into public.byu_stadium_config(singleton,owner_id,signing_key)
values(true,(select user_id from public.horst_budget_members where role='owner' and active=true),encode(extensions.gen_random_bytes(32),'hex'));
commit;
