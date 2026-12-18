import { test } from "node:test";
import assert from "node:assert/strict";
import { contrastRatio, hexToRgb, sparklinePath, compact } from "../src/lib.js";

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

test("compact formats large numbers", () => {
  assert.equal(compact(1234), "1.2K");
  assert.equal(compact(2_500_000), "2.5M");
});
