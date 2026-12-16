import { fetchPlan } from "./api.js";
import { planText, renderMessage, renderPlan } from "./components/plan.js";
import { PLAN_DEBOUNCE_MS } from "./constants.js";
import { activeConfig, activeValues } from "./store.js";

const EMPTY_HINT = "Enter the traps and materials you have. The best crafting plan shows up here.";

/** Owns fetching and rendering the plan, including debouncing and stale-response handling. */
export function createPlanController({ output, copyButton, jumpButton, statusText }) {
  let seq = 0;
  let controller = null;
  let timer = null;
  let last = null;

  function setBusy(busy) {
    document.body.classList.toggle("busy", busy);
    statusText.textContent = busy ? "Calculating…" : "Ready";
  }

  function showNothing(cls, text) {
    last = null;
    copyButton.disabled = true;
    jumpButton.textContent = "Plan ↓";
    renderMessage(output, cls, text);
  }

  async function run() {
    clearTimeout(timer);
    controller?.abort(); // cancel the request that is still in flight
    controller = new AbortController();
    const { signal } = controller;
    const mine = ++seq;
    const { traps, stock } = activeValues();
    if (!Object.keys(traps).length && !Object.keys(stock).length) {
      showNothing("empty", EMPTY_HINT);
      setBusy(false);
      return;
    }
    setBusy(true);
    try {
      const data = await fetchPlan(stock, traps, signal);
      if (mine !== seq) return; // a newer request superseded this one
      last = data;
      copyButton.disabled = false;
      jumpButton.textContent = `Plan · freed ${data.slots_freed} ↓`;
      renderPlan(output, data);
    } catch (err) {
      if (err.name === "AbortError") return; // superseded on purpose
      if (mine === seq) showNothing("error", err.message);
    } finally {
      if (mine === seq) setBusy(false);
    }
  }

  async function copy() {
    if (!last) return;
    try {
      await navigator.clipboard.writeText(planText(last, activeConfig().name));
      copyButton.textContent = "Copied!";
    } catch {
      copyButton.textContent = "Copy failed";
    }
    setTimeout(() => { copyButton.textContent = "Copy plan"; }, 1400);
  }

  return {
    runNow: run,
    schedule() { clearTimeout(timer); timer = setTimeout(run, PLAN_DEBOUNCE_MS); },
    copy,
  };
}
