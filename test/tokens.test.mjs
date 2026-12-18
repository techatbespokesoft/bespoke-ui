import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { contrastRatio, parseTokens, resolveToken } from "../src/lib.js";

const css = readFileSync(new URL("../src/tokens.css", import.meta.url), "utf8");
const light = parseTokens(css, ":root");
const dark = { ...light, ...parseTokens(css, '[data-theme="dark"]') };
const AA = 4.5;

const pairs = [
  ["text", "surface"],
  ["text", "bg"],
  ["text-muted", "surface"],
  ["on-accent", "accent"],
];

for (const [theme, tokens] of [["light", light], ["dark", dark]]) {
  for (const [fg, bg] of pairs) {
    test(`${theme}: --bui-${fg} on --bui-${bg} meets WCAG AA`, () => {
      const a = resolveToken(tokens, `bui-${fg}`);
      const b = resolveToken(tokens, `bui-${bg}`);
      assert.ok(a && b, `missing token ${fg} or ${bg}`);
      assert.ok(contrastRatio(a, b) >= AA, `${a} on ${b} = ${contrastRatio(a, b).toFixed(2)}`);
    });
  }
}

test("status colours are readable on white", () => {
  for (const k of ["bui-ok", "bui-warn", "bui-danger"]) {
    assert.ok(contrastRatio(light[k], "#ffffff") >= AA, k);
  }
});

test("signal green is not a text colour on paper", () => {
  assert.ok(contrastRatio(light["bui-signal"], light["bui-paper"]) < 3);
});
