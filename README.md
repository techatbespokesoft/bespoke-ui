# bespoke-ui

Design tokens, CSS components and three small web components in the Bespoke Soft brand. No framework,
no build step. Works in any HTML page, React, Vue or server-rendered templates.

## Purpose

One visual language across Bespoke products: Space Grotesk type, teal ink `#122728`, signal green
`#00ff5e`, pill controls, quiet cards and tabular numbers. Signal green is a background and highlight colour; text on
it always uses the ink colour. The test suite enforces WCAG AA contrast for every text pairing.

## Install

```bash
npm install github:techatbespokesoft/bespoke-ui#v0.1.0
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
import { contrastRatio, sparklinePath, niceTicks, barGeometry, compact } from "@bespoke/ui/lib";
contrastRatio("#122728", "#00ff5e"); // 11.5
compact(2500000); // "2.5M"
niceTicks(0, 87); // [0, 20, 40, 60, 80, 100]
barGeometry([10, 5], 200, 100); // [{ x, y, width, height, value }, ...]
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
| `.bui-table` | Numeric columns with `.num` |
| `.bui-alert` | Inline notice |
| `.bui-scroll` | Horizontal scroll wrapper for wide tables |
| `<bui-tabs>` | Accessible tabs from `data-tab` / `data-panel` children, arrow keys |
| `<bui-sparkline>` | SVG trend line from a `values` list |
| `<bui-chart>` | Small bar or line chart with axis labels and a tooltip |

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

Dark theme: set `data-theme="dark"` on `<html>`, or call `toggleTheme()`.

## Demo

```bash
npm install
npm start
```

Open `http://localhost:4173/`.

## Development

```bash
npm run lint   # eslint + stylelint
npm test       # contrast and helper tests
```

## Roadmap

- Select, checkbox and toggle controls.
- `<bui-chart>` for small bar and line charts built on the sparkline helper.
- Token export to JSON for native and design-tool use.
- Published npm package under `@bespoke/ui`.
