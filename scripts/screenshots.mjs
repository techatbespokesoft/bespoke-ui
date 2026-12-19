#!/usr/bin/env node
// Screenshot the demo at phone and desktop width in both themes: node scripts/screenshots.mjs [outDir]
// Starts the demo with scripts/serve.mjs, writes <outDir>/demo-<width>-<theme>.png (default screenshots/)
// and exits non-zero on console or page errors, failed requests or horizontal overflow.
import { spawn } from "node:child_process";
import { mkdir } from "node:fs/promises";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";

const ROOT = resolve(fileURLToPath(new URL("..", import.meta.url)));
const OUT = resolve(ROOT, process.argv[2] || process.env.SCREENSHOT_DIR || "screenshots");
const PORT = Number(process.env.PORT || 4174);
const WIDTHS = [390, 1440];
const THEMES = ["light", "dark"];
// The web font is optional: offline runs fall back to the system font instead of failing.
const FONT_HOSTS = /^https:\/\/fonts\.(googleapis|gstatic)\.com\//;

function startServer() {
  const child = spawn(process.execPath, [resolve(ROOT, "scripts/serve.mjs"), String(PORT)], {
    stdio: ["ignore", "pipe", "inherit"],
  });
  return new Promise((ok, fail) => {
    const timer = setTimeout(() => fail(new Error("Demo server did not start")), 10_000);
    child.on("exit", (code) => fail(new Error(`Demo server exited with ${code}`)));
    child.stdout.on("data", (chunk) => {
      if (String(chunk).includes("Demo on")) {
        clearTimeout(timer);
        ok(child);
      }
    });
  });
}

async function shoot(browser, width, theme) {
  const problems = [];
  const fontFailures = new Set();
  const context = await browser.newContext({ viewport: { width, height: 900 } });
  await context.addInitScript((t) => localStorage.setItem("bui-theme", t), theme);
  const page = await context.newPage();
  page.on("pageerror", (err) => problems.push(`page error: ${err.message}`));
  page.on("requestfailed", (req) => {
    if (FONT_HOSTS.test(req.url())) fontFailures.add(req.url());
    else problems.push(`request failed: ${req.url()}`);
  });
  page.on("response", (res) => {
    if (res.status() >= 400 && !FONT_HOSTS.test(res.url())) problems.push(`HTTP ${res.status()}: ${res.url()}`);
  });
  page.on("console", (msg) => {
    if (msg.type() !== "error") return;
    if (FONT_HOSTS.test(msg.location().url || "")) return;
    problems.push(`console error: ${msg.text()}`);
  });

  await page.goto(`http://localhost:${PORT}/`, { waitUntil: "load" });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForFunction(() => customElements.get("bui-chart") !== undefined);

  const actual = await page.evaluate(() => document.documentElement.dataset.theme);
  if (actual !== theme) problems.push(`theme is ${actual}, expected ${theme}`);
  const { scrollWidth, clientWidth } = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    clientWidth: document.documentElement.clientWidth,
  }));
  if (scrollWidth > clientWidth) problems.push(`horizontal overflow: ${scrollWidth}px wide in a ${clientWidth}px viewport`);

  const file = resolve(OUT, `demo-${width}-${theme}.png`);
  await page.screenshot({ path: file, fullPage: true });
  await context.close();
  if (fontFailures.size) console.log(`  web font unavailable, system font used (${fontFailures.size} requests)`);
  return { file, problems };
}

await mkdir(OUT, { recursive: true });
const server = await startServer();
const browser = await chromium.launch();
let failed = false;
try {
  for (const width of WIDTHS) {
    for (const theme of THEMES) {
      const { file, problems } = await shoot(browser, width, theme);
      console.log(`${problems.length ? "FAIL" : "ok  "} ${width}px ${theme}: ${file}`);
      for (const p of problems) console.log(`  ${p}`);
      if (problems.length) failed = true;
    }
  }
} finally {
  await browser.close();
  server.kill();
}
process.exitCode = failed ? 1 : 0;
