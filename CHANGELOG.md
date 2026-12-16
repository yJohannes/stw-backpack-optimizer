# Changelog

All notable changes to this project are documented here.
The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project uses [Semantic Versioning](https://semver.org/).


## [Unreleased]

## [1.1.2] - 2026-12-16

### Added
- Loading indicator on the hosted site while the in-browser solver starts, with stage
  labels and an error message if loading fails (for example when offline).

### Changed
- Denser mobile layout: smaller item images, tighter spacing and smaller inputs.
- Mobile header now stacks in three rows: brand, then Duplicate / Delete / Clear, then
  the configuration tabs.

### Fixed
- Oversized trap and material images on mobile.
- Page header now stays at the top of the page when scrolling on mobile.

## [1.1.1] - 2026-12-16

### Fixed
- Missing `js/lib` frontend modules (`dom.js`, `format.js`) that were excluded by
  `.gitignore`, which left the app blank on a fresh checkout and on GitHub Pages.

## [1.1.0] - 2026-12-16 [YANKED]

### Added with GitHub Pages deployment; the solver runs in the browser via Pyodide

## [1.0.0] - 2026-12-16 [YANKED]

First stable release.

### Added
- Optimizer that finds the crafting plan using the fewest inventory slots, based on an
  integer linear program ([math write-up](docs/math.md)).
- Recycling of all owned traps (100% materials back), pooled with loose materials.
- Plan split into Keep, Recycle and Craft, plus leftover materials and a summary of
  total materials if everything were recycled.
- Same-recipe traps merged into one choice and shown side by side, so nothing is
  recycled just to be crafted again.
- Web UI with linked Total / Stacks / Extra inputs, clear buttons, search, an "owned only"
  filter and a dismissible how-to box.
- Saved, named configurations in the browser, with duplicate, delete and clear.
- Copy plan to clipboard.
- Responsive layout: two panels on desktop, a single scrolling page on mobile.
- JSON-driven catalog of traps, materials and recipes (`schematics.json`).
- HTTP API: `GET /api/catalog` and `POST /api/plan`.
- Warning when the solver hits its time limit and the plan may not be optimal.

[Unreleased]: https://github.com/yJohannes/stw-backpack-optimizer/compare/v1.1.2...HEAD
[1.1.2]: https://github.com/yjohannes/stw-backpack-optimizer/compare/v1.1.1...v1.1.2
[1.1.1]: https://github.com/yjohannes/stw-backpack-optimizer/compare/v1.1.0...v1.1.1
[1.1.0]: https://github.com/yjohannes/stw-backpack-optimizer/compare/v1.0.0...v1.1.0
[1.0.0]: https://github.com/yJohannes/stw-backpack-optimizer/releases/tag/v1.0.0
