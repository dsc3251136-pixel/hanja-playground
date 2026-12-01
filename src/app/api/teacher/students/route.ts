import { db, type ClassRow, type StudentRow } from "@/lib/server/db";
import { PIN_RESET, bad, teacherSession } from "@/lib/server/auth";

// 선생님: 우리 반 학생 기록 보기
export async function GET() {
  const s = await teacherSession();
  if (!s) return Response.json({ cls: null });
  const { data: cls } = await db().from("classes").select("code, name").eq("id", s.cid).maybeSingle<Pick<ClassRow, "code" | "name">>();
  if (!cls) return Response.json({ cls: null });
  const { data } = await db()
    .from("students")
    .select("number, learned, best, pin_hash, updated_at")
    .eq("class_id", s.cid)
    .order("number");
  const students = ((data ?? []) as Pick<StudentRow, "number" | "learned" | "best" | "pin_hash" | "updated_at">[]).map((r) => ({
    number: r.number,
    learnedCount: Object.values(r.learned ?? {}).filter(Boolean).length,
    learned: Object.keys(r.learned ?? {}),
    best: r.best,
    updatedAt: r.updated_at,
    pinReset: r.pin_hash === PIN_RESET,
  }));
  return Response.json({ cls, students });
}

// 선생님: 학생 비밀번호 초기화 (기록은 그대로, 다음 로그인 때 새 비밀번호를 정해요)
export async function PATCH(req: Request) {
  const s = await teacherSession();
  if (!s) return bad("선생님 로그인이 필요해요.", 401);
  const body = await req.json().catch(() => null);
  const number = Number(body?.number);
  if (!Number.isInteger(number)) return bad("번호를 확인해 주세요.");
  const { error } = await db()
    .from("students")
    .update({ pin_hash: PIN_RESET, failed_count: 0, locked_until: null })
    .eq("class_id", s.cid)
    .eq("number", number);
  if (error) return bad("초기화하지 못했어요.", 500);
  return Response.json({ ok: true });
}
