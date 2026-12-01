"use client";

import { useState } from "react";

export interface Me {
  className: string;
  number: number;
}

interface Props {
  onLogin: (r: { me: Me; learned: Record<string, boolean>; best: { right: number; total: number } | null; created: boolean }) => void;
  onClose: () => void;
}

const field = { minHeight: 56, borderRadius: 16, border: "3px solid #9DB3CC", padding: "0 16px", fontSize: 24, fontWeight: 700, color: "var(--ink)", background: "#FFF", width: "100%", boxSizing: "border-box" } as const;
const label = { display: "flex", flexDirection: "column", gap: 6, fontSize: 20, fontWeight: 700, color: "var(--sub)", flex: "1 1 160px" } as const;

export default function StudentLogin({ onLogin, onClose }: Props) {
  const [code, setCode] = useState("");
  const [number, setNumber] = useState("");
  const [pin, setPin] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setErr("");
    try {
      const r = await fetch("/api/student/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code, number: Number(number), pin }),
      });
      const j = await r.json();
      if (!r.ok) setErr(j.error ?? "로그인하지 못했어요.");
      else onLogin(j);
    } catch {
      setErr("인터넷 연결을 확인해 주세요.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <section aria-label="학생 로그인" style={{ background: "#FFF", borderRadius: 24, padding: "20px 22px", display: "flex", flexDirection: "column", gap: 14, border: "4px solid #2F6FD6" }}>
      <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
        <h2 style={{ margin: 0, fontFamily: "var(--font-display)", fontWeight: 400, fontSize: 34 }}>내 기록 불러오기</h2>
        <button type="button" onClick={onClose} style={{ minHeight: 44, padding: "0 16px", borderRadius: 999, border: "3px solid #9DB3CC", background: "#FFF", color: "var(--sub)", fontSize: 18, fontWeight: 700 }}>닫기</button>
      </div>
      <p style={{ margin: 0, fontSize: 19, color: "var(--sub)" }}>
        선생님이 알려 준 반 코드와 내 번호를 적어요. 처음이면 지금 적은 비밀번호 4자리가 내 비밀번호가 돼요.
      </p>
      <form onSubmit={submit} style={{ display: "flex", flexDirection: "column", gap: 14 }}>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 12 }}>
          <label style={label}>
            반 코드
            <input value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} required maxLength={8} autoComplete="off" autoCapitalize="characters" style={{ ...field, letterSpacing: 3 }} />
          </label>
          <label style={label}>
            번호
            <input value={number} onChange={(e) => setNumber(e.target.value.replace(/\D/g, ""))} required inputMode="numeric" maxLength={2} autoComplete="off" style={field} />
          </label>
          <label style={label}>
            비밀번호 (숫자 4자리)
            <input value={pin} onChange={(e) => setPin(e.target.value.replace(/\D/g, "").slice(0, 4))} required type="password" inputMode="numeric" maxLength={4} autoComplete="off" style={{ ...field, letterSpacing: 6 }} />
          </label>
        </div>
        {err && <p role="alert" style={{ margin: 0, fontSize: 20, fontWeight: 700, color: "#B23A0A" }}>{err}</p>}
        <button type="submit" disabled={busy} style={{ minHeight: 64, borderRadius: 999, border: 0, background: busy ? "#9DB3CC" : "#2F6FD6", color: "#FFF", fontSize: 26, fontWeight: 900 }}>
          {busy ? "확인하는 중…" : "들어가기"}
        </button>
      </form>
    </section>
  );
}
