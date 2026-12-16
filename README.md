# STW Trap Optimizer

Given the traps and materials you own, finds the crafting plan that uses the fewest
inventory slots. All owned traps are recycled (100% return) and pooled with your
materials, then an integer program picks what to craft. Traps that share a recipe are
treated as one choice, so nothing is recycled just to be crafted again.

## Run

```bash
poetry install
poetry run backpack-optimizer        # http://127.0.0.1:8000
```

Settings come from environment variables: `STW_HOST`, `STW_PORT`, `STW_RELOAD=1`.

## Develop

```bash
poetry run pytest
poetry run ruff check . && poetry run ruff format --check .
poetry run mypy src
poetry run uvicorn backpack_optimizer.api.app:create_app --factory --reload
```

## Add a trap or material

1. Add it to `src/backpack_optimizer/data/schematics.json` (ids are lowercase snake_case).
2. Drop `<id>.webp` into `web/static/img/traps/` or `web/static/img/materials/`.

The solver, API and UI pick it up automatically. Missing images fall back to initials.

## API

| Method | Path | Description |
|---|---|---|
| GET | `/api/catalog` | Stack limits, materials, traps and recipes |
| POST | `/api/plan` | Body `{"stock": {id: n}, "traps": {id: n}}` returns the plan |

## Structure

- `core/`: pure logic (models, slot math, ILP). No I/O.
- `services/`: use cases built on `core`.
- `api/`: FastAPI layer. Thin, validates and translates errors.
- `web/`: static frontend, native ES modules, no build step.
