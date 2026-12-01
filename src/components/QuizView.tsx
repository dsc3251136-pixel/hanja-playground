"use client";

import type { Hanja } from "@/data/hanja";
import { groupOf, type Quiz, type QuizType } from "@/lib/hanja-utils";
import { StarIcon } from "./icons";

interface Props {
  find: (c: string) => Hanja | undefined;
  quiz: Quiz | null;
  qType: QuizType;
  rangeName: string;
  qCount: number;
  onType: (t: QuizType) => void;
  onStart: () => void;
  onPick: (opt: string) => void;
  onNextQ: () => void;
  onSetup: () => void;
  onJump: (c: string) => void;
}

const TYPES: { id: QuizType; label: string; sub: string }[] = [
  { id: "mean", label: "뜻 맞히기", sub: "한자의 뜻 고르기" },
  { id: "eum", label: "음 맞히기", sub: "한자 읽는 소리 고르기" },
  { id: "mix", label: "섞어서", sub: "뜻과 음을 번갈아" },
];

const display = { fontFamily: "var(--font-display)", fontWeight: 400 } as const;
const panel = { background: "#FFF", borderRadius: 32, padding: "32px 24px", display: "flex", flexDirection: "column", alignItems: "center", textAlign: "center" } as const;

export default function QuizView({ find, quiz, qType, rangeName, qCount, onType, onStart, onPick, onNextQ, onSetup, onJump }: Props) {
  if (!quiz) {
    return (
      <section aria-label="한자 퀴즈" style={{ ...panel, gap: 22 }}>
        <h2 style={{ ...display, margin: 0, fontSize: 44 }}>무엇을 맞혀 볼까요?</h2>
        <p style={{ margin: 0, fontSize: 22, color: "var(--sub)" }}>고른 범위({rangeName})에서 {qCount}문제가 나와요. 보기 4개 중 하나를 골라요.</p>
        <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "center", gap: 12, width: "100%" }}>
          {TYPES.map((t) => {
            const on = qType === t.id;
            return (
              <button key={t.id} type="button" aria-pressed={on} onClick={() => onType(t.id)} style={{ flex: "1 1 200px", maxWidth: 280, minHeight: 96, borderRadius: 22, border: "4px solid #2F6FD6", background: on ? "#2F6FD6" : "#FFF", color: on ? "#FFF" : "#1E4FA8", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 4, padding: 10 }}>
                <span style={{ fontSize: 28, fontWeight: 900 }}>{t.label}</span>
                <span style={{ fontSize: 18, fontWeight: 700 }}>{t.sub}</span>
              </button>
            );
          })}
        </div>
        <button type="button" onClick={onStart} style={{ minHeight: 72, padding: "0 48px", borderRadius: 999, border: 0, background: "#E0533D", color: "#FFF", fontSize: 30, fontWeight: 900 }}>퀴즈 시작!</button>
      </section>
    );
  }

  if (quiz.done) {
    const total = quiz.qs.length;
    const ratio = quiz.right / total;
    const starN = ratio >= 0.9 ? 3 : ratio >= 0.6 ? 2 : ratio >= 0.3 ? 1 : 0;
    const titles = ["다시 도전해 봐요!", "조금씩 늘고 있어요!", "아주 잘했어요!", "한자 박사예요!"];
    const wrong = [...new Set(quiz.wrong)];
    return (
      <section aria-label="퀴즈 결과" style={{ ...panel, gap: 18 }}>
        <div style={{ display: "flex", gap: 10 }} role="img" aria-label={`별 3개 중 ${starN}개`}>
          {[0, 1, 2].map((k) => (
            <StarIcon key={k} size={72} strokeWidth={1.4} fill={k < starN ? "#F5B300" : "#E3ECF5"} stroke={k < starN ? "#B07D00" : "#9DB3CC"} />
          ))}
        </div>
        <h2 style={{ ...display, margin: 0, fontSize: 48 }}>{titles[starN]}</h2>
        <p style={{ margin: 0, fontSize: 28, fontWeight: 700 }}>{total}문제 중 {quiz.right}개 맞혔어요</p>
        {wrong.length > 0 && (
          <div style={{ display: "flex", flexDirection: "column", gap: 10, alignItems: "center" }}>
            <span style={{ fontSize: 20, fontWeight: 700, color: "var(--sub)" }}>다시 볼 한자 · 누르면 카드로 가요</span>
            <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "center", gap: 10 }}>
              {wrong.map((c) => (
                <button key={c} type="button" aria-label={`${c} 카드 보기`} onClick={() => onJump(c)} style={{ width: 76, height: 76, borderRadius: 18, border: "4px solid #C2410C", background: "#FFE4D3", color: "var(--ink)", fontFamily: "var(--font-han)", fontWeight: 900, fontSize: 40, padding: 0 }}>{c}</button>
              ))}
            </div>
          </div>
        )}
        <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "center", gap: 12 }}>
          <button type="button" onClick={onStart} style={{ minHeight: 68, padding: "0 36px", borderRadius: 999, border: 0, background: "#E0533D", color: "#FFF", fontSize: 26, fontWeight: 900 }}>한 번 더!</button>
          <button type="button" onClick={onSetup} style={{ minHeight: 68, padding: "0 36px", borderRadius: 999, border: "3px solid #2F6FD6", background: "#FFF", color: "#1E4FA8", fontSize: 26, fontWeight: 900 }}>퀴즈 종류 바꾸기</button>
        </div>
      </section>
    );
  }

  const cq = quiz.qs[quiz.i];
  const hh = find(cq.c)!;
  const qg = groupOf(hh.g);
  const answered = quiz.picked !== null;
  const correct = answered && quiz.picked === cq.answer;
  const last = quiz.i + 1 >= quiz.qs.length;
  const pct = Math.round(((quiz.i + (answered ? 1 : 0)) / quiz.qs.length) * 100);

  return (
    <section aria-label="한자 퀴즈" style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", gap: 10, fontSize: 24, fontWeight: 900 }}>
        <span>{quiz.i + 1}번째 문제 / {quiz.qs.length}</span>
        <span style={{ color: "#17794F" }}>맞힌 개수 {quiz.right}</span>
      </div>
      <div role="progressbar" aria-label="퀴즈 진행" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct} style={{ height: 18, background: "#FFF", borderRadius: 999, overflow: "hidden" }}>
        <div style={{ height: "100%", width: `${pct}%`, background: "#2F6FD6", borderRadius: 999, transition: "width .3s" }} />
      </div>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 20, alignItems: "stretch" }}>
        <div style={{ flex: "1 1 280px", minWidth: 0, background: qg.soft, border: `6px solid ${qg.color}`, borderRadius: 32, display: "flex", alignItems: "center", justifyContent: "center", padding: 20 }}>
          <span lang="zh-Hant" style={{ fontFamily: "var(--font-han)", fontWeight: 900, fontSize: "clamp(150px, 22vw, 240px)", lineHeight: 1 }}>{cq.c}</span>
        </div>
        <div style={{ flex: "999 1 380px", minWidth: 0, display: "flex", flexDirection: "column", gap: 14 }}>
          <h2 style={{ ...display, margin: 0, fontSize: 38 }}>{cq.type === "mean" ? "이 한자의 뜻은 무엇일까요?" : "이 한자는 어떻게 읽을까요?"}</h2>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: 12 }}>
            {cq.opts.map((o, k) => {
              const isAns = o === cq.answer;
              const isPick = o === quiz.picked;
              return (
                <button
                  key={o}
                  type="button"
                  onClick={() => onPick(o)}
                  style={{
                    minHeight: 88, borderRadius: 22, padding: "8px 12px", color: "var(--ink)", fontSize: 32, fontWeight: 900,
                    display: "flex", alignItems: "center", justifyContent: "center", gap: 10,
                    border: `4px solid ${answered ? (isAns ? "#17794F" : isPick ? "#C2410C" : "#BFD8F2") : "#9EC2EA"}`,
                    background: answered ? (isAns ? "#D7F2E4" : isPick ? "#FFE4D3" : "#FFF") : "#FFF",
                    opacity: answered && !isAns && !isPick ? 0.55 : 1,
                  }}
                >
                  <span style={{ minWidth: 40, height: 40, borderRadius: "50%", background: "var(--ink)", color: "#FFF", fontSize: 22, display: "inline-flex", alignItems: "center", justifyContent: "center" }}>{k + 1}</span>
                  <span>{o}</span>
                  {answered && isAns && (
                    <svg aria-label="정답" role="img" width={34} height={34} viewBox="0 0 24 24" fill="none" stroke="#17794F" strokeWidth={3.5}><circle cx="12" cy="12" r="9" /></svg>
                  )}
                  {answered && isPick && !isAns && (
                    <svg aria-label="오답" role="img" width={30} height={30} viewBox="0 0 24 24" fill="none" stroke="#C2410C" strokeWidth={3.5} strokeLinecap="round"><path d="M6 6l12 12M18 6L6 18" /></svg>
                  )}
                </button>
              );
            })}
          </div>
          {answered && (
            <div style={{ background: correct ? "#D7F2E4" : "#FFE4D3", borderRadius: 22, padding: "16px 20px", display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: 12 }}>
              <div style={{ display: "flex", flexDirection: "column", gap: 2 }}>
                <span style={{ ...display, fontSize: 32, color: correct ? "#17794F" : "#B23A0A" }}>{correct ? "정답이에요! 잘했어요" : `아쉬워요! 정답은 ${cq.answer}`}</span>
                <span style={{ fontSize: 22 }}>{hh.c} · {hh.full}{hh.word ? ` (${hh.word} ${hh.wordRead})` : ""}</span>
              </div>
              <button type="button" onClick={onNextQ} style={{ minHeight: 64, padding: "0 32px", borderRadius: 999, border: 0, background: "#2F6FD6", color: "#FFF", fontSize: 24, fontWeight: 900 }}>{last ? "결과 보기" : "다음 문제"}</button>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
