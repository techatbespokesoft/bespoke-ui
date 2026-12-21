// Pure helpers shared by the components. No DOM access, so they run in Node tests.

/** Parse "#rrggbb" into [r, g, b]. */
export function hexToRgb(hex) {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex.trim());
  if (!m) throw new Error(`Not a 6-digit hex colour: ${hex}`);
  const n = parseInt(m[1], 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function luminance([r, g, b]) {
  const lin = (c) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
}

/** WCAG 2.x contrast ratio between two hex colours, 1 to 21. */
export function contrastRatio(a, b) {
  const [l1, l2] = [luminance(hexToRgb(a)), luminance(hexToRgb(b))].sort((x, y) => y - x);
  return (l1 + 0.05) / (l2 + 0.05);
}

/** Read `--name: value;` custom properties declared directly in a CSS block. */
export function parseTokens(css, selector = ":root") {
  const start = css.indexOf(`${selector} {`);
  if (start < 0) return {};
  const body = css.slice(start, css.indexOf("}", start));
  const out = {};
  for (const m of body.matchAll(/--([a-z0-9-]+):\s*([^;]+);/g)) out[m[1]] = m[2].trim();
  return out;
}

/** Resolve var(--x) references against a token map. */
export function resolveToken(tokens, name, depth = 0) {
  const v = tokens[name];
  if (v === undefined || depth > 10) return undefined;
  const m = /^var\(--([a-z0-9-]+)\)$/.exec(v);
  return m ? resolveToken(tokens, m[1], depth + 1) : v;
}

/**
 * Light and dark token sets from tokens.css with every var() reference resolved.
 * Dark starts from the light set, so tokens it does not override keep their light value.
 */
export function tokenSets(css) {
  const light = parseTokens(css, ":root");
  const dark = { ...light, ...parseTokens(css, '[data-theme="dark"]') };
  const resolveAll = (tokens) =>
    Object.fromEntries(Object.keys(tokens).map((k) => [k, resolveToken(tokens, k) ?? tokens[k]]));
  return { light: resolveAll(light), dark: resolveAll(dark) };
}

/** Keep the finite numbers of a list, e.g. from a comma-separated attribute. */
export function toNumbers(values) {
  return values.map(Number).filter((n) => Number.isFinite(n));
}

/**
 * Points of a line through `values` in a width x height box. The y range is
 * `domain` ({ min, max }) when given, else the data range.
 */
export function linePoints(values, width = 120, height = 32, pad = 2, domain) {
  const nums = toNumbers(values);
  if (nums.length === 0) return [];
  const min = domain ? domain.min : Math.min(...nums);
  const max = domain ? domain.max : Math.max(...nums);
  const span = max - min || 1;
  const stepX = nums.length > 1 ? (width - pad * 2) / (nums.length - 1) : 0;
  return nums.map((n, i) => ({
    x: nums.length > 1 ? pad + i * stepX : width / 2,
    y: height - pad - ((n - min) / span) * (height - pad * 2),
    value: n,
  }));
}

/** SVG path for a sparkline of `values` in a width x height box, optional fixed y `domain`. */
export function sparklinePath(values, width = 120, height = 32, pad = 2, domain) {
  const pts = linePoints(values, width, height, pad, domain);
  if (pts.length === 0) return "";
  if (pts.length === 1) {
    const y = domain ? pts[0].y : height / 2;
    return `M${pad},${y}H${width - pad}`;
  }
  return pts.map((p, i) => `${i ? "L" : "M"}${p.x.toFixed(1)},${p.y.toFixed(1)}`).join("");
}

/**
 * Round axis ticks covering [min, max] with steps of 1, 2 or 5 times a power of ten.
 * niceTicks(0, 87) -> [0, 20, 40, 60, 80, 100]
 */
export function niceTicks(min, max, count = 4) {
  if (!Number.isFinite(min) || !Number.isFinite(max)) return [];
  if (min > max) [min, max] = [max, min];
  if (min === max) {
    if (min === 0) return [0, 1];
    [min, max] = [Math.min(0, min), Math.max(0, max)];
  }
  const raw = (max - min) / Math.max(1, count);
  const mag = 10 ** Math.floor(Math.log10(raw));
  const norm = raw / mag;
  const step = (norm >= Math.SQRT2 * 5 ? 10 : norm >= Math.sqrt(10) ? 5 : norm >= Math.SQRT2 ? 2 : 1) * mag;
  const decimals = Math.max(0, -Math.floor(Math.log10(step)));
  const start = Math.floor(min / step + 1e-9);
  const end = Math.ceil(max / step - 1e-9);
  const ticks = [];
  for (let i = start; i <= end; i++) ticks.push(Number((i * step).toFixed(decimals)));
  return ticks;
}

/**
 * Bar rectangles for `values` in a width x height box. Bars grow from zero (or the
 * nearest domain edge), so negative values hang below the baseline. `gap` is the
 * share of each slot left empty. Non-numeric values give a zero-height bar.
 */
export function barGeometry(values, width, height, { gap = 0.25, domain } = {}) {
  const nums = values.map((v) => (v === "" || v === null ? NaN : Number(v)));
  const finite = nums.filter((n) => Number.isFinite(n));
  if (nums.length === 0) return [];
  const min = domain ? domain.min : Math.min(0, ...finite);
  const max = domain ? domain.max : Math.max(0, ...finite);
  const span = max - min || 1;
  const yOf = (n) => height - ((n - min) / span) * height;
  const y0 = yOf(Math.min(max, Math.max(min, 0)));
  const slot = width / nums.length;
  const w = slot * (1 - gap);
  return nums.map((n, i) => {
    const y = Number.isFinite(n) ? yOf(Math.min(max, Math.max(min, n))) : y0;
    return { x: i * slot + (slot - w) / 2, y: Math.min(y, y0), width: w, height: Math.abs(y - y0), value: n };
  });
}

/** Format a number compactly: 1234 -> "1.2K", 2500000 -> "2.5M". */
export function compact(n, locale = "en") {
  return new Intl.NumberFormat(locale, { notation: "compact", maximumFractionDigits: 1 }).format(n);
}

/** Group and decimal separators of a locale, e.g. { group: ",", decimal: "." } for "en". */
export function numberSeparators(locale = "en") {
  const parts = new Intl.NumberFormat(locale).formatToParts(12345.6);
  return {
    group: parts.find((p) => p.type === "group")?.value ?? ",",
    decimal: parts.find((p) => p.type === "decimal")?.value ?? ".",
  };
}

const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/**
 * Read a number written for `locale`: "1,234.5" in "en", "1.234,5" in "vi" or "de".
 * Currency signs, units, percent signs and spaces are ignored; a leading minus,
 * the Unicode minus or (parentheses) make it negative. Returns NaN without digits.
 */
export function parseNumber(text, locale = "en") {
  if (typeof text === "number") return text;
  let s = String(text ?? "").replace(/[\s\u00a0\u202f]/g, "");
  if (!/\d/.test(s)) return NaN;
  const negative = /^\(.*\)$/.test(s) || /^[^\d]*[-\u2212]/.test(s);
  const { group, decimal } = numberSeparators(locale);
  if (group.trim()) s = s.replace(new RegExp(escapeRe(group), "g"), "");
  s = s.replace(new RegExp(escapeRe(decimal), "g"), ".");
  const m = /\d*\.?\d+(?:e[-+]?\d+)?/i.exec(s);
  if (!m) return NaN;
  const n = Number(m[0]);
  return negative ? -n : n;
}

/**
 * Read a date as a timestamp. ISO dates ("2026-12-01", with optional time) always parse;
 * other formats ("1 Dec 2026") only when `loose` is set. Returns NaN otherwise.
 */
export function parseDate(text, loose = false) {
  const s = String(text ?? "").trim();
  if (!s) return NaN;
  if (/^\d{4}-\d{2}-\d{2}(?:[T ][\d:.]+(?:Z|[+-]\d{2}:?\d{2})?)?$/.test(s)) return Date.parse(s.replace(" ", "T"));
  return loose && /[a-z]/i.test(s) && /\d/.test(s) ? Date.parse(s) : NaN;
}

/**
 * Column type from its cell values: "number" when every non-empty value is a number
 * (after stripping units), "date" when every one is an ISO date, else "text".
 */
export function detectType(values, locale = "en") {
  const filled = values.map((v) => String(v ?? "").trim()).filter(Boolean);
  if (filled.length === 0) return "text";
  if (filled.every((v) => Number.isFinite(parseDate(v)))) return "date";
  if (filled.every((v) => /^[^\p{L}]*\d[^\p{L}]*$/u.test(v) && Number.isFinite(parseNumber(v, locale)))) return "number";
  return "text";
}

/** Sort key of one cell for a column type: a number (NaN when empty or unreadable) or the trimmed text. */
export function sortKey(text, type = "text", locale = "en") {
  if (type === "number") return parseNumber(text, locale);
  if (type === "date") return parseDate(text, true);
  return String(text ?? "").trim();
}

/**
 * Compare two sort keys of one type in ascending order. Text uses a locale collator
 * with numeric ordering ("Item 2" before "Item 10"). Empty or unreadable keys
 * compare as equal here; sortOrder keeps them last.
 */
export function compareKeys(a, b, type = "text", locale = "en") {
  if (type === "text") return new Intl.Collator(locale, { numeric: true, sensitivity: "base" }).compare(a, b);
  return a === b ? 0 : a < b ? -1 : 1;
}

/** Stable sort: returns a new array, items that compare equal keep their order. */
export function stableSort(items, compare) {
  return items
    .map((item, index) => ({ item, index }))
    .sort((x, y) => compare(x.item, y.item) || x.index - y.index)
    .map((x) => x.item);
}

/** Next aria-sort value when a column header is activated: ascending first, then it toggles. */
export function nextDirection(current) {
  return current === "ascending" ? "descending" : "ascending";
}

/**
 * Row order for a column of cell `values`: the indexes sorted by `type` in `direction`
 * ("ascending" or "descending"). Stable, and empty or unreadable values stay last
 * in both directions.
 */
export function sortOrder(values, { type = "text", direction = "ascending", locale = "en" } = {}) {
  const keys = values.map((v) => sortKey(v, type, locale));
  const missing = (k) => (type === "text" ? k === "" : !Number.isFinite(k));
  const sign = direction === "descending" ? -1 : 1;
  const collator = type === "text" ? new Intl.Collator(locale, { numeric: true, sensitivity: "base" }) : null;
  return stableSort(
    keys.map((_, i) => i),
    (i, j) => {
      const [a, b] = [keys[i], keys[j]];
      if (missing(a) || missing(b)) return Number(missing(a)) - Number(missing(b));
      return sign * (collator ? collator.compare(a, b) : compareKeys(a, b, type));
    },
  );
}
