import { fetchCatalog } from "./api.js";
import { setCatalog } from "./catalog.js";
import { createInputs } from "./components/inputs.js";
import { renderMessage } from "./components/plan.js";
import { createTabs } from "./components/tabs.js";
import { createTips } from "./components/tips.js";
import { $ } from "./lib/dom.js";
import { createPlanController } from "./plan-controller.js";
import {
  activeConfig, clearActiveValues, deleteActive, duplicateActive, hasAnyValues, initStore,
} from "./store.js";

async function init() {
  try {
    setCatalog(await fetchCatalog());
  } catch (err) {
    renderMessage($("#output"), "error", err.message);
    return;
  }
  initStore();

  const plan = createPlanController({
    output: $("#output"),
    copyButton: $("#copy"),
    jumpButton: $("#jump"),
    statusText: $("#status-text"),
  });
  const inputs = createInputs({
    host: $("#inputs"),
    noMatch: $("#no-match"),
    onChange: plan.schedule,
  });

  const tabs = createTabs({
    host: $("#tabs"), addButton: $("#add"), deleteButton: $("#del"), onChange: syncAll,
  });

  /** Re-render everything from the active config. */
  function syncAll() {
    tabs.render();
    inputs.paintAll();
    inputs.applyFilter();
    plan.runNow();
  }

  $("#dup").addEventListener("click", () => { duplicateActive(); syncAll(); });
  $("#del").addEventListener("click", () => {
    if (!confirm(`Delete "${activeConfig().name}"?`)) return;
    if (deleteActive()) syncAll();
  });
  $("#clear").addEventListener("click", () => {
    if (hasAnyValues() && !confirm("Clear every value in this configuration?")) return;
    clearActiveValues();
    inputs.paintAll();
    inputs.applyFilter();
    plan.schedule();
  });
  $("#copy").addEventListener("click", plan.copy);
  $("#search").addEventListener("input", (e) => inputs.setQuery(e.target.value));
  $("#owned").addEventListener("change", (e) => inputs.setOwnedOnly(e.target.checked));

  createTips({ box: $("#tips"), closeButton: $("#tips-close"), toggleButton: $("#tips-toggle") });

  syncAll();
}

init();
