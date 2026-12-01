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

## 사용자
- 설명은 한국어로 쉽게. 로그인 등 본인만 할 수 있는 일 외에는 Claude가 처리.
