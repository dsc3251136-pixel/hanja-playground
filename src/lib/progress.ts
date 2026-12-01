// 학생 기록(외운 한자·퀴즈 최고 점수) 모양과 합치기 규칙 — 서버와 브라우저가 함께 써요
export type Learned = Record<string, boolean>;
export type Best = { right: number; total: number } | null;

export function isBetter(a: Best, b: Best): boolean {
  if (!a) return false;
  if (!b) return true;
  const ra = a.right / a.total;
  const rb = b.right / b.total;
  return ra > rb || (ra === rb && a.total > b.total);
}

export function betterBest(a: Best, b: Best): Best {
  return isBetter(a, b) ? a : b;
}

export function cleanLearned(v: unknown): Learned | null {
  if (!v || typeof v !== "object" || Array.isArray(v)) return null;
  const out: Learned = {};
  const entries = Object.entries(v as Record<string, unknown>);
  if (entries.length > 5000) return null;
  for (const [k, val] of entries) {
    if (val !== true) continue;
    if ([...k].length !== 1) return null; // 한자 한 글자
    out[k] = true;
  }
  return out;
}

export function cleanBest(v: unknown): Best | undefined {
  if (v === null) return null;
  if (!v || typeof v !== "object") return undefined;
  const { right, total } = v as { right?: unknown; total?: unknown };
  if (!Number.isInteger(right) || !Number.isInteger(total)) return undefined;
  const r = right as number;
  const t = total as number;
  if (t < 1 || t > 100 || r < 0 || r > t) return undefined;
  return { right: r, total: t };
}
