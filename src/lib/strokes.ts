"use client";

import { useEffect, useState } from "react";
import { HIGH_FROM, type GradeId } from "@/data/hanja";
import { gradeIndex } from "./hanja-utils";

// 획순 자료 (Make Me a Hanzi · Hanzi Writer, Arphic Public License)
// s: 획 모양(SVG path, 1024 좌표, y축 위로), m: 획마다 붓이 지나는 길(중심선)
export interface StrokeData {
  s: string[];
  m: [number, number][][];
}
type StrokeFile = Record<string, StrokeData>;
export type LoadState = "loading" | "ready" | "fail";

// 8~5급은 한 파일, 4급Ⅱ~1급은 급수별 파일을 그 급수를 쓸 때만 불러와요
function fileFor(g: GradeId) {
  return gradeIndex(g) >= HIGH_FROM ? `/data/strokes-${g}.json` : "/data/strokes-low.json";
}

const cache = new Map<string, Promise<StrokeFile>>();

function load(url: string) {
  let p = cache.get(url);
  if (!p) {
    p = fetch(url).then((r) => {
      if (!r.ok) throw new Error("load");
      return r.json() as Promise<StrokeFile>;
    });
    p.catch(() => cache.delete(url));
    cache.set(url, p);
  }
  return p;
}

export function useStrokeData(c: string, g: GradeId) {
  const url = fileFor(g);
  const [res, setRes] = useState<{ url: string; state: LoadState; file?: StrokeFile }>({ url, state: "loading" });

  useEffect(() => {
    let alive = true;
    load(url).then(
      (file) => { if (alive) setRes({ url, state: "ready", file }); },
      () => { if (alive) setRes({ url, state: "fail" }); },
    );
    return () => { alive = false; };
  }, [url]);

  const cur = res.url === url ? res : { url, state: "loading" as LoadState };
  return { state: cur.state, data: cur.file?.[c] ?? null };
}
