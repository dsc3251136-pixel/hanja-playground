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
- DB 마이그레이션은 Supabase CLI 로그인 대신 `.env.local`의 `POSTGRES_URL_NON_POOLING`으로: `npx supabase db push --db-url "<그 값>"`

## 사용자
- 설명은 한국어로 쉽게. 로그인 등 본인만 할 수 있는 일 외에는 Claude가 처리.
