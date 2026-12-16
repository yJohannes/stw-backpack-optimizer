# Fortnite: STW Backpack Optimizer

<p align="center">
  <img src="assets/stw-backpack-optimizer.png" width="800" alt="stw-backpackoptimizer screenshot">
</p>

**[> Try the live site <](https://yJohannes.github.io/stw-backpack-optimizer)**

Frees up inventory slots in Fortnite: Save the World using integer linear programming (ILP). Enter the traps and materials you
own and the tool works out what to recycle and craft so your backpack takes up as few
slots as possible.

> Unofficial fan project. Not affiliated with or endorsed by Epic Games. Fortnite and
> Save the World are trademarks of Epic Games, Inc.

## How it works

Material stacks hold 999 and trap stacks hold 200, so a half-empty stack wastes a whole
slot. The optimizer recycles every trap you own, pools
that with your loose materials, and uses an integer linear program to choose the crafting
plan that ends with the fewest slots. Traps that share a recipe are treated as one choice,
so nothing is recycled just to be crafted again.

The model is explained in [docs/math.md](docs/math.md).

## Features

- Linked **Total / Stacks / Loose** inputs for every trap and material
- Plan split into **Keep, Recycle and Craft**, plus leftover materials
- Same-recipe traps shown side by side so you can pick either
- Summary of your total materials if everything were recycled
- Saved, named configurations in your browser for comparing setups
- Copy plan to clipboard

## Two ways to run it

| | Hosted (GitHub Pages) | Local (FastAPI) |
|---|---|---|
| Where the solver runs | In your browser, via [Pyodide](https://pyodide.org) | On a Python server |
| Needs | A modern browser and internet access | Python and Poetry |
| Initial load | Downloads Python, NumPy and SciPy (tens of MB), then cached | Instant |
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

For more information, see the documentation.


## Versioning

[Semantic Versioning](https://semver.org). See [CHANGELOG.md](CHANGELOG.md) for release notes.

## AI disclosure

Claude and ChatGPT were used as development assistants for coding, debugging and documentation.

## License

This project is open source and available under the [MIT License](LICENSE).
