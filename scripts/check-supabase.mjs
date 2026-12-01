// Supabase 연결 확인: node --env-file=.env.local scripts/check-supabase.mjs
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
if (!url || !key) {
  console.error("NEXT_PUBLIC_SUPABASE_URL / NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY 가 .env.local 에 없습니다.");
  process.exit(1);
}
const res = await fetch(`${url}/auth/v1/settings`, { headers: { apikey: key } });
console.log(`Supabase ${url} -> HTTP ${res.status}`);
process.exit(res.ok ? 0 : 1);
