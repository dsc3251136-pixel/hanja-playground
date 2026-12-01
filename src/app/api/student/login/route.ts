import { db, type ClassRow, type StudentRow } from "@/lib/server/db";
import { PIN_RESET, bad, failUpdate, hashSecret, isLocked, normCode, startStudentSession, verifySecret } from "@/lib/server/auth";

// 학생 로그인: 반 코드 + 번호 + 4자리 비밀번호
// 그 번호로 처음 들어오면 입력한 비밀번호로 새로 만들어요.
export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  const code = normCode(body?.code);
  const number = Number(body?.number);
  const pin = typeof body?.pin === "string" ? body.pin : "";
  if (!/^[A-Z0-9]{4,8}$/.test(code)) return bad("반 코드를 확인해 주세요.");
  if (!Number.isInteger(number) || number < 1 || number > 99) return bad("번호는 1~99 사이로 적어 주세요.");
  if (!/^\d{4}$/.test(pin)) return bad("비밀번호는 숫자 4자리예요.");

  const { data: cls, error: clsErr } = await db().from("classes").select("id, name").eq("code", code).maybeSingle<Pick<ClassRow, "id" | "name">>();
  if (clsErr) {
    console.error("[student/login] class lookup failed", clsErr.code, clsErr.message);
    return bad("잠시 후 다시 해 주세요.", 500);
  }
  if (!cls) return bad("그런 반 코드가 없어요. 선생님께 반 코드를 다시 물어보세요.", 404);

  const { data: st } = await db()
    .from("students")
    .select("id, pin_hash, learned, best, failed_count, locked_until")
    .eq("class_id", cls.id)
    .eq("number", number)
    .maybeSingle<Pick<StudentRow, "id" | "pin_hash" | "learned" | "best" | "failed_count" | "locked_until">>();

  let student = st;
  let created = false;

  if (!student) {
    const { data, error } = await db()
      .from("students")
      .insert({ class_id: cls.id, number, pin_hash: hashSecret(pin) })
      .select("id, pin_hash, learned, best, failed_count, locked_until")
      .single<Pick<StudentRow, "id" | "pin_hash" | "learned" | "best" | "failed_count" | "locked_until">>();
    if (error || !data) {
      console.error("[student/login] insert failed", error?.code, error?.message);
      return bad("잠시 후 다시 해 주세요.", 500);
    }
    student = data;
    created = true;
  } else if (student.pin_hash === PIN_RESET) {
    await db().from("students").update({ pin_hash: hashSecret(pin), failed_count: 0, locked_until: null }).eq("id", student.id);
    created = true;
  } else {
    if (isLocked(student.locked_until)) return bad("비밀번호를 여러 번 틀려서 5분 동안 잠겼어요. 잠시 후 다시 해 주세요.", 429);
    if (!verifySecret(pin, student.pin_hash)) {
      await db().from("students").update(failUpdate(student.failed_count)).eq("id", student.id);
      return bad("비밀번호가 맞지 않아요. 기억나지 않으면 선생님께 초기화를 부탁하세요.", 401);
    }
    if (student.failed_count) await db().from("students").update({ failed_count: 0, locked_until: null }).eq("id", student.id);
  }

  await startStudentSession(student.id, cls.id);
  return Response.json({
    created,
    me: { className: cls.name, number },
    learned: student.learned ?? {},
    best: student.best ?? null,
  });
}
