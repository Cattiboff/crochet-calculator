export type Color = { customName?: boolean; name: string; hex: string };
export type Stripe = { c: number; r: number };
export type Field =
  | "a"
  | "b"
  | "w"
  | "h"
  | "rows"
  | "st"
  | "g"
  | "margin"
  | "width"
  | "depth"
  | "x"
  | "y";
export type Project = Record<Field, number> & {
  name: string;
  estimated: boolean;
  colors: Color[];
  stripes: Stripe[];
  mode: "width" | "ratio";
  side: number;
  border: boolean;
};
export const fresh = (): Project => ({
  name: "",
  estimated: true,
  a: NaN,
  b: NaN,
  w: NaN,
  h: NaN,
  st: NaN,
  rows: NaN,
  g: NaN,
  width: NaN,
  x: 3,
  y: 4,
  margin: 10,
  depth: 1,
  mode: "ratio",
  side: 1,
  border: false,
  stripes: [],
  colors: [
    { name: "Beige", hex: "#c7b49c" },
    { name: "Cream", hex: "#f7f2e8" },
  ],
});
export const positive = (x: number) => Number.isFinite(+x) && +x > 0;
export const count = (x: number) => positive(x) && Number.isSafeInteger(+x);
export function measure(p: Project, rows: number, ratio = false) {
  const sx = p.st / p.w,
    sy = p.rows / p.h,
    mass = p.g / p.st / p.rows;
  const n = Math.round(sx * (ratio ? ((rows / sy) * p.x) / p.y : p.width));
  const w = n / sx,
    h = rows / sy,
    b = p.border ? +p.depth : 0;
  const edge = (2 * b * (w + h + 2 * b) * p.g) / p.w / p.h;
  const budgets = [p.a, p.b].map((x) => x * (1 - p.margin / 100));
  const reserve = budgets.map((_, i) => (i === p.side ? edge : 0));
  const cost = n * mass;
  const caps = budgets.map((v, i) =>
    Math.floor((v - reserve[i]) / cost + 1e-10),
  );
  return { n, w, h, b, cost, reserve, budgets, caps, rows };
}
export function generate(p: Project, ratio = false, flip = 0): Project | null {
  let lo = 1,
    hi = Number.MAX_SAFE_INTEGER,
    best;
  while (hi - lo > 1) {
    const mid = lo + Math.floor((hi - lo) / 2),
      m = measure(p, mid, ratio);
    const [a, b] = m.caps;
    if (ratio && m.n === 0) {
      lo = mid;
      continue;
    }
    if (
      count(m.n) &&
      a >= 1 &&
      b >= 1 &&
      a + b >= mid &&
      m.cost > 0 &&
      Number.isFinite(m.w + m.h + m.cost)
    ) {
      lo = mid;
      best = m;
    } else hi = mid;
  }
  if (!best || lo === Number.MAX_SAFE_INTEGER - 1) return null;
  let { caps, rows, w } = best;
  const a = Math.max(
    1,
    rows - caps[1],
    Math.min(
      rows - 1,
      caps[0],
      Math.round((rows * caps[0]) / (caps[0] + caps[1])),
    ),
  );
  const parts = Math.min(4, a, rows - a),
    stripes = [];
  for (let i = 0; i < parts; i++)
    for (const c of [flip, 1 - flip]) {
      const total = c ? rows - a : a;
      stripes.push({
        c,
        r: Math.floor(total / parts) + (i < total % parts ? 1 : 0),
      });
    }
  return { ...p, width: w, stripes };
}
export function review(p: Project) {
  const totals = [0, 0];
  for (const s of p.stripes) {
    if (!count(s.r)) return null;
    totals[s.c] += +s.r;
  }
  const m = measure(p, totals[0] + totals[1]);
  if (
    !count(m.n) ||
    !count(m.rows) ||
    !Number.isFinite(m.w + m.h + m.cost + m.b + m.reserve[0] + m.reserve[1]) ||
    !positive(m.cost) ||
    (p.border && !positive(p.depth))
  )
    return null;
  const used = totals.map((v, i) => v * m.cost + m.reserve[i]);
  const left = used.map((x, i) => m.budgets[i] - x);
  return {
    ...m,
    used,
    left,
    both: totals.every(positive),
    ok: totals.every(positive) && left.every((x) => x >= -1e-10 * m.cost),
  };
}
