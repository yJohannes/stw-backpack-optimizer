# Deployment (GitHub Pages)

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
