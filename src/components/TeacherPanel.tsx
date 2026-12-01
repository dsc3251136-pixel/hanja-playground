"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";

interface StudentInfo {
  number: number;
  learnedCount: number;
  best: { right: number; total: number } | null;
  updatedAt: string;
  pinReset: boolean;
}

const card = { background: "#FFF", borderRadius: 24, padding: "22px 22px", display: "flex", flexDirection: "column", gap: 14 } as const;
const field = { minHeight: 52, borderRadius: 14, border: "3px solid #9DB3CC", padding: "0 14px", fontSize: 20, fontWeight: 700, color: "var(--ink)", background: "#FFF", width: "100%", boxSizing: "border-box" } as const;
const label = { display: "flex", flexDirection: "column", gap: 6, fontSize: 18, fontWeight: 700, color: "var(--sub)", flex: "1 1 200px" } as const;
const primary = { minHeight: 56, borderRadius: 999, border: 0, background: "#2F6FD6", color: "#FFF", fontSize: 22, fontWeight: 900, padding: "0 28px" } as const;
const h2 = { margin: 0, fontFamily: "var(--font-display)", fontWeight: 400, fontSize: 32 } as const;

async function call(url: string, init?: RequestInit) {
  const r = await fetch(url, { headers: { "Content-Type": "application/json" }, ...init });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.error ?? "잠시 후 다시 해 주세요.");
  return j;
}

function fmt(iso: string) {
  try {
    return new Date(iso).toLocaleString("ko-KR", { month: "numeric", day: "numeric", hour: "2-digit", minute: "2-digit" });
  } catch {
    return "";
  }
}

