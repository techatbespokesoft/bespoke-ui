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

/** SVG path for a sparkline of `values` in a width x height box. */
export function sparklinePath(values, width = 120, height = 32, pad = 2) {
  const nums = values.map(Number).filter((n) => Number.isFinite(n));
  if (nums.length === 0) return "";
  if (nums.length === 1) return `M${pad},${height / 2}H${width - pad}`;
  const min = Math.min(...nums);
  const max = Math.max(...nums);
  const span = max - min || 1;
  const stepX = (width - pad * 2) / (nums.length - 1);
  return nums
    .map((n, i) => {
      const x = pad + i * stepX;
      const y = height - pad - ((n - min) / span) * (height - pad * 2);
      return `${i ? "L" : "M"}${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join("");
}

/** Format a number compactly: 1234 -> "1.2K", 2500000 -> "2.5M". */
export function compact(n, locale = "en") {
  return new Intl.NumberFormat(locale, { notation: "compact", maximumFractionDigits: 1 }).format(n);
}
