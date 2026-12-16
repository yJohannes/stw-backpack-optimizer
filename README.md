# Fortnite: STW Backpack Optimizer

<p align="center">
  <img src="assets/stw-backpack-optimizer.png" width="800" alt="stw-backpackoptimizer screenshot">
</p>

**[Open the live site](https://yJohannes.github.io/stw-backpack-optimizer)**

Frees up inventory slots in Fortnite: Save the World. Enter the traps and materials you
own and the tool works out what to recycle and craft so your backpack takes up as few
slots as possible.

> Unofficial fan project. Not affiliated with or endorsed by Epic Games. Fortnite and
> Save the World are trademarks of Epic Games, Inc.

## How it works

Material stacks hold 999 and trap stacks hold 200, so a half-empty stack wastes a whole
slot. The optimizer recycles every trap you own (100% of the materials come back), pools
that with your loose materials, and uses an integer linear program to choose the crafting
plan that ends with the fewest slots. Traps that share a recipe are treated as one choice,
so nothing is recycled just to be crafted again.

The model is explained step by step in [docs/math.md](docs/math.md).

## Features

- Linked **Total / Stacks / Extra** inputs for every trap and material
- Plan split into **Keep, Recycle and Craft**, plus leftover materials
- Same-recipe traps shown side by side so you can pick either
- Summary of your total materials if everything were recycled
- Saved, named configurations in your browser for comparing setups
- Search, "owned only" filter, copy plan to clipboard
- Works on desktop and mobile

## Two ways to run it

| | Hosted (GitHub Pages) | Local (FastAPI) |
|---|---|---|
| Where the solver runs | In your browser, via [Pyodide](https://pyodide.org) | On a Python server |
| Needs | A modern browser and internet access | Python and Poetry |
| First load | Slow: downloads Python, NumPy and SciPy (tens of MB), then cached | Instant |
| Best for | Just using the tool | Development |

Both use the same `core/` and `services/` Python code, so results are identical.

## Requirements (local)

- Python 3.10 or newer
- [Poetry](https://python-poetry.org/)

## Quick start (local)

```bash
git clone https://github.com/yJohannes/stw-backpack-optimizer.git
cd stw-backpack-optimizer
poetry install
poetry run backpack-optimizer
```

Then open http://127.0.0.1:8000.

### Configuration

Set these environment variables before starting:

| Variable | Default | Description |
|---|---|---|
| `STW_HOST` | `127.0.0.1` | Interface to bind to |
| `STW_PORT` | `8000` | Port to listen on |
| `STW_RELOAD` | off | `1` enables auto-reload for development |

## Development

```bash
poetry run pytest
poetry run ruff check . && poetry run ruff format --check .
poetry run mypy src
poetry run uvicorn backpack_optimizer.api.app:create_app --factory --reload
```

### Project structure

```
src/backpack_optimizer/
├── core/       pure logic: models, slot math, ILP (no I/O)
├── services/   use cases built on core
├── api/        FastAPI layer: validation, error translation (local only)
├── data/       schematics.json
└── web/        static frontend (native ES modules, no build step)
scripts/
├── build_pages.py   builds the static site into dist/
└── pages/           browser-only api.js and Pyodide worker.js
.github/workflows/   GitHub Pages deployment
docs/               math write-up
tests/              unit and API tests
```

Dependencies point one way: `api` -> `services` -> `core`. `core` imports nothing else
from the package.

### Adding a trap or material

1. Add it to `src/backpack_optimizer/data/schematics.json` (ids are lowercase snake_case).
2. Add `<id>.webp` to `web/static/img/traps/` or `web/static/img/materials/`.

The solver, API and UI pick it up automatically. Missing images fall back to initials.

## Deployment (GitHub Pages)

Pages only serves static files, so the hosted site has no server. The build swaps the
HTTP client for one that talks to a Web Worker running the Python code in Pyodide.

```bash
python scripts/build_pages.py            # writes dist/
python -m http.server -d dist 8765       # preview at http://localhost:8765
```

The build copies the frontend, turns `schematics.json` into `static/data/catalog.json`,
zips `core/` and `services/` for the worker, and replaces `api.js` with the browser
version from `scripts/pages/`. `dist/` is git-ignored and never committed.

Deployment is automatic: every push to `main` runs `.github/workflows/pages.yml`, which
builds the site and publishes it. One-time setup: **Settings -> Pages -> Source: GitHub
Actions**.

Notes:

- Pyodide and its packages load from the jsDelivr CDN, so the hosted site needs internet access.
- Asset URLs are relative, so the site works under the `/stw-backpack-optimizer/` path that Pages uses.
- Local development is unchanged and still uses FastAPI.

## API (local server only)

The hosted site has no HTTP API. When running locally, interactive docs are served at
`/docs`.

| Method | Path | Description |
|---|---|---|
| GET | `/api/catalog` | Stack limits, materials, traps and recipes |
| POST | `/api/plan` | Computes the plan for the given inventory |

`POST /api/plan` request:

```json
{ "stock": { "planks": 1000 }, "traps": { "broadside": 20 } }
```

Keys are material and trap ids from `/api/catalog`; omitted ids count as 0. The response
holds the slot counts (`slots_before`, `slots_after`, `slots_freed`), the plan
(`kept`, `recycle`, `craft`, `holdings`), the materials (`pool`, `recycled`, `remaining`),
`alternatives` for same-recipe traps, and `optimal`. Errors: `422` for unknown ids or
out-of-range counts, `503` if no plan could be found.

`optimal` is `false` when the solver hit its time limit. The plan is still valid and
never worse than your current inventory, but a better one may exist.

## Versioning

[Semantic Versioning](https://semver.org). See [CHANGELOG.md](CHANGELOG.md) for release notes.

## License

This project is open source and available under the [MIT License](LICENSE).
