"use client";

import { useCallback, useRef, useState } from "react";
import type { Group, Hanja } from "@/data/hanja";
import { playSound } from "@/lib/sound";

type Pt = { x: number; y: number };

interface Props {
  h: Hanja;
  gr: Group;
  posLabel: string;
  sound: boolean;
  practiceCount: number;
  guide: boolean;
  onToggleGuide: () => void;
  onDone: () => void;
  onPrev: () => void;
  onNext: () => void;
}

const BTN = { minHeight: 60, borderRadius: 18, border: "3px solid #2F6FD6", background: "#FFF", color: "#1E4FA8", fontSize: 21, fontWeight: 900 } as const;

function pen(ctx: CanvasRenderingContext2D) {
  ctx.strokeStyle = "#12263F";
  ctx.fillStyle = "#12263F";
  ctx.lineWidth = 30;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
}

// 부모에서 key={한자}로 넘겨서, 한자가 바뀌면 쓰기 칸이 새로 비워져요
export default function WriteView({ h, gr, posLabel, sound, practiceCount, guide, onToggleGuide, onDone, onPrev, onNext }: Props) {
  const cvRef = useRef<HTMLCanvasElement>(null);
  const strokes = useRef<Pt[][]>([]);
  const drawing = useRef<{ id: number; stroke: Pt[] } | null>(null);
  const [strokeNow, setStrokeNow] = useState(0);

  const sfx = useCallback((k: Parameters<typeof playSound>[0]) => { if (sound) playSound(k); }, [sound]);

  const redraw = useCallback(() => {
    const cv = cvRef.current;
    if (!cv) return;
    const ctx = cv.getContext("2d");
    if (!ctx) return;
    ctx.clearRect(0, 0, cv.width, cv.height);
    pen(ctx);
    for (const st of strokes.current) {
      if (st.length === 1) {
        ctx.beginPath();
        ctx.arc(st[0].x, st[0].y, 15, 0, Math.PI * 2);
        ctx.fill();
        continue;
      }
      ctx.beginPath();
      ctx.moveTo(st[0].x, st[0].y);
      for (let i = 1; i < st.length; i++) ctx.lineTo(st[i].x, st[i].y);
      ctx.stroke();
    }
  }, []);

  const clear = useCallback(() => {
    strokes.current = [];
    setStrokeNow(0);
    redraw();
  }, [redraw]);


  const pt = (e: React.PointerEvent<HTMLCanvasElement>): Pt => {
    const cv = e.currentTarget;
    const r = cv.getBoundingClientRect();
    return { x: ((e.clientX - r.left) * cv.width) / r.width, y: ((e.clientY - r.top) * cv.height) / r.height };
  };

  const onDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (drawing.current) return;
    try { e.currentTarget.setPointerCapture(e.pointerId); } catch {}
    e.preventDefault();
    const stroke = [pt(e)];
    drawing.current = { id: e.pointerId, stroke };
    strokes.current.push(stroke);
    redraw();
  };

  const onMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const d = drawing.current;
    if (!d || e.pointerId !== d.id) return;
    e.preventDefault();
    const p = pt(e);
    const last = d.stroke[d.stroke.length - 1];
    d.stroke.push(p);
    const ctx = e.currentTarget.getContext("2d");
    if (!ctx) return;
    pen(ctx);
    ctx.beginPath();
    ctx.moveTo(last.x, last.y);
    ctx.lineTo(p.x, p.y);
    ctx.stroke();
  };

  const onUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const d = drawing.current;
    if (!d || e.pointerId !== d.id) return;
    drawing.current = null;
    const n = strokes.current.length;
    sfx(n === h.strokes ? "right" : n === h.strokes + 1 ? "wrong" : "tick");
    setStrokeNow(n);
  };

  const state = strokeNow === 0 ? "none" : strokeNow < h.strokes ? "less" : strokeNow === h.strokes ? "ok" : "more";
  const msg = {
    none: "한 획씩 천천히 써 보세요",
    less: `${h.strokes - strokeNow}획 더 남았어요`,
    ok: "획 수가 딱 맞아요! 잘했어요",
    more: `획이 ${strokeNow - h.strokes}개 많아요. ‘한 획 지우기’로 고쳐 봐요`,
  }[state];

  return (
    <section aria-label="따라 쓰기" style={{ display: "flex", flexDirection: "column", gap: 20 }}>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 20, alignItems: "flex-start" }}>
        <div style={{ flex: "1 1 340px", maxWidth: 640, minWidth: 0, width: "100%", margin: "0 auto" }}>
          <div style={{ position: "relative", width: "100%", aspectRatio: "1 / 1", background: "#FFFDF6", border: `6px solid ${gr.color}`, borderRadius: 28, overflow: "hidden", boxSizing: "border-box" }}>
            <svg aria-hidden="true" viewBox="0 0 100 100" preserveAspectRatio="none" style={{ position: "absolute", inset: 0, width: "100%", height: "100%" }}>
              <path d="M50 0V100M0 50H100" stroke="#EE9C93" strokeWidth={0.5} strokeDasharray="2 2" fill="none" />
              <path d="M0 0L100 100M100 0L0 100" stroke="#F5C6C0" strokeWidth={0.35} strokeDasharray="1.5 2" fill="none" />
            </svg>
            {guide && (
              <div aria-hidden="true" className="guide-wrap" style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", pointerEvents: "none" }}>
                <span lang="zh-Hant" className="guide-char">{h.c}</span>
              </div>
            )}
            <canvas
              ref={cvRef}
              width={800}
              height={800}
              aria-label="한자를 따라 쓰는 칸"
              onPointerDown={onDown}
              onPointerMove={onMove}
              onPointerUp={onUp}
              onPointerCancel={onUp}
              style={{ position: "absolute", inset: 0, width: "100%", height: "100%", touchAction: "none", cursor: "crosshair" }}
            />
          </div>
        </div>

        <div style={{ flex: "999 1 320px", minWidth: 0, background: "#FFF", borderRadius: 32, padding: 24, boxSizing: "border-box", display: "flex", flexDirection: "column", gap: 16 }}>
          <span style={{ fontSize: 20, fontWeight: 700, color: "var(--sub)" }}>{gr.name} · {posLabel}</span>
          <div style={{ display: "flex", flexWrap: "wrap", alignItems: "baseline", gap: "4px 16px" }}>
            <span lang="zh-Hant" style={{ fontFamily: "var(--font-han)", fontWeight: 900, fontSize: 64, lineHeight: 1 }}>{h.c}</span>
            <span style={{ fontFamily: "var(--font-display)", fontSize: 52, lineHeight: 1.15, color: gr.color }}>{h.full}</span>
          </div>
          <span style={{ fontSize: 22, color: "var(--sub)" }}>
            뜻: <b style={{ color: "var(--ink)" }}>{h.mean}</b> · 부수 <b style={{ color: "var(--ink)" }}>{h.bu}</b>
          </span>
          <div style={{ background: state === "ok" ? "#D7F2E4" : state === "more" ? "#FFE4D3" : "#F1F7FD", borderRadius: 20, padding: "14px 18px", display: "flex", flexDirection: "column", gap: 4 }}>
            <span style={{ fontSize: 18, fontWeight: 700, color: "var(--sub)" }}>획 수 세기</span>
            <span style={{ fontSize: 30, fontWeight: 900 }}>지금 {strokeNow}획 / 바른 획수 {h.strokes}획</span>
            <span style={{ fontSize: 21, fontWeight: 700, color: state === "ok" ? "#17794F" : state === "more" ? "#B23A0A" : "var(--sub)" }}>{msg}</span>
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: 10 }}>
            <button type="button" style={BTN} onClick={() => { strokes.current.pop(); setStrokeNow(strokes.current.length); redraw(); }}>한 획 지우기</button>
            <button type="button" style={BTN} onClick={clear}>모두 지우기</button>
            <button type="button" aria-pressed={guide} onClick={onToggleGuide} style={{ ...BTN, border: "3px solid #A16207", background: "#FBEFC9", color: "#6B4104" }}>
              {guide ? "본보기 끄기" : "본보기 켜기"}
            </button>
            <button type="button" onClick={() => { sfx("finish"); clear(); onDone(); }} style={{ ...BTN, border: 0, background: "#17794F", color: "#FFF" }}>다 썼어요!</button>
          </div>
          <span style={{ fontSize: 21, fontWeight: 700, color: "#17794F" }}>
            {practiceCount ? `${h.c} 자를 ${practiceCount}번 썼어요` : "다 쓰면 ‘다 썼어요!’를 눌러요"}
          </span>
        </div>
      </div>

      <div style={{ display: "flex", flexWrap: "wrap", gap: 12 }}>
        <button type="button" onClick={onPrev} style={{ flex: "1 1 140px", minHeight: 64, borderRadius: 20, border: "3px solid #2F6FD6", background: "#FFF", color: "#1E4FA8", fontSize: 24, fontWeight: 900 }}>이전 한자</button>
        <button type="button" onClick={onNext} style={{ flex: "1 1 140px", minHeight: 64, borderRadius: 20, border: "3px solid #2F6FD6", background: "#2F6FD6", color: "#FFF", fontSize: 24, fontWeight: 900 }}>다음 한자</button>
      </div>
      <p style={{ margin: 0, fontSize: 20, color: "var(--sub)" }}>손가락이나 터치펜으로 회색 글자를 따라 써요. 익숙해지면 ‘본보기 끄기’를 누르고 혼자 써 봐요.</p>
    </section>
  );
}
