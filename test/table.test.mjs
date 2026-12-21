import { test } from "node:test";
import assert from "node:assert/strict";
import {
  numberSeparators,
  parseNumber,
  parseDate,
  detectType,
  sortKey,
  compareKeys,
  stableSort,
  nextDirection,
  sortOrder,
} from "../src/lib.js";

test("numberSeparators follows the locale", () => {
  assert.deepEqual(numberSeparators("en"), { group: ",", decimal: "." });
  assert.deepEqual(numberSeparators("vi"), { group: ".", decimal: "," });
});

test("parseNumber reads locale-formatted numbers", () => {
  assert.equal(parseNumber("1,234.5"), 1234.5);
  assert.equal(parseNumber("1.234,5", "vi"), 1234.5);
  assert.equal(parseNumber("1.234,5", "de"), 1234.5);
  assert.equal(parseNumber("42,100,000"), 42_100_000);
  assert.equal(parseNumber("12 345,6", "fr"), 12345.6);
  assert.equal(parseNumber(7), 7);
});

test("parseNumber ignores units and reads negatives", () => {
  assert.equal(parseNumber("1.8%"), 1.8);
  assert.equal(parseNumber("$ 2,500"), 2500);
  assert.equal(parseNumber("-3.1%"), -3.1);
  assert.equal(parseNumber("\u22123.1"), -3.1);
  assert.equal(parseNumber("(1,200)"), -1200);
  assert.equal(parseNumber("1e3"), 1000);
});

test("parseNumber returns NaN without digits", () => {
  assert.ok(Number.isNaN(parseNumber("")));
  assert.ok(Number.isNaN(parseNumber("n/a")));
  assert.ok(Number.isNaN(parseNumber(null)));
});

test("parseDate reads ISO dates and loose dates only on request", () => {
  assert.equal(parseDate("2026-12-01"), Date.UTC(2026, 11, 1));
  assert.equal(parseDate("2026-12-01T08:30:00Z"), Date.UTC(2026, 11, 1, 8, 30));
  assert.ok(Number.isNaN(parseDate("12")));
  assert.ok(Number.isNaN(parseDate("1 Dec 2026")));
  assert.ok(Number.isFinite(parseDate("1 Dec 2026", true)));
  assert.ok(Number.isNaN(parseDate("12", true)));
  assert.ok(Number.isNaN(parseDate("")));
});

test("detectType tells numbers, dates and text apart", () => {
  assert.equal(detectType(["42,100,000", "9,400,000", ""]), "number");
  assert.equal(detectType(["1.8%", "-0.6%"]), "number");
  assert.equal(detectType(["1.234,5", "12,5"], "vi"), "number");
  assert.equal(detectType(["2026-11-03", "2026-12-05"]), "date");
  assert.equal(detectType(["Spring launch", "Brand video, 15s"]), "text");
  assert.equal(detectType(["12", "Item 4"]), "text");
  assert.equal(detectType(["", " "]), "text");
});

test("sortKey and compareKeys", () => {
  assert.equal(sortKey(" 1,234 ", "number"), 1234);
  assert.equal(sortKey("2026-12-01", "date"), Date.UTC(2026, 11, 1));
  assert.equal(sortKey("  Spring ", "text"), "Spring");
  assert.equal(compareKeys(1, 2, "number"), -1);
  assert.equal(compareKeys(2, 2, "number"), 0);
  assert.ok(compareKeys("Item 2", "Item 10") < 0);
  assert.equal(compareKeys("apple", "Apple"), 0);
});

test("stableSort keeps the order of equal items and does not mutate", () => {
  const items = [
    { k: 2, id: "a" },
    { k: 1, id: "b" },
    { k: 2, id: "c" },
    { k: 1, id: "d" },
  ];
  const sorted = stableSort(items, (x, y) => x.k - y.k);
  assert.deepEqual(sorted.map((x) => x.id), ["b", "d", "a", "c"]);
  assert.deepEqual(items.map((x) => x.id), ["a", "b", "c", "d"]);
});

test("nextDirection starts ascending and toggles", () => {
  assert.equal(nextDirection(null), "ascending");
  assert.equal(nextDirection("none"), "ascending");
  assert.equal(nextDirection("ascending"), "descending");
  assert.equal(nextDirection("descending"), "ascending");
});

test("sortOrder sorts numbers both ways and keeps ties stable", () => {
  const spend = ["42,100,000", "9,400,000", "63,600,000", "9,400,000"];
  assert.deepEqual(sortOrder(spend, { type: "number" }), [1, 3, 0, 2]);
  assert.deepEqual(sortOrder(spend, { type: "number", direction: "descending" }), [2, 0, 1, 3]);
});

test("sortOrder keeps empty values last in both directions", () => {
  const values = ["3", "", "1", "n/a", "2"];
  assert.deepEqual(sortOrder(values, { type: "number" }), [2, 4, 0, 1, 3]);
  assert.deepEqual(sortOrder(values, { type: "number", direction: "descending" }), [0, 4, 2, 1, 3]);
  assert.deepEqual(sortOrder(["b", "", "a"]), [2, 0, 1]);
});

test("sortOrder handles dates, text and locale numbers", () => {
  assert.deepEqual(sortOrder(["2026-12-05", "2026-09-28", "2026-11-03"], { type: "date" }), [1, 2, 0]);
  assert.deepEqual(sortOrder(["Item 10", "item 2", "Item 1"]), [2, 1, 0]);
  assert.deepEqual(sortOrder(["1.234,5", "999,9", "12.000"], { type: "number", locale: "vi" }), [1, 0, 2]);
});
