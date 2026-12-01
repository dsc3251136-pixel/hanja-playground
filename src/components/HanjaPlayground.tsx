"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { GROUPS, HANJA_LOW, HIGH_FROM, type GradeId, type Hanja } from "@/data/hanja";
import { gradeIndex, groupOf, highRowsToHanja, makeQuiz, rangeList, type HighRow, type Quiz, type QuizType } from "@/lib/hanja-utils";
import { playSound, type SoundKind } from "@/lib/sound";
import CardView from "./CardView";
import WriteView from "./WriteView";
import QuizView from "./QuizView";
import StudentLogin, { type Me } from "./StudentLogin";
import { CheckIcon, SpeakerIcon, StarIcon } from "./icons";
import { betterBest, isBetter, type Best, type Learned } from "@/lib/progress";

type Mode = "card" | "write" | "quiz";
type SyncState = "idle" | "saving" | "saved" | "error";

const STORE_KEY = "hanja-playground-v1";

function loadSaved(): { learned: Learned; best: Best } {
  try {
    const raw = window.localStorage.getItem(STORE_KEY);
    if (raw) {
      const o = JSON.parse(raw);
      return { learned: o.learned || {}, best: o.best || null };
    }
  } catch {}
  return { learned: {}, best: null };
}

function save(learned: Record<string, boolean>, best: Best) {
  try {
    window.localStorage.setItem(STORE_KEY, JSON.stringify({ learned, best }));
  } catch {}
}

const pill = { background: "#FFF", borderRadius: 999, padding: "10px 20px", fontSize: 20, fontWeight: 700, display: "flex", alignItems: "center", gap: 8 } as const;

