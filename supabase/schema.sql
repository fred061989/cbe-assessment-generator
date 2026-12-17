-- Run this once in Supabase: Dashboard → SQL Editor → New query → paste → Run.
-- All access goes through the Next.js API routes using the service-role key,
-- so Row Level Security is ON with no public policies (nobody can read tables directly).

create table if not exists public.assessments (
  id           text primary key,                 -- short id used in links, e.g. /?take=k3f9q2xa
  owner_key    text not null,                    -- secret that lets an anonymous teacher edit / see results
  user_id      uuid references auth.users(id) on delete set null,
  title        text,
  config       jsonb not null default '{}'::jsonb,
  header       jsonb not null default '{}'::jsonb,
  paper        jsonb not null default '{}'::jsonb,
  is_online    boolean not null default false,
  show_score   boolean not null default true,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);
create index if not exists assessments_user_idx on public.assessments (user_id, created_at desc);

create table if not exists public.submissions (
  id             uuid primary key default gen_random_uuid(),
  assessment_id  text not null references public.assessments(id) on delete cascade,
  learner_name   text not null,
  adm_no         text,
  answers        jsonb not null default '{}'::jsonb,
  marks          jsonb not null default '{}'::jsonb,
  score          numeric not null default 0,
  total          numeric not null default 0,
  created_at     timestamptz not null default now()
);
create index if not exists submissions_assessment_idx on public.submissions (assessment_id, created_at desc);

-- Simple free-tier abuse protection: one row per paper generated.
create table if not exists public.generation_log (
  id         bigserial primary key,
  ip_hash    text not null,
  user_id    uuid,
  created_at timestamptz not null default now()
);
create index if not exists generation_log_ip_idx on public.generation_log (ip_hash, created_at desc);

alter table public.assessments    enable row level security;
alter table public.submissions    enable row level security;
alter table public.generation_log enable row level security;

-- Public bucket for images teachers attach to questions (uploads go through /api/upload).
insert into storage.buckets (id, name, public)
values ('figures', 'figures', true)
on conflict (id) do nothing;

-- Private bucket for learners' drawing answers in online tests (drawn on screen or a photo).
-- Only the server reads it; teachers get links that expire. Pictures are deleted after 60 days
-- by /api/cleanup. The app also creates this bucket itself the first time it is needed.
insert into storage.buckets (id, name, public)
values ('answers', 'answers', false)
on conflict (id) do nothing;

