// Pin a Pyodide version; check https://pyodide.org for the latest.
const PYODIDE = "https://cdn.jsdelivr.net/pyodide/v0.27.7/full/";
importScripts(`${PYODIDE}pyodide.js`);

const PY = `
import json, sys
from dataclasses import asdict
sys.path.insert(0, "/home/pyodide")
from backpack_optimizer.core.catalog import parse_catalog
from backpack_optimizer.core.optimizer import SolverError
from backpack_optimizer.services.planner import PlanInputError, compute_plan

catalog = None

def load(text):
    global catalog
    catalog = parse_catalog(json.loads(text))

def plan(text):
    req = json.loads(text)
    try:
        return json.dumps({"ok": asdict(compute_plan(catalog, req["stock"], req["traps"]))})
    except PlanInputError as exc:
        return json.dumps({"error": str(exc)})
    except SolverError:
        return json.dumps({"error": "Could not find a plan for this input."})
`;

let py;

async function init(catalogText) {
  const say = (text) => self.postMessage({ type: "progress", text });
  say("Downloading Python…");
  py = await loadPyodide({ indexURL: PYODIDE });
  say("Loading NumPy and SciPy…");
  await py.loadPackage(["numpy", "scipy"]);
  say("Starting the solver…");
  const zip = await (await fetch(new URL("../py/backpack_optimizer.zip", self.location))).arrayBuffer();
  py.unpackArchive(zip, "zip", { extractDir: "/home/pyodide" });
  py.runPython(PY);
  py.globals.get("load")(catalogText);
}

self.onmessage = async ({ data }) => {
  try {
    if (data.type === "init") {
      await init(data.catalog);
      self.postMessage({ type: "ready" });
    } else {
      const out = JSON.parse(py.globals.get("plan")(data.payload));
      self.postMessage({ type: "result", ...out });
    }
  } catch (err) {
    self.postMessage(data.type === "init"
      ? { type: "fatal", error: `Could not load the solver: ${err}` }
      : { type: "result", error: String(err) });
  }
};
