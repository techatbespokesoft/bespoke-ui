# Changelog

Format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), versions follow semantic
versioning.

## Unreleased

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
