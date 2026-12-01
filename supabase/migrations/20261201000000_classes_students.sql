-- 반(클래스)과 학생 기록
-- 모든 접근은 Next.js 서버(비밀 키)를 거쳐요. 브라우저에서 바로 읽고 쓰지 못하게 RLS를 켜고 정책은 두지 않아요.

create table if not exists public.classes (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,                 -- 학생이 입력하는 반 코드 (예: K7M3QP)
  name text not null,                        -- 반 이름 (예: 3학년 2반)
  teacher_pw_hash text not null,             -- 선생님 비밀번호 (scrypt)
  failed_count int not null default 0,       -- 선생님 비밀번호 틀린 횟수
  locked_until timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.students (
  id uuid primary key default gen_random_uuid(),
  class_id uuid not null references public.classes(id) on delete cascade,
  number int not null check (number between 1 and 99),
  pin_hash text not null,                    -- 학생 4자리 비밀번호 (scrypt)
  learned jsonb not null default '{}'::jsonb, -- { "一": true, ... }
  best jsonb,                                -- { "right": 8, "total": 10 }
  failed_count int not null default 0,       -- 비밀번호 틀린 횟수
  locked_until timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (class_id, number)
);

alter table public.classes enable row level security;
alter table public.students enable row level security;

revoke all on public.classes from anon, authenticated;
revoke all on public.students from anon, authenticated;

-- 서버(비밀 키 = service_role)는 읽고 쓸 수 있어야 해요 (새 Supabase 프로젝트는 자동으로 주지 않아요)
grant select, insert, update, delete on table public.classes, public.students to service_role;