export default function TeacherPanel() {
  const [cls, setCls] = useState<{ code: string; name: string } | null>(null);
  const [students, setStudents] = useState<StudentInfo[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [err, setErr] = useState("");
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);

  const refresh = useCallback(async () => {
    try {
      const j = await call("/api/teacher/students");
      setCls(j.cls);
      setStudents(j.students ?? []);
    } catch (e) {
      setErr((e as Error).message);
    } finally {
      setLoaded(true);
    }
  }, []);

  useEffect(() => {
    let alive = true;
    call("/api/teacher/students")
      .then((j) => { if (alive) { setCls(j.cls); setStudents(j.students ?? []); } })
      .catch((e: Error) => { if (alive) setErr(e.message); })
      .finally(() => { if (alive) setLoaded(true); });
    return () => { alive = false; };
  }, []);

  const run = async (fn: () => Promise<void>) => {
    setBusy(true);
    setErr("");
    setMsg("");
    try { await fn(); } catch (e) { setErr((e as Error).message); } finally { setBusy(false); }
  };

  const create = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    run(async () => {
      const j = await call("/api/teacher/class", { method: "POST", body: JSON.stringify({ name: f.get("name"), password: f.get("password") }) });
      setMsg(`반을 만들었어요. 학생들에게 반 코드 ${j.code} 를 알려 주세요.`);
      await refresh();
    });
  };

  const login = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    run(async () => {
      await call("/api/teacher/login", { method: "POST", body: JSON.stringify({ code: f.get("code"), password: f.get("password") }) });
      await refresh();
    });
  };

  const logout = () => run(async () => {
    await call("/api/teacher/login", { method: "DELETE" });
    setCls(null);
    setStudents([]);
  });

  const reset = (n: number) => {
    if (!window.confirm(`${n}번 학생의 비밀번호를 초기화할까요? 기록은 그대로 남고, 학생이 다음에 들어올 때 새 비밀번호를 정해요.`)) return;
    run(async () => {
      await call("/api/teacher/students", { method: "PATCH", body: JSON.stringify({ number: n }) });
      setMsg(`${n}번 비밀번호를 초기화했어요.`);
      await refresh();
    });
  };

  return (
    <main style={{ minHeight: "100vh", boxSizing: "border-box", padding: "24px 16px 56px" }}>
      <div style={{ maxWidth: 960, margin: "0 auto", display: "flex", flexDirection: "column", gap: 20 }}>
        <header style={{ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: 12 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
            <div aria-hidden="true" style={{ width: 56, height: 56, borderRadius: 16, background: "#E0533D", color: "#FFF", display: "flex", alignItems: "center", justifyContent: "center", fontFamily: "var(--font-han)", fontWeight: 900, fontSize: 36, transform: "rotate(-6deg)" }}>字</div>
            <h1 style={{ margin: 0, fontFamily: "var(--font-display)", fontWeight: 400, fontSize: 40 }}>선생님 · 한자 놀이터</h1>
          </div>
          <Link href="/" style={{ fontSize: 20, fontWeight: 700 }}>학생 화면으로</Link>
        </header>

        {err && <p role="alert" style={{ margin: 0, background: "#FFE4D3", color: "#B23A0A", borderRadius: 16, padding: "12px 18px", fontSize: 20, fontWeight: 700 }}>{err}</p>}
        {msg && <p role="status" style={{ margin: 0, background: "#D7F2E4", color: "#17794F", borderRadius: 16, padding: "12px 18px", fontSize: 20, fontWeight: 700 }}>{msg}</p>}

        {!loaded ? (
          <p style={{ fontSize: 20 }}>불러오는 중…</p>
        ) : cls ? (
          <section aria-label="우리 반 기록" style={card}>
            <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", gap: 12 }}>
              <div>
                <h2 style={h2}>{cls.name}</h2>
                <p style={{ margin: "4px 0 0", fontSize: 20, color: "var(--sub)" }}>
                  반 코드 <b style={{ fontSize: 28, letterSpacing: 3, color: "var(--ink)" }}>{cls.code}</b> · 학생 {students.length}명
                </p>
              </div>
              <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
                <button type="button" onClick={() => run(refresh)} disabled={busy} style={{ ...primary, background: "#FFF", color: "#1E4FA8", border: "3px solid #2F6FD6" }}>새로고침</button>
                <button type="button" onClick={logout} disabled={busy} style={{ ...primary, background: "#FFF", color: "var(--sub)", border: "3px solid #9DB3CC" }}>로그아웃</button>
              </div>
            </div>
            <p style={{ margin: 0, fontSize: 18, color: "var(--sub)" }}>학생은 첫 화면의 ‘로그인’에서 반 코드, 번호, 비밀번호 4자리로 들어와요. 처음 들어올 때 적은 비밀번호가 그 학생의 비밀번호가 돼요.</p>
            {students.length === 0 ? (
              <p style={{ margin: 0, fontSize: 20 }}>아직 들어온 학생이 없어요.</p>
            ) : (
              <div style={{ overflowX: "auto" }}>
                <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 20, minWidth: 520 }}>
                  <thead>
                    <tr style={{ textAlign: "left", color: "var(--sub)", fontSize: 17 }}>
                      <th style={{ padding: "8px 10px" }}>번호</th>
                      <th style={{ padding: "8px 10px" }}>외운 한자</th>
                      <th style={{ padding: "8px 10px" }}>퀴즈 최고</th>
                      <th style={{ padding: "8px 10px" }}>마지막 저장</th>
                      <th style={{ padding: "8px 10px" }}>비밀번호</th>
                    </tr>
                  </thead>
                  <tbody>
                    {students.map((s) => (
                      <tr key={s.number} style={{ borderTop: "2px solid #E3ECF5" }}>
                        <td style={{ padding: "10px", fontWeight: 900 }}>{s.number}번</td>
                        <td style={{ padding: "10px" }}>{s.learnedCount}자</td>
                        <td style={{ padding: "10px" }}>{s.best ? `${s.best.right} / ${s.best.total}` : "-"}</td>
                        <td style={{ padding: "10px", fontSize: 17, color: "var(--sub)" }}>{fmt(s.updatedAt)}</td>
                        <td style={{ padding: "10px" }}>
                          {s.pinReset ? (
                            <span style={{ fontSize: 17, color: "#A16207", fontWeight: 700 }}>초기화됨</span>
                          ) : (
                            <button type="button" onClick={() => reset(s.number)} disabled={busy} style={{ minHeight: 44, padding: "0 14px", borderRadius: 999, border: "2px solid #A16207", background: "#FBEFC9", color: "#6B4104", fontSize: 17, fontWeight: 700 }}>초기화</button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        ) : (
          <div style={{ display: "flex", flexWrap: "wrap", gap: 20 }}>
            <section aria-label="우리 반 들어가기" style={{ ...card, flex: "1 1 380px" }}>
              <h2 style={h2}>우리 반 들어가기</h2>
              <form onSubmit={login} style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                <label style={label}>반 코드<input name="code" required maxLength={8} autoComplete="off" style={{ ...field, textTransform: "uppercase", letterSpacing: 3 }} /></label>
                <label style={label}>선생님 비밀번호<input name="password" type="password" required autoComplete="current-password" style={field} /></label>
                <button type="submit" disabled={busy} style={primary}>들어가기</button>
              </form>
            </section>
            <section aria-label="새 반 만들기" style={{ ...card, flex: "1 1 380px" }}>
              <h2 style={h2}>새 반 만들기</h2>
              <form onSubmit={create} style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                <label style={label}>반 이름<input name="name" required maxLength={30} placeholder="예: 3학년 2반" style={field} /></label>
                <label style={label}>선생님 비밀번호 (6자 이상)<input name="password" type="password" required minLength={6} autoComplete="new-password" style={field} /></label>
                <button type="submit" disabled={busy} style={{ ...primary, background: "#17794F" }}>반 만들기</button>
              </form>
              <p style={{ margin: 0, fontSize: 17, color: "var(--sub)" }}>반을 만들면 반 코드가 나와요. 반 코드와 비밀번호로 언제든 다시 들어올 수 있어요.</p>
            </section>
          </div>
        )}
      </div>
    </main>
  );
}
