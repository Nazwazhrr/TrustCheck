-- ============================================================
-- TRUSTCHECK — SUPABASE POSTGRESQL SCHEMA v4 (PRODUCTION-HARDENED)
-- ============================================================

create schema if not exists private;
grant usage on schema private to authenticated;

-- 1. Profil Pengguna & Isolasi Role Demo vs Produksi
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text not null default 'Pengguna TrustCheck',
  role text not null default 'user' check (role in ('user', 'moderator', 'demo_moderator')),
  is_demo_account boolean not null default false,
  created_at timestamptz not null default now()
);

create or replace function private.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, full_name, role, is_demo_account)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', split_part(new.email, '@', 1)),
    'user',
    false
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function private.handle_new_user();

create or replace function private.is_real_moderator()
returns boolean
language sql
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.profiles
    where id = (select auth.uid())
      and role = 'moderator'
      and is_demo_account = false
  );
$$;

create or replace function private.is_demo_moderator()
returns boolean
language sql
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.profiles
    where id = (select auth.uid())
      and role = 'demo_moderator'
      and is_demo_account = true
  );
$$;

revoke execute on function private.is_real_moderator() from public, anon, authenticated;
grant execute on function private.is_real_moderator() to authenticated;
revoke execute on function private.is_demo_moderator() from public, anon, authenticated;
grant execute on function private.is_demo_moderator() to authenticated;

-- 2. Pola Modus Penipuan (Knowledge Base)
create table public.scam_patterns (
  id bigint generated always as identity primary key,
  code text not null unique,
  pattern_name text not null,
  category text not null check (
    category in ('phishing_link', 'apk_malware', 'marketplace_fraud', 'fake_cs', 'investment_scam', 'other')
  ),
  severity text not null check (severity in ('low', 'medium', 'high', 'critical')),
  indicators jsonb not null default '[]'::jsonb,
  remediation_steps jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now()
);

-- 3. Sesi Pemeriksaan Server-Side (Mendukung agent_plan, Klarifikasi & Guest Cookie)
create table public.check_sessions (
  id uuid primary key default gen_random_uuid(),
  parent_check_id uuid references public.check_sessions (id) on delete set null,
  user_id uuid references public.profiles (id) on delete set null,
  guest_session_hash text,
  input_type text not null check (input_type in ('url', 'phone', 'bank_account', 'message', 'screenshot')),
  masked_identifier text not null,
  identifier_hash text not null,
  summary_excerpt text not null,
  public_summary text not null,
  category text not null check (
    category in ('phishing_link', 'apk_malware', 'marketplace_fraud', 'fake_cs', 'investment_scam', 'other', 'unknown')
  ),
  needs_clarification boolean not null default false,
  clarification_questions jsonb not null default '[]'::jsonb,
  risk_score integer check (risk_score is null or (risk_score >= 0 and risk_score <= 100)),
  risk_level text not null check (risk_level in ('insufficient_data', 'low', 'medium', 'high')),
  indicators jsonb not null default '[]'::jsonb,
  public_indicators jsonb not null default '[]'::jsonb,
  agent_plan jsonb not null default '[]'::jsonb,
  agent_reasoning text not null,
  tool_trace jsonb not null default '[]'::jsonb,
  suggested_action jsonb not null default '{}'::jsonb,
  analysis_mode text not null default 'gemini_agent' check (analysis_mode in ('gemini_agent', 'fallback_deterministic', 'demo_cached')),
  suggested_duplicate_of_id uuid,
  session_status text not null default 'checked' check (
    session_status in ('needs_clarification', 'checked', 'submitted_report', 'marked_safe', 'emergency_triggered')
  ),
  is_demo boolean not null default false,
  created_at timestamptz not null default now(),
  constraint check_sessions_score_consistency check (
    (needs_clarification = true and risk_level = 'insufficient_data' and risk_score is null)
    or (needs_clarification = false and risk_level in ('low', 'medium', 'high') and risk_score is not null)
  )
);

