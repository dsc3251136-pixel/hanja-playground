// 읽어 주기: 기기에 들어 있는 한국어 음성을 써요
export function speak(text: string) {
  try {
    const ss = window.speechSynthesis;
    if (!ss || !window.SpeechSynthesisUtterance) return;
    ss.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = "ko-KR";
    u.rate = 0.85;
    const ko = ss.getVoices().find((v) => /^ko/i.test(v.lang));
    if (ko) u.voice = ko;
    ss.speak(u);
  } catch {}
}

export type SoundKind = "tick" | "right" | "wrong" | "finish" | "end";

const SEQ: Record<SoundKind, { type: OscillatorType; vol: number; notes: [number, number, number][] }> = {
  tick: { type: "sine", vol: 0.14, notes: [[880, 0, 0.07]] },
  right: { type: "sine", vol: 0.32, notes: [[659.25, 0, 0.14], [987.77, 0.12, 0.3]] },
  wrong: { type: "triangle", vol: 0.35, notes: [[233.08, 0, 0.2], [174.61, 0.18, 0.34]] },
  finish: { type: "sine", vol: 0.3, notes: [[523.25, 0, 0.13], [659.25, 0.13, 0.13], [783.99, 0.26, 0.13], [1046.5, 0.39, 0.45]] },
  end: { type: "sine", vol: 0.28, notes: [[523.25, 0, 0.16], [587.33, 0.16, 0.16], [659.25, 0.32, 0.4]] },
};

let ac: AudioContext | null = null;

// 효과음: 소리 파일 없이 브라우저에서 바로 만들어요
export function playSound(kind: SoundKind) {
  try {
    const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AC) return;
    if (!ac) ac = new AC();
    if (ac.state === "suspended") void ac.resume();
    const t = ac.currentTime + 0.02;
    const seq = SEQ[kind];
    for (const [freq, start, dur] of seq.notes) {
      const o = ac.createOscillator();
      const g = ac.createGain();
      o.type = seq.type;
      o.frequency.value = freq;
      g.gain.setValueAtTime(0.0001, t + start);
      g.gain.exponentialRampToValueAtTime(seq.vol, t + start + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t + start + dur);
      o.connect(g);
      g.connect(ac.destination);
      o.start(t + start);
      o.stop(t + start + dur + 0.05);
    }
  } catch {}
}
