import { db, type StudentRow } from "@/lib/server/db";
import { bad, endSession, studentSession } from "@/lib/server/auth";
import { betterBest, cleanBest, cleanLearned } from "@/lib/progress";

type Me = Pick<StudentRow, "number" | "learned" | "best"> & { classes: { name: string } | null };

// 지금 로그인한 학생과 기록
export async function GET() {
  const s = await studentSession();
  if (!s) return Response.json({ me: null });
  const { data } = await db()
    .from("students")
    .select("number, learned, best, classes(name)")
    .eq("id", s.sid)
    .maybeSingle<Me>();
  if (!data) {
    await endSession("student");
    return Response.json({ me: null });
  }
  return Response.json({ me: { className: data.classes?.name ?? "", number: data.number }, learned: data.learned ?? {}, best: data.best ?? null });
}

// 기록 저장: 외운 한자는 보낸 그대로, 최고 점수는 더 좋은 쪽을 남겨요
export async function PUT(req: Request) {
  const s = await studentSession();
  if (!s) return bad("로그인이 필요해요.", 401);
  const body = await req.json().catch(() => null);
  const learned = cleanLearned(body?.learned);
  const best = cleanBest(body?.best);
  if (!learned || best === undefined) return bad("기록 형식이 맞지 않아요.");

  const { data: cur } = await db().from("students").select("best").eq("id", s.sid).maybeSingle<Pick<StudentRow, "best">>();
  if (!cur) return bad("로그인이 필요해요.", 401);
  const nextBest = betterBest(best, cur.best ?? null);
  const { error } = await db()
    .from("students")
    .update({ learned, best: nextBest, updated_at: new Date().toISOString() })
    .eq("id", s.sid);
  if (error) return bad("저장하지 못했어요.", 500);
  return Response.json({ ok: true, best: nextBest });
}

// 로그아웃
export async function DELETE() {
  await endSession("student");
  return Response.json({ ok: true });
}
