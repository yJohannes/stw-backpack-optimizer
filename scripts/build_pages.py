"""Build the static GitHub Pages site into dist/."""
import shutil
import zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
PKG = ROOT / "src" / "backpack_optimizer"
OUT = ROOT / "dist"
OVERRIDES = ROOT / "scripts" / "pages"


def main() -> None:
    shutil.rmtree(OUT, ignore_errors=True)
    shutil.copytree(PKG / "web", OUT, ignore=shutil.ignore_patterns("__pycache__"))

    static = OUT / "static"
    (static / "data").mkdir()
    shutil.copy(PKG / "data" / "schematics.json", static / "data" / "catalog.json")

    # browser versions of api.js + the worker replace the HTTP client
    for name in ("api.js", "worker.js"):
        shutil.copy(OVERRIDES / name, static / "js" / name)

    # the pure-Python core, no web or FastAPI code
    (static / "py").mkdir()
    with zipfile.ZipFile(static / "py" / "backpack_optimizer.zip", "w", zipfile.ZIP_DEFLATED) as z:
        z.write(PKG / "__init__.py", "backpack_optimizer/__init__.py")
        for sub in ("core", "services"):
            for f in (PKG / sub).rglob("*.py"):
                z.write(f, f.relative_to(PKG.parent).as_posix())

    (OUT / ".nojekyll").touch()
    print(f"Built {OUT}")


if __name__ == "__main__":
    main()
