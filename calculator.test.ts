import { test } from "node:test";
import assert from "node:assert/strict";
import { fresh, generate, review } from "./calculator.ts";
const example = {
  ...fresh(),
  a: 200,
  b: 100,
  st: 10,
  rows: 10,
  w: 10,
  h: 10,
  g: 5,
  width: 80,
  x: 4,
  y: 3,
};
test("whole rows use independent budgets and editing never silently trims them", () => {
  const p = generate(example)!;
  const m = review(p)!;
  assert.equal(m.rows, 67);
  assert.deepEqual(m.used, [180, 88]);
  assert.deepEqual(m.budgets, [180, 90]);
  assert.equal(review({ ...p, width: 200 })!.ok, false);
  assert.equal(review({ ...p, stripes: [{ c: 1, r: 2.5 }] }), null);
  assert.equal(review({ ...p, stripes: [{ c: 0, r: 2 }] })!.ok, false);
  assert.notDeepEqual(generate(example, false, 1)?.stripes, p.stripes);
  assert.equal(generate({ ...example, b: 4 }), null);
});
test("compare against all feasible heights at unit gauge and 0.05 grams per stitch", () => {
  for (const ratio of [true, false])
    for (const a of [2, 9, 35, 120])
      for (const b of [1, 17, 50])
        for (const side of [0, 1])
          for (const depth of [0, 1, 2.5]) {
            const p = { ...example, a, b, side, depth, border: depth > 0 };
            let best = 0;
            for (let h = 2; h <= 500; h++) {
              const w = ratio ? Math.round((h * 4) / 3) : 80;
              const edge = (w + 2 * depth) * (h + 2 * depth) - w * h;
              const ca = Math.floor((18 * a - (side === 0 ? edge : 0)) / w);
              const cb = Math.floor((18 * b - (side === 1 ? edge : 0)) / w);
              if (ca >= 1 && cb >= 1 && ca + cb >= h) best = h;
            }
            const result = generate(p, ratio);
            if (!best) {
              assert.equal(result, null);
              continue;
            }
            assert.ok(result);
            const m = review(result)!;
            assert.equal(m.rows, best);
            assert.ok(m.ok);
            assert.ok(
              result.stripes.every((s) => Number.isInteger(s.r) && s.r > 0),
            );
          }
});
