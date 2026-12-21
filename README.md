# bespoke-ui

Design tokens, CSS components and four small web components in the Bespoke Soft brand. No framework,
no build step. Works in any HTML page, React, Vue or server-rendered templates.

## Purpose

One visual language across Bespoke products: Space Grotesk type, teal ink `#122728`, signal green
`#00ff5e`, pill controls, quiet cards and tabular numbers. Signal green is a background and highlight colour; text on
it always uses the ink colour. The test suite enforces WCAG AA contrast for every text pairing.

## Install

```bash
npm install github:techatbespokesoft/bespoke-ui#v1.6.0
```

Or copy `src/` into your project.

## Font

The tokens use Space Grotesk and fall back to the system font. Load it yourself, for example:

```html
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@300..700&display=swap">
```

## Usage

```html
<link rel="stylesheet" href="node_modules/@bespoke/ui/src/tokens.css">
<link rel="stylesheet" href="node_modules/@bespoke/ui/src/components.css">

<body class="bui">
  <button class="bui-btn bui-btn--primary">Save</button>
  <span class="bui-badge bui-badge--ok">On track</span>

  <div class="bui-card bui-stat">
    <span class="bui-stat__label">Spend this month</span>
    <span class="bui-stat__value">124.5M</span>
    <bui-sparkline values="12,14,13,17,16,19,22" label="Daily spend"></bui-sparkline>
  </div>

  <script type="module">
    import { define } from "@bespoke/ui";
    define();
  </script>
</body>
```

Helpers are importable without a DOM:

```js
import { contrastRatio, sparklinePath, niceTicks, barGeometry, compact, parseNumber, sortOrder } from "@bespoke/ui/lib";
contrastRatio("#122728", "#00ff5e"); // 11.5
compact(2500000); // "2.5M"
niceTicks(0, 87); // [0, 20, 40, 60, 80, 100]
barGeometry([10, 5], 200, 100); // [{ x, y, width, height, value }, ...]
parseNumber("1.234,5", "vi"); // 1234.5
sortOrder(["3", "", "1"], { type: "number" }); // [2, 0, 1], empty values last
```

## Components

| Class or element | Notes |
|---|---|
| `.bui-btn` + `--primary`, `--secondary`, `--ghost` | Pill buttons, disabled state |
| `.bui-badge` + `--ok`, `--warn`, `--danger` | Status pills |
| `.bui-card` | Surface with border and soft shadow |
| `.bui-stat` | Label, value, delta (`data-dir="up|down"`) |
| `.bui-field`, `.bui-input` | Labelled form controls |
| `.bui-select` | Native `select` with a theme-aware chevron |
| `.bui-check` + `.bui-checkbox` | Label wrapper and native checkbox, checked and indeterminate states |
| `.bui-switch` | Toggle on a native checkbox with `role="switch"` |
| `.bui-table` + `--zebra`, `--sticky` | Numeric columns with `.num`, striped rows, sticky header |
| `.bui-alert` | Inline notice |
| `.bui-scroll` | Horizontal scroll wrapper for wide tables |
| `<bui-tabs>` | Accessible tabs from `data-tab` / `data-panel` children, arrow keys |
| `<bui-sparkline>` | SVG trend line from a `values` list |
| `<bui-chart>` | Small bar or line chart with axis labels and a tooltip |
| `<bui-table>` | Sortable columns with `aria-sort` on a native table |

Controls keep native semantics and keyboard behaviour, have a visible focus ring in both themes and
a border with at least 3:1 contrast:

```html
<label class="bui-field">Workspace
  <select class="bui-select"><option>Sample clinic</option></select>
</label>
<label class="bui-check"><input type="checkbox" class="bui-checkbox" checked> Meta</label>
<label class="bui-check"><input type="checkbox" role="switch" class="bui-switch"> Daily brief</label>
```

`<bui-chart>` fills the width of its container. `type` is `bar` (default) or `line`, `values` and
`labels` are comma-separated, `label` names the chart for screen readers and `height` defaults to 180.
Hover or focus the chart to see a tooltip; arrow keys, Home and End move between points and each move
fires a `bui-point` event:

```html
<bui-chart type="bar" values="48.2,31.5,18.9" labels="Meta,TikTok,Google" label="Spend by platform"></bui-chart>
<bui-chart type="line" values="820,910,870,1040" labels="1 Dec,2 Dec,3 Dec,4 Dec" label="Daily clicks"></bui-chart>
```

`<bui-table>` enhances the native table inside it, so the table still works without JavaScript.
Header cells become sort buttons; click, Enter or Space toggles ascending and descending, the active
column gets `aria-sort` and every sort fires a `bui-sort` event with `{ index, label, direction, type }`.
Columns are read as numbers, ISO dates or text. Set `data-type="number|date|text"` on a `th` to choose,
`data-sortable="false"` to opt a column out, `data-sort-value` on a cell to sort by another value and
`locale` (or `data-locale`) for number formats such as `1.234,5`. Number columns are right-aligned
with tabular figures. A `th` with `aria-sort` in the markup sets the initial order. The sticky header
sticks inside a scroll container with a height, so it also works in `.bui-scroll` on phones:

```html
<bui-table locale="en">
  <div class="bui-scroll" style="max-height: 320px">
    <table class="bui-table bui-table--zebra bui-table--sticky">
      <thead><tr><th>Campaign</th><th>Status</th><th aria-sort="descending">Spend</th><th data-sortable="false">Report</th></tr></thead>
      <tbody>
        <tr><td>Spring launch</td><td data-sort-value="1">On track</td><td>42,100,000</td><td><a href="#">Open</a></td></tr>
        <tr><td>Creator wave 2</td><td data-sort-value="3">Over budget</td><td>63,600,000</td><td><a href="#">Open</a></td></tr>
      </tbody>
    </table>
  </div>
</bui-table>
```

Dark theme: set `data-theme="dark"` on `<html>`, or call `toggleTheme()`.

## Tokens as JSON

`dist/tokens.json` holds the light and dark token sets with every `var()` reference resolved, for
native apps, design tools and scripts. Token names drop the leading `--`. The dark set includes
the tokens it inherits from light.

```js
import tokens from "@bespoke/ui/tokens.json" with { type: "json" };
tokens.dark["bui-surface"]; // "#122728"
```

The file is committed, so it can also be fetched from a release tag. After changing
`src/tokens.css`, run `npm run tokens`; the tests fail while the JSON is out of date.

## Demo

```bash
npm install
npm start
```

Open `http://localhost:4173/`.

## Development

```bash
npm run lint   # eslint + stylelint
npm test       # contrast, helper, table sorting and token export tests
npm run tokens # rebuild dist/tokens.json
```

### Screenshots

```bash
npx playwright install chromium   # once
npm run screenshots               # or: node scripts/screenshots.mjs <dir>
```

Starts the demo and saves `demo-390-light.png`, `demo-390-dark.png`, `demo-1440-light.png` and
`demo-1440-dark.png` to `screenshots/` (gitignored). The run fails on console or page errors,
failed requests and horizontal overflow. If the web font cannot load, the system font is used and
the run still passes. CI runs it on every push and pull request and uploads the images as the
`demo-screenshots` artifact.

## Roadmap

- Right-to-left layout support for components and charts.
- Stacked bar series in `<bui-chart>` for splits such as spend by platform per day.
