"use client";

import type { Group, Hanja } from "@/data/hanja";
import { speak } from "@/lib/sound";
import { ArrowIcon, SpeakerIcon } from "./icons";

interface Props {
  h: Hanja;
  gr: Group;
  posLabel: string;
  hide: boolean;
  learned: boolean;
  onPrev: () => void;
  onNext: () => void;
  onToggleHide: () => void;
  onToggleLearn: () => void;
}

const han = { fontFamily: "var(--font-han)", fontWeight: 900 } as const;
const display = { fontFamily: "var(--font-display)", fontWeight: 400 } as const;

export function sayHanja(h: Hanja) {
  speak(h.full.replace(/\s*·\s*/g, ", "));
}

export default function CardView({ h, gr, posLabel, hide, learned, onPrev, onNext, onToggleHide, onToggleLearn }: Props) {
  return (
    <section aria-label="한자 카드" style={{ display: "flex", flexDirection: "column", gap: 20 }}>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 20, alignItems: "stretch" }}>
        <div style={{ flex: "1 1 300px", minWidth: 0, background: "#FFF", borderRadius: 32, border: `6px solid ${gr.color}`, display: "flex", flexDirection: "column", overflow: "hidden" }}>
          <div style={{ background: gr.color, color: "#FFF", padding: "10px 22px", display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: 20, fontWeight: 700 }}>
            <span>{gr.name}</span>
            <span>{posLabel}</span>
          </div>
          <div style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center", padding: 16, background: gr.soft, minHeight: 300 }}>
            <button type="button" onClick={() => sayHanja(h)} aria-label={`${h.c} 훈과 음 듣기`} style={{ border: 0, background: "transparent", padding: "8px 16px", display: "flex", flexDirection: "column", alignItems: "center", gap: 10, color: "var(--ink)" }}>
              <span lang="zh-Hant" style={{ ...han, fontSize: "clamp(160px, 24vw, 260px)", lineHeight: 1 }}>{h.c}</span>
              <span style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 19, fontWeight: 700, color: "var(--sub)", background: "#FFF", borderRadius: 999, padding: "6px 14px" }}>
                <SpeakerIcon size={22} />
                눌러서 듣기
              </span>
            </button>
          </div>
        </div>

        <div style={{ flex: "999 1 380px", minWidth: 0, background: "#FFF", borderRadius: 32, padding: 28, boxSizing: "border-box", display: "flex", flexDirection: "column", gap: 18 }}>
          {hide ? (
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              <span style={{ fontSize: 20, fontWeight: 700, color: "var(--sub)" }}>훈과 음</span>
              <span style={{ ...display, fontSize: 64, lineHeight: 1.15, color: "#9DB3CC" }}>무엇일까요?</span>
              <span style={{ fontSize: 22, color: "var(--sub)" }}>소리 내어 말해 보고 ‘뜻·음 보기’를 눌러요</span>
            </div>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
              <span style={{ fontSize: 20, fontWeight: 700, color: "var(--sub)" }}>훈과 음</span>
              <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "8px 16px" }}>
                <span style={{ ...display, fontSize: 64, lineHeight: 1.15, color: gr.color }}>{h.full}</span>
                <button type="button" onClick={() => sayHanja(h)} aria-label="훈과 음 읽어 주기" style={{ width: 60, height: 60, borderRadius: "50%", border: `3px solid ${gr.color}`, background: gr.soft, color: gr.color, display: "flex", alignItems: "center", justifyContent: "center", padding: 0 }}>
                  <SpeakerIcon size={30} />
                </button>
              </div>
              <span style={{ fontSize: 24, color: "var(--sub)" }}>
                뜻: <b style={{ color: "var(--ink)" }}>{h.mean}</b>
              </span>
            </div>
          )}

          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))", gap: 12 }}>
            <div style={{ background: "#F1F7FD", borderRadius: 18, padding: "14px 18px", display: "flex", flexDirection: "column", gap: 2 }}>
              <span style={{ fontSize: 18, fontWeight: 700, color: "var(--sub)" }}>부수</span>
              <span style={{ fontSize: 30, fontWeight: 900 }}>
                <span lang="zh-Hant" style={{ fontFamily: "var(--font-han)" }}>{h.bu}</span>{" "}
                <span style={{ fontSize: 20, fontWeight: 700, color: "var(--sub)" }}>{h.buName}</span>
              </span>
            </div>
            <div style={{ background: "#F1F7FD", borderRadius: 18, padding: "14px 18px", display: "flex", flexDirection: "column", gap: 2 }}>
              <span style={{ fontSize: 18, fontWeight: 700, color: "var(--sub)" }}>총 획수</span>
              <span style={{ fontSize: 30, fontWeight: 900 }}>{h.strokes}획</span>
            </div>
          </div>

          {h.word && (
          <div style={{ background: gr.soft, borderRadius: 22, padding: "18px 20px", display: "flex", flexDirection: "column", gap: 6 }}>
            <span style={{ fontSize: 18, fontWeight: 700, color: "var(--sub)" }}>이렇게 쓰여요</span>
            <div style={{ display: "flex", flexWrap: "wrap", alignItems: "baseline", gap: "6px 16px" }}>
              <span lang="zh-Hant" style={{ ...han, fontSize: 44 }}>{h.word}</span>
              <span style={{ fontSize: 32, fontWeight: 900, color: gr.color }}>{hide ? "? ? ?" : h.wordRead}</span>
              <button type="button" onClick={() => speak(`${h.wordRead}. ${h.wordMean}`)} aria-label="예시 단어 읽어 주기" style={{ width: 48, height: 48, borderRadius: "50%", border: `3px solid ${gr.color}`, background: "#FFF", color: gr.color, display: "flex", alignItems: "center", justifyContent: "center", padding: 0, alignSelf: "center" }}>
                <SpeakerIcon />
              </button>
            </div>
            <span style={{ fontSize: 22 }}>{hide ? "읽는 법과 뜻을 맞혀 봐요" : h.wordMean}</span>
          </div>
          )}
        </div>
      </div>

      <div style={{ display: "flex", flexWrap: "wrap", gap: 12 }}>
        <button type="button" onClick={onPrev} style={{ flex: "1 1 140px", minHeight: 64, borderRadius: 20, border: "3px solid #2F6FD6", background: "#FFF", color: "#1E4FA8", fontSize: 24, fontWeight: 900, display: "flex", alignItems: "center", justifyContent: "center", gap: 8 }}>
          <ArrowIcon dir="left" />
          이전
        </button>
        <button type="button" onClick={onToggleHide} style={{ flex: "1 1 200px", minHeight: 64, borderRadius: 20, border: "3px solid #A16207", background: "#FBEFC9", color: "#6B4104", fontSize: 24, fontWeight: 900 }}>
          {hide ? "뜻·음 보기" : "뜻·음 가리기"}
        </button>
        <button type="button" onClick={onToggleLearn} aria-pressed={learned} style={{ flex: "1 1 200px", minHeight: 64, borderRadius: 20, border: "3px solid #17794F", background: learned ? "#17794F" : "#FFF", color: learned ? "#FFF" : "#17794F", fontSize: 24, fontWeight: 900 }}>
          {learned ? "외웠어요 ✓" : "외웠어요"}
        </button>
        <button type="button" onClick={onNext} style={{ flex: "1 1 140px", minHeight: 64, borderRadius: 20, border: "3px solid #2F6FD6", background: "#2F6FD6", color: "#FFF", fontSize: 24, fontWeight: 900, display: "flex", alignItems: "center", justifyContent: "center", gap: 8 }}>
          다음
          <ArrowIcon dir="right" />
        </button>
      </div>
    </section>
  );
}
