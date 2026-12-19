#!/usr/bin/env node
// Export the design tokens as JSON: node scripts/tokens.mjs [out]
// Writes dist/tokens.json by default with the light and dark sets, var() references resolved.
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { tokenSets } from "../src/lib.js";

const ROOT = resolve(fileURLToPath(new URL("..", import.meta.url)));

export async function buildTokensJson() {
  const css = await readFile(resolve(ROOT, "src/tokens.css"), "utf8");
  return `${JSON.stringify(tokenSets(css), null, 2)}\n`;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const out = resolve(ROOT, process.argv[2] || "dist/tokens.json");
  await mkdir(dirname(out), { recursive: true });
  await writeFile(out, await buildTokensJson());
  console.log(`Wrote ${out}`);
}