create index check_sessions_parent_id_idx on public.check_sessions (parent_check_id);
create index check_sessions_user_id_created_idx on public.check_sessions (user_id, created_at desc);
create index check_sessions_guest_hash_idx on public.check_sessions (guest_session_hash);
create index check_sessions_identifier_hash_demo_idx on public.check_sessions (identifier_hash, is_demo);

-- 4. Laporan Kasus (Server-Only Insert dari check_sessions)
create table public.scam_reports (
  id uuid primary key default gen_random_uuid(),
  check_session_id uuid unique references public.check_sessions (id) on delete set null,
  reporter_id uuid references public.profiles (id) on delete set null,
  input_type text not null check (input_type in ('url', 'phone', 'bank_account', 'message', 'screenshot')),
  masked_identifier text not null,
  identifier_hash text not null,
  summary_excerpt text not null,
  public_summary text not null,
  official_report_draft text,
  user_note text,
  evidence_image_path text,
  category text not null check (
    category in ('phishing_link', 'apk_malware', 'marketplace_fraud', 'fake_cs', 'investment_scam', 'other')
  ),
  risk_score integer not null check (risk_score >= 0 and risk_score <= 100),
  risk_level text not null check (risk_level in ('low', 'medium', 'high')),
  indicators jsonb not null default '[]'::jsonb,
  public_indicators jsonb not null default '[]'::jsonb,
  agent_reasoning text not null,
  tool_trace jsonb not null default '[]'::jsonb,
  suggested_action jsonb not null default '{}'::jsonb,
  status text not null default 'pending_review' check (
    status in ('pending_review', 'published_indication', 'merged_duplicate', 'dismissed')
  ),
  duplicate_of_id uuid references public.scam_reports (id) on delete set null,
  similar_count integer not null default 1 check (similar_count >= 1),
  webhook_dispatched boolean not null default false,
  is_demo boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index scam_reports_reporter_id_idx on public.scam_reports (reporter_id);
create index scam_reports_duplicate_of_id_idx on public.scam_reports (duplicate_of_id);
create index scam_reports_identifier_hash_demo_idx on public.scam_reports (identifier_hash, is_demo);
create index scam_reports_status_demo_created_idx on public.scam_reports (status, is_demo, created_at desc);
create index scam_reports_category_idx on public.scam_reports (category);

-- 5. Audit Trail Permanen (ON DELETE SET NULL)
create table public.audit_actions (
  id bigint generated always as identity primary key,
  report_id uuid references public.scam_reports (id) on delete set null,
  check_session_id uuid references public.check_sessions (id) on delete set null,
  actor_id uuid references public.profiles (id) on delete set null,
  actor_role text not null check (actor_role in ('guest', 'user', 'moderator', 'demo_moderator')),
  decision text not null check (
    decision in (
      'submit_report',
      'mark_safe_false_positive',
      'approve_publish',
      'merge_duplicate',
      'dismiss_false_positive',
      'trigger_emergency_mode',
      'webhook_dispatched'
    )
  ),
  note text,
  is_demo boolean not null default false,
  created_at timestamptz not null default now()
);

create index audit_actions_report_id_idx on public.audit_actions (report_id);
create index audit_actions_check_session_id_idx on public.audit_actions (check_session_id);
create index audit_actions_actor_id_idx on public.audit_actions (actor_id);

-- 6. Rate Limiting Serverless-Safe
create table public.rate_limits (
  key text primary key,
  window_start timestamptz not null default now(),
  hit_count integer not null default 1 check (hit_count >= 1)
);

-- Trigger otomatis untuk scam_reports.updated_at
create or replace function private.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists trg_scam_reports_updated_at on public.scam_reports;
create trigger trg_scam_reports_updated_at
  before update on public.scam_reports
  for each row execute function private.set_updated_at();

-- Atomic Rate Limiter (Server-Only via service_role RPC — anti race condition)
create or replace function public.consume_rate_limit(
  p_key text,
  p_limit integer default 20,
  p_window_seconds integer default 60
)
returns table (allowed boolean, current_count integer, reset_at timestamptz)
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_now timestamptz := now();
  v_row public.rate_limits%rowtype;
begin
  insert into public.rate_limits as rl (key, window_start, hit_count)
  values (p_key, v_now, 1)
  on conflict (key) do update
    set hit_count = case
      when rl.window_start + make_interval(secs => p_window_seconds) <= v_now then 1
      else rl.hit_count + 1
    end,
    window_start = case
      when rl.window_start + make_interval(secs => p_window_seconds) <= v_now then v_now
      else rl.window_start
    end
  returning * into v_row;

  return query select
    (v_row.hit_count <= p_limit),
    v_row.hit_count,
    (v_row.window_start + make_interval(secs => p_window_seconds));
end;
$$;

revoke execute on function public.consume_rate_limit(text, integer, integer) from public, anon, authenticated;
grant execute on function public.consume_rate_limit(text, integer, integer) to service_role;

-- Public Read-Only View (Bebas PII)
-- Catatan: View ini sengaja berjalan dengan hak pemilik view (bukan security_invoker)
-- karena SELECT langsung ke public.scam_reports dicabut dari role anon demi isolasi kolom PII
-- (identifier_hash, user_note, evidence_image_path). View ini hanya memproyeksikan kolom publik
-- untuk baris berstatus published_indication.
create or replace view public.public_scam_reports as
select
  id,
  input_type,
  masked_identifier,
  category,
  risk_score,
  risk_level,
  public_summary,
  public_indicators,
  similar_count,
  is_demo,
  created_at
from public.scam_reports
where status = 'published_indication';

revoke all on public.public_scam_reports from public, anon, authenticated;
grant select on public.public_scam_reports to anon, authenticated;

-- RLS Strict Isolation
alter table public.profiles enable row level security;
alter table public.scam_patterns enable row level security;
alter table public.check_sessions enable row level security;
alter table public.scam_reports enable row level security;
alter table public.audit_actions enable row level security;
alter table public.rate_limits enable row level security;

revoke all on public.rate_limits from public, anon, authenticated;
revoke insert, update, delete on public.profiles from anon, authenticated;
revoke insert, update, delete on public.check_sessions from anon, authenticated;
revoke insert, update, delete on public.scam_reports from anon, authenticated;
revoke insert, update, delete on public.audit_actions from anon, authenticated;
revoke select on public.profiles from anon;
revoke select on public.check_sessions from anon;
revoke select on public.scam_reports from anon;
revoke select on public.audit_actions from anon;

create policy profiles_select_authenticated on public.profiles
  for select to authenticated
  using (id = (select auth.uid()) or (select private.is_real_moderator()));

create policy scam_patterns_public_read on public.scam_patterns
  for select to anon, authenticated
  using (true);

create policy check_sessions_select_owner on public.check_sessions
  for select to authenticated
  using (user_id = (select auth.uid()));

create policy scam_reports_select_authenticated on public.scam_reports
  for select to authenticated
  using (
    reporter_id = (select auth.uid())
    or (select private.is_real_moderator())
    or ((select private.is_demo_moderator()) and is_demo = true)
  );

create policy audit_actions_select_authenticated on public.audit_actions
  for select to authenticated
  using (
    actor_id = (select auth.uid())
    or (select private.is_real_moderator())
    or ((select private.is_demo_moderator()) and is_demo = true)
  );

-- 7. Private Storage Bucket untuk Screenshot Bukti Opt-In (<= 3 MB)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'evidence-images',
  'evidence-images',
  false,
  3145728,
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do update
set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists evidence_images_moderator_read on storage.objects;
create policy evidence_images_moderator_read on storage.objects
  for select to authenticated
  using (
    bucket_id = 'evidence-images'
    and (
      (select private.is_real_moderator())
      or ((select private.is_demo_moderator()) and name like 'demo/%')
    )
  );

drop policy if exists evidence_images_owner_read on storage.objects;
create policy evidence_images_owner_read on storage.objects
  for select to authenticated
  using (
    bucket_id = 'evidence-images'
    and (storage.foldername(name))[1] = (select auth.uid()::text)
  );
