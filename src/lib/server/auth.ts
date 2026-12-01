// 서버 전용: 비밀번호 해시와 로그인 쿠키
import { createHmac, randomBytes, scryptSync, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";

// ---------- 비밀번호 ----------
export const PIN_RESET = "RESET"; // 선생님이 초기화하면 다음 로그인 때 새 비밀번호를 정해요

export function hashSecret(plain: string): string {
  const salt = randomBytes(16);
  const hash = scryptSync(plain, salt, 32);
  return `s1$${salt.toString("base64")}$${hash.toString("base64")}`;
}

export function verifySecret(plain: string, stored: string): boolean {
  const [v, s, h] = stored.split("$");
  if (v !== "s1" || !s || !h) return false;
  const expected = Buffer.from(h, "base64");
  const got = scryptSync(plain, Buffer.from(s, "base64"), expected.length);
  return timingSafeEqual(got, expected);
}

// 여러 번 틀리면 잠깐 잠가요 (4자리 비밀번호를 하나씩 맞혀 보는 것을 막아요)
export const MAX_FAILS = 5;
export const LOCK_MINUTES = 5;

export function isLocked(lockedUntil: string | null) {
  return !!lockedUntil && new Date(lockedUntil).getTime() > Date.now();
}

export function failUpdate(failedCount: number) {
  const n = failedCount + 1;
  return n >= MAX_FAILS
    ? { failed_count: 0, locked_until: new Date(Date.now() + LOCK_MINUTES * 60_000).toISOString() }
    : { failed_count: n };
}

// ---------- 로그인 쿠키 (서명된 값) ----------
type StudentSession = { role: "student"; sid: string; cid: string; exp: number };
type TeacherSession = { role: "teacher"; cid: string; exp: number };
type Session = StudentSession | TeacherSession;

const COOKIE = { student: "hp_student", teacher: "hp_teacher" } as const;
const DAYS = { student: 180, teacher: 1 } as const;

function secret() {
  const s = process.env.SESSION_SECRET;
  if (!s || s.length < 32) throw new Error("SESSION_SECRET 환경변수가 없어요.");
  return s;
}

function sign(payload: string) {
  return createHmac("sha256", secret()).update(payload).digest("base64url");
}

function encode(s: Session) {
  const p = Buffer.from(JSON.stringify(s)).toString("base64url");
  return `${p}.${sign(p)}`;
}

function decode(v: string | undefined): Session | null {
  if (!v) return null;
  const [p, sig] = v.split(".");
  if (!p || !sig) return null;
  const a = Buffer.from(sig);
  const b = Buffer.from(sign(p));
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  try {
    const s = JSON.parse(Buffer.from(p, "base64url").toString()) as Session;
    return s.exp > Date.now() ? s : null;
  } catch {
    return null;
  }
}

async function setCookie(role: "student" | "teacher", value: string) {
  (await cookies()).set(COOKIE[role], value, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: DAYS[role] * 86400,
  });
}

export async function startStudentSession(sid: string, cid: string) {
  await setCookie("student", encode({ role: "student", sid, cid, exp: Date.now() + DAYS.student * 86400_000 }));
}

export async function startTeacherSession(cid: string) {
  await setCookie("teacher", encode({ role: "teacher", cid, exp: Date.now() + DAYS.teacher * 86400_000 }));
}

export async function studentSession(): Promise<StudentSession | null> {
  const s = decode((await cookies()).get(COOKIE.student)?.value);
  return s?.role === "student" ? s : null;
}

export async function teacherSession(): Promise<TeacherSession | null> {
  const s = decode((await cookies()).get(COOKIE.teacher)?.value);
  return s?.role === "teacher" ? s : null;
}

export async function endSession(role: "student" | "teacher") {
  (await cookies()).delete(COOKIE[role]);
}

// ---------- 입력 검사 ----------
export function normCode(v: unknown) {
  return typeof v === "string" ? v.trim().toUpperCase() : "";
}

export function bad(message: string, status = 400) {
  return Response.json({ error: message }, { status });
}