export default function HanjaPlayground() {
  const [mode, setMode] = useState<Mode>("card");
  const [group, setGroup] = useState<GradeId>("8");
  const [cum, setCum] = useState(false);
  const [idx, setIdx] = useState(0);
  const [hide, setHide] = useState(false);
  const [learned, setLearned] = useState<Record<string, boolean>>({});
  const [best, setBest] = useState<Best>(null);
  const [qType, setQType] = useState<QuizType>("mean");
  const [quiz, setQuiz] = useState<Quiz | null>(null);
  const [practice, setPractice] = useState<Record<string, number>>({});
  const [sound, setSound] = useState(true);
  const [guide, setGuide] = useState(true);

  const [high, setHigh] = useState<Hanja[] | null>(null);
  const [highFail, setHighFail] = useState(false);

  // 로그인한 학생: 기록을 Supabase에 저장해요. 로그인 안 하면 이 기기에만 저장돼요.
  const [me, setMe] = useState<Me | null>(null);
  const [showLogin, setShowLogin] = useState(false);
  const [sync, setSync] = useState<SyncState>("idle");
  const [notice, setNotice] = useState("");
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // 저장된 기록은 화면이 뜬 뒤에 불러와요 (서버 렌더링과 어긋나지 않게)
  useEffect(() => {
    const s = loadSaved();
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setLearned(s.learned);
    setBest(s.best);
    let alive = true;
    fetch("/api/student/me")
      .then((r) => (r.ok ? r.json() : null))
      .then((j) => {
        if (!alive || !j?.me) return;
        setMe(j.me);
        setLearned(j.learned ?? {});
        setBest(j.best ?? null);
      })
      .catch(() => {});
    return () => { alive = false; };
  }, []);

  const pushToServer = (l: Learned, b: Best) => {
    if (saveTimer.current) clearTimeout(saveTimer.current);
    setSync("saving");
    saveTimer.current = setTimeout(async () => {
      try {
        const r = await fetch("/api/student/me", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ learned: l, best: b }) });
        if (r.status === 401) { setMe(null); setSync("error"); setNotice("로그인이 풀렸어요. 다시 들어가 주세요."); return; }
        setSync(r.ok ? "saved" : "error");
      } catch {
        setSync("error");
      }
    }, 600);
  };

  const persist = (l: Learned, b: Best) => {
    if (me) pushToServer(l, b);
    else save(l, b);
  };

  // 로그인하면 이 기기에서 쌓은 기록과 합쳐요
  const onLogin = (r: { me: Me; learned: Learned; best: Best; created: boolean }) => {
    const local = loadSaved();
    const merged: Learned = { ...r.learned, ...local.learned };
    const mb = betterBest(local.best, r.best ?? null);
    setMe(r.me);
    setLearned(merged);
    setBest(mb);
    setShowLogin(false);
    setNotice(r.created ? `${r.me.className} ${r.me.number}번, 환영해요! 비밀번호를 꼭 기억해 두세요.` : `${r.me.className} ${r.me.number}번, 다시 만나서 반가워요!`);
    if (Object.keys(merged).length !== Object.keys(r.learned).length || isBetter(local.best, r.best ?? null)) pushToServer(merged, mb);
    else setSync("saved");
    // 이 기기 기록은 내 계정으로 옮겼으니 비워요 (같은 기기를 다음 친구가 써도 섞이지 않게)
    save({}, null);
  };

  const logout = async () => {
    try { await fetch("/api/student/me", { method: "DELETE" }); } catch {}
    const s = loadSaved();
    setMe(null);
    setLearned(s.learned);
    setBest(s.best);
    setSync("idle");
    setNotice("로그아웃했어요. 지금부터는 이 기기에만 저장돼요.");
  };

  // 4급Ⅱ~1급 3,000자는 처음에 따로 불러와요
  useEffect(() => {
    let alive = true;
    fetch("/data/hanja-high.json")
      .then((r) => { if (!r.ok) throw new Error("load"); return r.json() as Promise<HighRow[]>; })
      .then((rows) => { if (alive) setHigh(highRowsToHanja(rows)); })
      .catch(() => { if (alive) setHighFail(true); });
    return () => { alive = false; };
  }, []);

  const all = useMemo(() => (high ? HANJA_LOW.concat(high) : HANJA_LOW), [high]);
  const byChar = useMemo(() => new Map(all.map((o) => [o.c, o])), [all]);
  const find = (c: string) => byChar.get(c);

  const sfx = (k: SoundKind) => { if (sound) playSound(k); };

  // 4급~1급 자료를 아직 불러오는 중이면 8급을 보여 줘요
  const list = useMemo(() => {
    const l = rangeList(all, group, cum);
    return l.length ? l : rangeList(all, "8", false);
  }, [all, group, cum]);
  const i = Math.min(idx, list.length - 1);
  const h = list[i];
  const gr = groupOf(h.g);
  const gi = gradeIndex(group);
  const learnedCount = Object.values(learned).filter(Boolean).length;
  const rangeName = cum
    ? `${gi === 0 ? "8급" : "8급~" + GROUPS[gi].name} 모두 ${list.length}자`
    : `${GROUPS[gi].name} 새 한자 ${list.length}자`;
  const posLabel = `${i + 1} / ${list.length}`;

  const pickGroup = (id: GradeId) => { setGroup(id); setIdx(0); setQuiz(null); };
  const pickScope = (v: boolean) => { setCum(v); setIdx(0); setQuiz(null); };
  const prev = () => setIdx((i - 1 + list.length) % list.length);
  const next = () => setIdx((i + 1) % list.length);

  const toggleLearn = () => {
    const nl = { ...learned };
    if (nl[h.c]) delete nl[h.c];
    else nl[h.c] = true;
    persist(nl, best);
    setLearned(nl);
  };

  const jumpTo = (c: string) => {
    const t = find(c);
    if (!t) return;
    const same = all.filter((o) => o.g === t.g);
    setMode("card");
    setGroup(t.g);
    setCum(false);
    setIdx(same.indexOf(t));
    setHide(false);
  };

  const startQuiz = () => { setMode("quiz"); setQuiz(makeQuiz(all, list, group, qType)); };

  const pickAnswer = (o: string) => {
    if (!quiz || quiz.picked !== null) return;
    const cq = quiz.qs[quiz.i];
    const ok = o === cq.answer;
    sfx(ok ? "right" : "wrong");
    setQuiz({ ...quiz, picked: o, right: quiz.right + (ok ? 1 : 0), wrong: ok ? quiz.wrong : [...quiz.wrong, cq.c] });
  };

  const nextQ = () => {
    if (!quiz) return;
    if (quiz.i + 1 >= quiz.qs.length) {
      const total = quiz.qs.length;
      const r = quiz.right / total;
      const nb = betterBest({ right: quiz.right, total }, best);
      persist(learned, nb);
      sfx(r >= 0.6 ? "finish" : "end");
      setBest(nb);
      setQuiz({ ...quiz, done: true });
    } else {
      setQuiz({ ...quiz, i: quiz.i + 1, picked: null });
    }
  };

  const tab = (m: Mode, label: string, onClick: () => void) => {
    const on = mode === m;
    return (
      <button type="button" onClick={onClick} aria-pressed={on} style={{ flex: "1 1 220px", minHeight: 64, border: "3px solid #2F6FD6", borderRadius: 20, fontSize: 26, fontWeight: 900, background: on ? "#2F6FD6" : "#FFF", color: on ? "#FFF" : "#1E4FA8" }}>
        {label}
      </button>
    );
  };

  return (
    <main style={{ minHeight: "100vh", boxSizing: "border-box", padding: "24px 16px 56px" }}>
      <div style={{ maxWidth: 1120, margin: "0 auto", display: "flex", flexDirection: "column", gap: 22 }}>
        <header style={{ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: 16 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
            <div aria-hidden="true" style={{ width: 68, height: 68, borderRadius: 20, background: "#E0533D", color: "#FFF", display: "flex", alignItems: "center", justifyContent: "center", fontFamily: "var(--font-han)", fontWeight: 900, fontSize: 44, transform: "rotate(-6deg)" }}>字</div>
            <div style={{ display: "flex", flexDirection: "column", gap: 2 }}>
              <h1 style={{ margin: 0, fontFamily: "var(--font-display)", fontWeight: 400, fontSize: 48, lineHeight: 1.1 }}>한자 놀이터</h1>
              <p style={{ margin: 0, fontSize: 20, color: "var(--sub)" }}>8급~1급 한자 3,500자 · 카드로 익히고, 따라 쓰고, 퀴즈로 확인해요</p>
            </div>
          </div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 10 }}>
            <div style={pill}><CheckIcon /> 외운 한자 {learnedCount} / {all.length}</div>
            <div style={pill}><StarIcon /> 퀴즈 최고 {best ? `${best.right} / ${best.total}` : "아직 없음"}</div>
            {me ? (
              <div style={{ ...pill, padding: "6px 8px 6px 18px" }}>
                <span>{me.className} {me.number}번</span>
                <span style={{ fontSize: 16, color: sync === "error" ? "#B23A0A" : "var(--sub)" }}>
                  {sync === "saving" ? "저장 중…" : sync === "error" ? "저장 실패" : "저장됨"}
                </span>
                <button type="button" onClick={logout} style={{ minHeight: 40, padding: "0 14px", borderRadius: 999, border: "2px solid #9DB3CC", background: "#FFF", color: "var(--sub)", fontSize: 17, fontWeight: 700 }}>로그아웃</button>
              </div>
            ) : (
              <button type="button" onClick={() => { setShowLogin(!showLogin); setNotice(""); }} aria-expanded={showLogin} style={{ minHeight: 48, border: "3px solid #2F6FD6", borderRadius: 999, padding: "6px 18px", fontSize: 20, fontWeight: 900, background: showLogin ? "#2F6FD6" : "#FFF", color: showLogin ? "#FFF" : "#1E4FA8" }}>
                로그인
              </button>
            )}
            {mode !== "card" && (
              <button
                type="button"
                aria-pressed={sound}
                onClick={() => { const on = !sound; setSound(on); if (on) setTimeout(() => playSound("right"), 0); }}
                style={{ minHeight: 48, border: "3px solid var(--ink)", borderRadius: 999, padding: "6px 18px", fontSize: 20, fontWeight: 700, background: sound ? "var(--ink)" : "#FFF", color: sound ? "#FFF" : "var(--ink)", display: "flex", alignItems: "center", gap: 8 }}
              >
                <SpeakerIcon muted={!sound} />
                {sound ? "소리 켜짐" : "소리 꺼짐"}
              </button>
            )}
          </div>
        </header>

        {showLogin && !me && <StudentLogin onLogin={onLogin} onClose={() => setShowLogin(false)} />}
        {notice && (
          <div role="status" style={{ background: "#D7F2E4", borderRadius: 18, padding: "12px 18px", fontSize: 20, fontWeight: 700, color: "#17794F", display: "flex", justifyContent: "space-between", gap: 12, alignItems: "center" }}>
            <span>{notice}</span>
            <button type="button" onClick={() => setNotice("")} aria-label="알림 닫기" style={{ minWidth: 44, minHeight: 44, borderRadius: 999, border: 0, background: "transparent", color: "#17794F", fontSize: 22, fontWeight: 900 }}>✕</button>
          </div>
        )}
        {!me && !showLogin && (
          <p style={{ margin: 0, fontSize: 17, color: "var(--sub)" }}>지금은 이 기기에만 기록이 저장돼요. ‘로그인’하면 다른 기기에서도 내 기록이 이어져요.</p>
        )}

        <nav aria-label="공부 방법" style={{ display: "flex", flexWrap: "wrap", gap: 12 }}>
          {tab("card", "한자 카드", () => setMode("card"))}
          {tab("write", "따라 쓰기", () => setMode("write"))}
          {tab("quiz", "퀴즈 풀기", () => setMode("quiz"))}
        </nav>

        <section aria-label="급수 고르기" style={{ display: "flex", flexDirection: "column", gap: 12, background: "#FFF", borderRadius: 24, padding: "16px 18px" }}>
          <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 10 }}>
            <span style={{ fontSize: 20, fontWeight: 700, color: "var(--sub)", marginRight: 4 }}>급수</span>
            {GROUPS.map((g, gi2) => {
              const on = group === g.id;
              const off = gi2 >= HIGH_FROM && !high;
              return (
                <button key={g.id} type="button" aria-pressed={on} disabled={off} onClick={() => pickGroup(g.id)} style={{ minHeight: 52, padding: "6px 20px", borderRadius: 999, fontSize: 22, fontWeight: 900, border: `3px solid ${off ? "#9DB3CC" : g.color}`, background: off ? "#EEF3F8" : on ? g.color : "#FFF", color: off ? "#556A82" : on ? "#FFF" : g.color }}>
                  {g.name}{off ? (highFail ? " (못 불러옴)" : " …") : ""}
                </button>
              );
            })}
          </div>
          <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 10 }}>
            <span style={{ fontSize: 20, fontWeight: 700, color: "var(--sub)", marginRight: 4 }}>범위</span>
            {[{ label: "이 급수 새 한자", v: false }, { label: "8급부터 모두", v: true }].map((o) => {
              const on = cum === o.v;
              return (
                <button key={o.label} type="button" aria-pressed={on} onClick={() => pickScope(o.v)} style={{ minHeight: 48, padding: "6px 18px", borderRadius: 999, fontSize: 20, fontWeight: 700, border: "3px solid var(--ink)", background: on ? "var(--ink)" : "#FFF", color: on ? "#FFF" : "var(--ink)" }}>
                  {o.label}
                </button>
              );
            })}
            <span style={{ fontSize: 20, fontWeight: 700 }}>지금: {rangeName}</span>
          </div>
        </section>

        {mode === "card" && (
          <CardView h={h} gr={gr} posLabel={posLabel} hide={hide} learned={!!learned[h.c]} onPrev={prev} onNext={next} onToggleHide={() => setHide(!hide)} onToggleLearn={toggleLearn} />
        )}

        {mode === "write" && (
          <WriteView key={h.c} h={h} gr={gr} posLabel={posLabel} sound={sound} practiceCount={practice[h.c] || 0} guide={guide} onToggleGuide={() => setGuide(!guide)} onDone={() => setPractice({ ...practice, [h.c]: (practice[h.c] || 0) + 1 })} onPrev={prev} onNext={next} />
        )}

        {mode !== "quiz" && (
          <div style={{ background: "#FFF", borderRadius: 28, padding: 20, display: "flex", flexDirection: "column", gap: 14 }}>
            <span style={{ fontSize: 20, fontWeight: 700, color: "var(--sub)" }}>한자 고르기 · 초록 점은 외운 한자</span>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(68px, 1fr))", gap: 10 }}>
              {list.map((o, k) => {
                const cg = groupOf(o.g);
                return (
                  <button key={o.c} type="button" onClick={() => setIdx(k)} aria-label={`${o.c} ${o.full}${learned[o.c] ? ", 외움" : ""}`} aria-current={k === i} style={{ position: "relative", height: 72, borderRadius: 18, border: `4px solid ${k === i ? "var(--ink)" : cg.soft}`, background: cg.soft, color: "var(--ink)", fontFamily: "var(--font-han)", fontWeight: 900, fontSize: 38, padding: 0 }}>
                    {o.c}
                    {learned[o.c] && <span aria-hidden="true" style={{ position: "absolute", top: 5, right: 5, width: 12, height: 12, borderRadius: "50%", background: "#17794F" }} />}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {mode === "quiz" && (
          <QuizView find={find} quiz={quiz} qType={qType} rangeName={rangeName} qCount={Math.min(10, list.length)} onType={setQType} onStart={startQuiz} onPick={pickAnswer} onNextQ={nextQ} onSetup={() => setQuiz(null)} onJump={jumpTo} />
        )}

        <p style={{ margin: 0, fontSize: 17 }}>
          <Link href="/teacher" style={{ fontWeight: 700 }}>선생님 페이지</Link>
          <span style={{ color: "var(--sub)" }}> · 반을 만들고 학생 기록을 볼 수 있어요</span>
        </p>
        <p style={{ margin: 0, fontSize: 15, color: "#556A82" }}>급수 자료: 한국어문회 배정한자표(rycont/hanja-grade-dataset 변환본). 4급~1급은 훈음·부수·획수를 이 자료 그대로 보여 줘요.</p>
      </div>
    </main>
  );
}
