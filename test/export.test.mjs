import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { tokenSets } from "../src/lib.js";
import { buildTokensJson } from "../scripts/tokens.mjs";

const css = readFileSync(new URL("../src/tokens.css", import.meta.url), "utf8");
const committed = readFileSync(new URL("../dist/tokens.json", import.meta.url), "utf8");
const json = JSON.parse(committed);

test("tokens.json has a light and a dark set", () => {
  assert.deepEqual(Object.keys(json), ["light", "dark"]);
});

test("every CSS token is present in both sets", () => {
  const names = new Set([...css.matchAll(/--(bui-[a-z0-9-]+):/g)].map((m) => m[1]));
  assert.ok(names.size > 0);
  for (const theme of ["light", "dark"]) {
    for (const name of names) assert.ok(name in json[theme], `${theme} is missing ${name}`);
  }
});

test("var() references are resolved", () => {
  for (const theme of ["light", "dark"]) {
    for (const [name, value] of Object.entries(json[theme])) {
      assert.doesNotMatch(value, /var\(/, `${theme} ${name} = ${value}`);
    }
  }
  assert.equal(json.light["bui-on-accent"], "#122728");
  assert.equal(json.dark["bui-surface"], "#122728");
  assert.equal(json.dark["bui-focus"], "#00ff5e");
});

test("dark keeps light values it does not override", () => {
  assert.equal(json.dark["bui-signal"], json.light["bui-signal"]);
  assert.equal(json.dark["bui-radius-card"], json.light["bui-radius-card"]);
});

test("committed dist/tokens.json is current (run npm run tokens)", async () => {
  assert.equal(committed, await buildTokensJson());
  assert.deepEqual(json, tokenSets(css));
});
