import { db, type ClassRow } from "@/lib/server/db";
import { bad, endSession, failUpdate, isLocked, normCode, startTeacherSession, verifySecret } from "@/lib/server/auth";

// 선생님 로그인: 반 코드 + 선생님 비밀번호
export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  const code = normCode(body?.code);
  const password = typeof body?.password === "string" ? body.password : "";
  if (!/^[A-Z0-9]{4,8}$/.test(code) || !password) return bad("반 코드와 비밀번호를 적어 주세요.");

  const { data: cls, error } = await db()
    .from("classes")
    .select("id, name, code, teacher_pw_hash, failed_count, locked_until")
    .eq("code", code)
    .maybeSingle<ClassRow>();
  if (error) {
    console.error("[teacher/login] lookup failed", error.code, error.message);
    return bad("잠시 후 다시 해 주세요.", 500);
  }
  if (!cls) return bad("반 코드 또는 비밀번호가 맞지 않아요.", 401);
  if (isLocked(cls.locked_until)) return bad("여러 번 틀려서 5분 동안 잠겼어요. 잠시 후 다시 해 주세요.", 429);
  if (!verifySecret(password, cls.teacher_pw_hash)) {
    await db().from("classes").update(failUpdate(cls.failed_count)).eq("id", cls.id);
    return bad("반 코드 또는 비밀번호가 맞지 않아요.", 401);
  }
  if (cls.failed_count) await db().from("classes").update({ failed_count: 0, locked_until: null }).eq("id", cls.id);
  await startTeacherSession(cls.id);
  return Response.json({ code: cls.code, name: cls.name });
}

export async function DELETE() {
  await endSession("teacher");
  return Response.json({ ok: true });
}
