@AGENTS.md

# 한자 놀이터 (hanja-playground)

한자 학습 웹앱 (8급~5급 500자). 참고용 프로토타입: `../한자 놀이터 – 한자 놀이터 · 8급~5급 500자.html`

## 스택
- Next.js (App Router, TypeScript, Tailwind) — `src/app`
- Supabase — 클라이언트 `src/lib/supabase/client.ts`, 마이그레이션 `supabase/migrations`
- 배포: GitHub `main` 푸시 → Vercel 자동 배포

## 명령어
- 개발 서버: `npm run dev`
- 빌드 확인: `npm run build`
- DB 마이그레이션 새로 만들기: `npx supabase migration new <이름>` → 원격 반영: `npx supabase db push`
- 환경변수: `.env.local` (커밋 금지), 예시는 `.env.example`. Vercel 쪽은 `vercel env add`

## 이 PC 환경 주의사항 (학교망 · 한글 PC 이름)
- 학교망에서 `api.github.com`이 막혀 있어 `gh` CLI는 쓸 수 없음. git push는 github.com HTTPS로 정상 동작 (자격 증명은 Windows 자격 증명 관리자에 저장됨). 저장소: https://github.com/dsc3251136-pixel/hanja-playground
- PC 이름이 한글이라 Vercel CLI 실행 전 반드시: `$env:NODE_OPTIONS='--require ./scripts/ascii-hostname.cjs'`
- Supabase는 Vercel 통합으로 연결됨 (환경변수는 Vercel이 관리, Production 환경에만 있음). 로컬로 받기: `vercel env pull .env.local --environment=production --yes` (실행 후 .gitignore 끝에 추가되는 줄은 지울 것)
- Supabase 연결 확인: `node --env-file=.env.local scripts/check-supabase.mjs`
- 민감한 값(SUPABASE_SECRET_KEY, POSTGRES_URL*, SESSION_SECRET)은 `vercel env pull`로 내려오지 않음("[SENSITIVE]"). 그래서 DB를 쓰는 기능은 로컬에서 못 돌리고 배포본에서 확인함.
- DB 마이그레이션(`supabase/migrations/*.sql`)은 Supabase 대시보드 SQL 편집기로 적용: `https://supabase.com/dashboard/project/<SUPABASE_PROJECT_REF>/sql/new?content=<URL 인코딩한 SQL>` 열고 Run.

## 로그인·기록 저장 구조
- 학생: 반 코드 + 번호 + 숫자 4자리 (`/api/student/login`, `/api/student/me`). 처음 들어온 번호는 그 비밀번호로 자동 등록.
- 선생님: `/teacher` 에서 반 만들기·로그인·학생 기록 보기·학생 비밀번호 초기화 (`/api/teacher/*`).
- 테이블 `classes`, `students` 는 RLS 켜고 정책 없음 → 브라우저에서 직접 접근 불가, 서버(SUPABASE_SECRET_KEY)만 접근.
- 로그인 쿠키는 `SESSION_SECRET`으로 서명(HMAC). 비밀번호는 scrypt 해시, 5번 틀리면 5분 잠금.
- 로그인 안 하면 localStorage(`hanja-playground-v1`)에만 저장. 로그인 시 기기 기록을 계정으로 합치고 기기 쪽은 비움.

## 사용자
- 설명은 한국어로 쉽게. 로그인 등 본인만 할 수 있는 일 외에는 Claude가 처리.