-- The question library (lib/library.js): checked questions from earlier papers, used again in new papers.
-- Only questions set from the curriculum are saved (never from a teacher's notes or past paper).
-- unit: { questions: [...], passage?: { kind, text } } — a story is saved whole with its questions.
create table if not exists public.question_bank (
  id          uuid primary key default gen_random_uuid(),
  area        text not null,
  grade       text not null,
  lang        text not null default '',
  kind        text not null,               -- mcq or structured
  marks       int  not null,
  part        text not null default '',    -- '' or grammar, comprehension, puzzle
  story       boolean not null default false,
  strand      text not null default '',
  sub_strand  text not null default '',
  difficulty  text not null default '',
  n           int  not null default 1,     -- number of questions in the unit
  unit        jsonb not null,
  fp          text not null,               -- its words, to skip near-copies
  fp_hash     text not null,
  uses        int  not null default 0,
  bad         int  not null default 0,     -- times teachers remade it; not used again after 2
  created_at  timestamptz not null default now(),
  unique (area, grade, kind, fp_hash)
);
create index if not exists question_bank_pick_idx on public.question_bank (area, grade, kind, marks, part, lang, uses);

-- Which library questions each signed-in teacher has had, so they never get one twice.
-- Nothing is stored for teachers who are not signed in.
create table if not exists public.bank_served (
  user_id  uuid not null references auth.users (id) on delete cascade,
  bank_id  uuid not null references public.question_bank (id) on delete cascade,
  at       timestamptz not null default now(),
  primary key (user_id, bank_id)
);

alter table public.question_bank enable row level security;
alter table public.bank_served   enable row level security;

-- Free papers per year per device (lib/server.js): a hash of a random code kept in a cookie.
alter table public.generation_log add column if not exists device text;
create index if not exists generation_log_device_idx on public.generation_log (device, created_at desc);
create index if not exists generation_log_user_idx on public.generation_log (user_id, created_at desc);
alter table public.generation_log add column if not exists kind text not null default 'paper'; -- paper or question (one remade)
create index if not exists generation_log_kind_idx on public.generation_log (ip_hash, kind, created_at desc);

-- Free sample questions (lib/library.js samplesFor): shown before a teacher pays, never put into papers.
alter table public.question_bank add column if not exists sample boolean not null default false;

-- Sample papers (lib/library.js): one whole paper per class and paper type, shown free and read only before a
-- teacher pays. The first paper the owner sets from the curriculum for that class becomes its sample.
create table if not exists public.sample_papers (
  id          uuid primary key default gen_random_uuid(),
  area        text not null,
  grade       text not null,
  lang        text not null default '',
  paper_key   text not null,               -- the full paper (e.g. 903) or 'own'
  config      jsonb not null,
  paper       jsonb not null,
  created_at  timestamptz not null default now(),
  unique (area, grade, lang, paper_key)
);
alter table public.sample_papers enable row level security;

-- M-Pesa payments through PayHero (lib/payments.js). Only the server reads and writes this table.
-- A paid row holds `papers`; `used` goes up when a paper is set and back down if setting fails.
-- No sign-in needed: `device` is the scrambled device code (as in generation_log). `phone` keeps only the last 3 digits.
create table if not exists public.payments (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid references auth.users (id) on delete set null,
  device       text,
  phone        text not null,
  amount       int  not null,
  papers       int  not null default 1,
  used         int  not null default 0,
  status       text not null default 'pending',  -- pending, paid or failed
  reference    text,                             -- PayHero's reference, used to ask how the payment went
  checkout_id  text,
  receipt      text,                             -- the M-Pesa code
  note         text,
  created_at   timestamptz not null default now(),
  paid_at      timestamptz
);
create index if not exists payments_user_idx on public.payments (user_id, status);
create index if not exists payments_device_idx on public.payments (device, status);
alter table public.payments enable row level security;

-- What teachers report or ask to change on a question (lib/reports.js). kind: 'report' (a mistake, from the
-- marking scheme) or 'change' (Change it, in Edit). No teacher name, phone or email is kept. Only the server
-- reads and writes this table; Fredrick reads it in the Supabase table editor.
create table if not exists public.question_reports (
  id          uuid primary key default gen_random_uuid(),
  kind        text not null,
  reason      text not null default '',
  note        text not null default '',
  area        text not null default '',
  grade       text not null default '',
  sub_strand  text not null default '',
  question    jsonb,
  created_at  timestamptz not null default now()
);
create index if not exists question_reports_idx on public.question_reports (kind, created_at desc);
alter table public.question_reports enable row level security;

-- The hub, step 2 (Dec 2026): teachers share their own questions into the bank and earn points.
-- owner_id: the teacher who shared the question (empty for questions the AI wrote).
alter table public.question_bank add column if not exists owner_id uuid references auth.users (id) on delete set null;
alter table public.question_bank add column if not exists shared_at timestamptz;
create index if not exists question_bank_owner_idx on public.question_bank (owner_id);
-- One point for the sharer each time another teacher first prints (pays for) a paper with their question.
-- A paper counts once for each question (unique bank_id, paper_key).
create table if not exists public.points (
  id         bigserial primary key,
  user_id    uuid not null references auth.users (id) on delete cascade,
  bank_id    uuid not null references public.question_bank (id) on delete cascade,
  paper_key  text not null,
  created_at timestamptz not null default now(),
  unique (bank_id, paper_key)
);
create index if not exists points_user_idx on public.points (user_id);
alter table public.points enable row level security;
-- A free paper from points is a payments row: amount 0, papers 1, status 'paid', note 'points'.
