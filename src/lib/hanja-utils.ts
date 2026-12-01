import { GROUPS, HANJA_LOW, type GradeId, type Hanja } from "@/data/hanja";

export function gradeIndex(id: GradeId): number {
  const i = GROUPS.findIndex((g) => g.id === id);
  return i < 0 ? 0 : i;
}

export function groupOf(id: GradeId) {
  return GROUPS.find((g) => g.id === id) ?? GROUPS[0];
}

export function shuffle<T>(a: T[]): T[] {
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function tokens(s: string) {
  return String(s).split(/[·(),\s]+/).filter(Boolean);
}

// 보기끼리 같은 낱말이 겹치면 헷갈리니 빼요
function clash(a: string, b: string) {
  const tb = tokens(b);
  return tokens(a).some((x) => tb.includes(x));
}

// 4급Ⅱ~1급 자료 [한자, 훈음, 음, 뜻, 부수, 총획, 급수] → Hanja (부수 이름은 8~5급 자료에서 찾아요)
const BU_NAME: Record<string, string> = {};
for (const h of HANJA_LOW) if (!BU_NAME[h.bu]) BU_NAME[h.bu] = h.buName;

export type HighRow = [string, string, string, string, string, number, GradeId];

export function highRowsToHanja(rows: HighRow[]): Hanja[] {
  return rows.map((r) => ({
    c: r[0], full: r[1], eum: r[2], mean: r[3], bu: r[4], buName: BU_NAME[r[4]] || "",
    strokes: r[5], word: "", wordRead: "", wordMean: "", g: r[6],
  }));
}

export function rangeList(all: Hanja[], group: GradeId, cum: boolean): Hanja[] {
  const gi = gradeIndex(group);
  return all.filter((h) => (cum ? gradeIndex(h.g) <= gi : h.g === group));
}

export type QuizType = "mean" | "eum" | "mix";

export interface QuizQuestion {
  c: string;
  type: "mean" | "eum";
  answer: string;
  opts: string[];
}

export interface Quiz {
  qs: QuizQuestion[];
  i: number;
  picked: string | null;
  right: number;
  wrong: string[];
  done: boolean;
}

export function makeQuiz(all: Hanja[], list: Hanja[], group: GradeId, qType: QuizType): Quiz {
  const topGi = gradeIndex(group);
  const pool = shuffle(list.slice());
  const n = Math.min(10, pool.length);
  const qs = pool.slice(0, n).map((h) => {
    const type: "mean" | "eum" = qType === "mix" ? (Math.random() < 0.5 ? "mean" : "eum") : qType;
    const answer = h[type];
    const opts = [answer];
    const cands = shuffle(all.filter((o) => o.c !== h.c && gradeIndex(o.g) <= topGi));
    for (let i = 0; i < cands.length && opts.length < 4; i++) {
      const v = cands[i][type];
      if (!opts.some((x) => clash(x, v))) opts.push(v);
    }
    return { c: h.c, type, answer, opts: shuffle(opts) };
  });
  return { qs, i: 0, picked: null, right: 0, wrong: [], done: false };
}
