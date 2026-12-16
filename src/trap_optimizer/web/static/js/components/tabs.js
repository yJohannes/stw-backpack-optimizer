import { el } from "../lib/dom.js";
import {
  activeConfig, addConfig, configs, emptyValues, nextName, renameActive, switchTo,
} from "../store.js";

/** Saved-config tabs. `onChange` fires after the active config switches or is added. */
export function createTabs({ host, deleteButton, onChange }) {
  function activeTab(config) {
    const input = el("input", {
      class: "tab-name", type: "text", value: config.name, maxlength: "40",
      spellcheck: "false", "aria-label": "Configuration name",
    });
    const fit = () => { input.style.width = `${Math.max(6, input.value.length + 1)}ch`; };
    fit();
    input.addEventListener("input", () => { renameActive(input.value); fit(); });
    input.addEventListener("blur", () => {
      if (!activeConfig().name.trim()) {
        renameActive(nextName());
        input.value = activeConfig().name;
        fit();
      }
    });
    input.addEventListener("keydown", (e) => { if (e.key === "Enter") input.blur(); });
    return el("div", { class: "tab active" }, input);
  }

  function render() {
    host.replaceChildren();
    const currentId = activeConfig().id;
    for (const c of configs()) {
      if (c.id === currentId) {
        host.append(activeTab(c));
      } else {
        const b = el("button", { class: "tab", type: "button" }, c.name || "Untitled");
        b.addEventListener("click", () => { switchTo(c.id); onChange(); });
        host.append(b);
      }
    }
    const add = el("button", {
      class: "tab tab-add", type: "button", title: "New configuration", "aria-label": "New configuration",
    }, "+");
    add.addEventListener("click", () => { addConfig(nextName(), emptyValues()); onChange(); });
    host.append(add);

    deleteButton.disabled = configs().length < 2;
    host.querySelector(".active")?.scrollIntoView({ inline: "nearest", block: "nearest" });
  }

  return { render };
}
