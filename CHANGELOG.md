# Changelog

Format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), versions follow semantic
versioning.

## Unreleased

## [1.6.0] - 2026-12-21

### Added

- `<bui-table>` web component that enhances a native table with sortable columns. Header cells
  become buttons that toggle ascending and descending on click, Enter or Space, `aria-sort` is set
  on the active column and `none` on the others, and each sort fires a `bui-sort` event. Columns are
  detected as number, date or text; `data-type`, `data-sortable="false"` and per-cell
  `data-sort-value` override it, and the `locale` attribute reads formats such as `1.234,5`. Without
  JavaScript it stays a plain table.
- `.bui-table--zebra` and `.bui-table--sticky` modifiers for any `.bui-table`.
- Helpers `numberSeparators`, `parseNumber`, `parseDate`, `detectType`, `sortKey`, `compareKeys`,
  `stableSort`, `nextDirection` and `sortOrder` in `lib.js`.

### Changed

- Numeric and date cells and badges inside `.bui-table` no longer wrap.

## [1.5.0] - 2026-12-19

### Added

- `dist/tokens.json` with the light and dark token sets and every `var()` reference resolved, built
  by `npm run tokens` and exported as `@bespoke/ui/tokens.json`. A test keeps it in step with
  `tokens.css`.
- `tokenSets` helper in `lib.js`.
- Visual regression screenshots in CI: `npm run screenshots` captures the demo at 390 and 1440 px
  in light and dark, fails on console errors or horizontal overflow, and CI uploads the PNGs as an
  artifact.

## [1.4.0] - 2026-12-19

### Added

- Select, checkbox and switch controls (`.bui-select`, `.bui-check`, `.bui-checkbox`, `.bui-switch`)
  for light and dark themes with visible focus states (#1).
- `<bui-chart>` web component for small bar and line charts with axis labels, a tooltip on hover or
  keyboard focus and a `bui-point` event (#2).
- Helpers `toNumbers`, `linePoints`, `niceTicks` and `barGeometry` in `lib.js`.
- `--bui-border-strong` token for control borders, tested for 3:1 contrast in both themes.

### Changed

- `sparklinePath` accepts an optional fixed y domain.
- Tokens set `color-scheme` so native popups follow the theme.

## [0.1.0] - 2026-12-18

### Added

- Design tokens with light and dark themes, Space Grotesk as the primary font.
- CSS components: button, badge, card, stat, field, input, table, alert.
- Web components `<bui-tabs>` and `<bui-sparkline>`, `toggleTheme()` helper.
- Demo page and static server.
- Tests for WCAG AA contrast of every text pairing and for the helpers.
