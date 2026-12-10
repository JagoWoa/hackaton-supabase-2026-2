begin;
create table public.scam_analyses (
 id uuid primary key default gen_random_uuid(),
 session_hash text not null check (session_hash ~ '^[a-f0-9]{64}$'),
 message text not null check (length(message) between 1 and 6000),
 platform text not null check (platform in ('WhatsApp','SMS','Correo electrónico','Facebook Marketplace','Instagram','Otro')),
 risk_score integer not null check (risk_score between 0 and 100),
 risk_level text not null check (risk_level in ('low','medium','high','critical')),
 scam_type text not null,
 analysis jsonb not null,
 created_at timestamptz not null default now(),
 constraint coherent_risk check (risk_level = case when risk_score < 25 then 'low' when risk_score < 50 then 'medium' when risk_score < 75 then 'high' else 'critical' end)
);
create index scam_analyses_session_created on public.scam_analyses(session_hash,created_at desc);
alter table public.scam_analyses enable row level security;
revoke all on public.scam_analyses from anon, authenticated;
grant select,insert on public.scam_analyses to service_role;

create table public.scamlab_quotas (
 bucket text primary key,
 window_start timestamptz not null,
 attempts integer not null check (attempts between 1 and 10)
);
alter table public.scamlab_quotas enable row level security;
revoke all on public.scamlab_quotas from anon, authenticated;
grant select,insert,update on public.scamlab_quotas to service_role;

create function public.consume_analysis_quota(bucket_key text) returns boolean
language plpgsql security invoker set search_path = '' as $$
declare result_count integer;
begin
 if bucket_key !~ '^[a-f0-9]{64}$' then return false; end if;
 insert into public.scamlab_quotas as q(bucket,window_start,attempts)
 values(bucket_key,now(),1)
 on conflict(bucket) do update set
 attempts = case when q.window_start < now() - interval '1 hour' then 1 else q.attempts + 1 end,
 window_start = case when q.window_start < now() - interval '1 hour' then now() else q.window_start end
 where q.window_start < now() - interval '1 hour' or q.attempts < 10
 returning attempts into result_count;
 return result_count is not null;
end;
$$;
revoke all on function public.consume_analysis_quota(text) from public, anon, authenticated;
grant execute on function public.consume_analysis_quota(text) to service_role;
commit;
