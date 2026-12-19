import { test } from "node:test";
import assert from "node:assert/strict";
import {
  contrastRatio,
  hexToRgb,
  sparklinePath,
  linePoints,
  niceTicks,
  barGeometry,
  compact,
} from "../src/lib.js";

test("contrast of black on white is 21", () => {
  assert.equal(Math.round(contrastRatio("#000000", "#ffffff")), 21);
});

test("hexToRgb rejects bad input", () => {
  assert.throws(() => hexToRgb("#abc"));
});

test("sparkline spans the box and maps min/max to bottom/top", () => {
  const d = sparklinePath([0, 10], 100, 20, 0);
  assert.equal(d, "M0.0,20.0L100.0,0.0");
});

test("sparkline handles empty, single and non-numeric input", () => {
  assert.equal(sparklinePath([]), "");
  assert.equal(sparklinePath(["x"]), "");
  assert.match(sparklinePath([5], 100, 20), /^M2,10H98$/);
});

test("sparkline maps values against a fixed domain", () => {
  assert.equal(sparklinePath([25, 75], 100, 100, 0, { min: 0, max: 100 }), "M0.0,75.0L100.0,25.0");
  assert.equal(sparklinePath([50], 100, 100, 0, { min: 0, max: 100 }), "M0,50H100");
});

test("linePoints spreads points evenly and centres a single point", () => {
  const pts = linePoints([1, 2, 3], 100, 50, 0);
  assert.deepEqual(pts.map((p) => p.x), [0, 50, 100]);
  assert.deepEqual(pts.map((p) => p.y), [50, 25, 0]);
  assert.deepEqual(linePoints([7], 100, 50, 0, { min: 0, max: 14 }), [{ x: 50, y: 25, value: 7 }]);
  assert.deepEqual(linePoints(["a"]), []);
});

test("niceTicks uses round steps that cover the range", () => {
  assert.deepEqual(niceTicks(0, 87), [0, 20, 40, 60, 80, 100]);
  assert.deepEqual(niceTicks(12, 22), [12, 14, 16, 18, 20, 22]);
  assert.deepEqual(niceTicks(-30, 45), [-40, -20, 0, 20, 40, 60]);
  assert.deepEqual(niceTicks(0, 0.9), [0, 0.2, 0.4, 0.6, 0.8, 1]);
  assert.deepEqual(niceTicks(1_000_000, 4_800_000), [1_000_000, 2_000_000, 3_000_000, 4_000_000, 5_000_000]);
});

test("niceTicks handles flat, reversed and invalid ranges", () => {
  assert.deepEqual(niceTicks(0, 0), [0, 1]);
  assert.deepEqual(niceTicks(5, 5), [0, 1, 2, 3, 4, 5]);
  assert.deepEqual(niceTicks(10, 0), niceTicks(0, 10));
  assert.deepEqual(niceTicks(NaN, 1), []);
});

test("barGeometry places bars in equal slots and grows them from zero", () => {
  const bars = barGeometry([10, 5, 0], 300, 100, { gap: 0.5 });
  assert.deepEqual(bars.map((b) => b.x), [25, 125, 225]);
  assert.ok(bars.every((b) => b.width === 50));
  assert.deepEqual(bars.map((b) => [b.y, b.height]), [[0, 100], [50, 50], [100, 0]]);
});

test("barGeometry hangs negative values below the baseline", () => {
  const [up, down] = barGeometry([10, -10], 100, 100, { gap: 0 });
  assert.deepEqual([up.y, up.height], [0, 50]);
  assert.deepEqual([down.y, down.height], [50, 50]);
});

test("barGeometry respects a domain and keeps slots for bad values", () => {
  const bars = barGeometry([50, "x", 150], 90, 100, { gap: 0, domain: { min: 0, max: 100 } });
  assert.equal(bars.length, 3);
  assert.deepEqual(bars.map((b) => b.height), [50, 0, 100]);
  assert.equal(bars[2].y, 0);
  assert.deepEqual(barGeometry([], 100, 100), []);
});

test("compact formats large numbers", () => {
  assert.equal(compact(1234), "1.2K");
  assert.equal(compact(2_500_000), "2.5M");
});
