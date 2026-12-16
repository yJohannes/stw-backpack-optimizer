# Development

## Setup

See the [README](../README.md#running-locally) for installation.

Optionally set these environment variables before starting:

| Variable | Default | Description |
|---|---|---|
| `BPO_HOST` | `127.0.0.1` | Interface to bind to |
| `BPO_PORT` | `8000` | Port to listen on |
| `BPO_RELOAD` | off | `1` enables auto-reload for development |

## Development commands

```bash
poetry run pytest
poetry run ruff check . && poetry run ruff format --check .
poetry run mypy src
poetry run uvicorn backpack_optimizer.api.app:create_app --factory --reload
```

## Project structure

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

## Architecture

Dependencies point one way:
`api` -> `services` -> `core`.

`core` imports nothing else from the package.

## Adding a trap or material

1. Add it to `src/backpack_optimizer/data/schematics.json` (ids are lowercase snake_case).
2. Add `<id>.webp` to `web/static/img/traps/` or `web/static/img/materials/`.

The solver, API and UI pick it up automatically. Missing images fall back to initials.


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
