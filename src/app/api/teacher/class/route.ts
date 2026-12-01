import { randomInt } from "node:crypto";
import { db } from "@/lib/server/db";
import { bad, hashSecret, startTeacherSession } from "@/lib/server/auth";

// 헷갈리는 글자(0/O, 1/I/L)는 빼요
const ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";

function makeCode() {
  let s = "";
  for (let i = 0; i < 6; i++) s += ALPHABET[randomInt(ALPHABET.length)];
  return s;
}

// 선생님: 새 반 만들기 → 반 코드를 돌려줘요
export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  const name = typeof body?.name === "string" ? body.name.trim() : "";
  const password = typeof body?.password === "string" ? body.password : "";
  if (!name || name.length > 30) return bad("반 이름을 1~30자로 적어 주세요.");
  if (password.length < 6 || password.length > 100) return bad("선생님 비밀번호는 6자 이상으로 정해 주세요.");

  const pw = hashSecret(password);
  for (let tries = 0; tries < 5; tries++) {
    const code = makeCode();
    const { data, error } = await db().from("classes").insert({ code, name, teacher_pw_hash: pw }).select("id, code, name").single();
    if (!error && data) {
      await startTeacherSession(data.id);
      return Response.json({ code: data.code, name: data.name });
    }
    if (error && error.code !== "23505") {
      console.error("[teacher/class] insert failed", error.code, error.message);
      return bad("반을 만들지 못했어요. 잠시 후 다시 해 주세요.", 500);
    }
  }
  return bad("반을 만들지 못했어요. 다시 해 주세요.", 500);
}
