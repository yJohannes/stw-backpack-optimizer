import { catalog } from "../catalog.js";
import { el } from "../lib/dom.js";
import { num, show } from "../lib/format.js";
import { activeValues, setAmount } from "../store.js";
import { recipe, tile } from "./tile.js";

/**
 * The left panel: one row per trap and material with linked Total / Stacks / Loose fields.
 * `onChange` fires after every edit.
 */
export function createInputs({ host, noMatch, onChange }) {
  const rows = { traps: {}, stock: {} };
  const sections = [];
  const filter = { query: "", ownedOnly: false };

  const getValue = (group, id) => activeValues()[group][id] || 0;

  function paint(group, id, skip = null) {
    const r = rows[group][id];
    const total = getValue(group, id);
    if (skip !== "full") r.full.value = show(total);
    if (skip !== "stacks") r.stacks.value = show(Math.floor(total / r.limit));
    if (skip !== "over") r.over.value = show(total % r.limit);
    r.row.classList.toggle("has", total > 0);
  }

  function paintAll() {
    for (const group of Object.keys(rows)) for (const id of Object.keys(rows[group])) paint(group, id);
  }

  function commit(group, id, total, skip = null) {
    setAmount(group, id, total);
    paint(group, id, skip);
    onChange();
  }

  function field(input, onClear) {
    const x = el("button", { type: "button", class: "x", tabindex: "-1", "aria-label": "Clear" }, "×");
    x.addEventListener("click", () => { onClear(); input.focus(); });
    return el("div", { class: "field" }, input, x);
  }

  function buildRow(group, item, limit, category) {
    const kind = group === "traps" ? "traps" : "materials";
    const mk = (label) => el("input", {
      type: "text", inputmode: "numeric", autocomplete: "off", spellcheck: "false",
      placeholder: "0", "aria-label": `${item.name} ${label}`,
    });
    const full = mk("total amount"), stacks = mk("stacks"), over = mk("loose");
    const get = () => getValue(group, item.id);
    const set = (total, skip) => commit(group, item.id, total, skip);
    const stackPart = () => Math.floor(get() / limit) * limit;

    const minus = el("button", { type: "button", class: "step", "aria-label": `Remove a stack of ${item.name}` }, "−");
    const plus = el("button", { type: "button", class: "step", "aria-label": `Add a stack of ${item.name}` }, "+");

    const nameline = el("div", { class: "nameline" }, el("div", { class: "name", title: item.name }, item.name));
    if (group === "traps") nameline.append(recipe(item));

    const row = el("div", { class: "row" },
      tile(kind, item, category),
      el("div", {},
        nameline,
        el("div", { class: "fields" },
          field(full, () => set(0)),
          el("div", { class: "stepper" }, minus, field(stacks, () => set(get() % limit)), plus),
          field(over, () => set(stackPart())))));

    rows[group][item.id] = { row, full, stacks, over, limit };

    full.addEventListener("input", () => set(num(full.value), "full"));
    full.addEventListener("keydown", (e) => {
      if (e.key !== "ArrowUp" && e.key !== "ArrowDown") return;
      e.preventDefault();
      set(get() + (e.key === "ArrowUp" ? 1 : -1) * (e.shiftKey ? 10 : 1));
    });
    stacks.addEventListener("input", () => set(num(stacks.value) * limit + (get() % limit), "stacks"));
    over.addEventListener("input", () => {
      const o = Math.min(num(over.value), limit - 1);
      if (over.value !== "") over.value = String(o);
      set(stackPart() + o, "over");
    });
    for (const input of [full, stacks, over]) {
      input.addEventListener("blur", () => paint(group, item.id));
      input.addEventListener("focus", () => input.select());
    }
    minus.addEventListener("click", () => set(Math.max(0, Math.floor(get() / limit) - 1) * limit + (get() % limit)));
    plus.addEventListener("click", () => set((Math.floor(get() / limit) + 1) * limit + (get() % limit)));
    return { row, item, group };
  }

  function makeSection(title, subs) {
    const box = el("div", { class: "section" }, el("h2", { class: "section-title" }, title));
    const blocks = subs.map(({ head, entries }) => {
      const b = el("div", { class: "block" });
      if (head) b.append(head);
      entries.forEach((e) => b.append(e.row));
      box.append(b);
      return { box: b, entries };
    });
    host.append(box);
    sections.push({ box, blocks });
  }

  function build() {
    host.append(el("div", { class: "cols" },
      el("div"),
      el("div", { class: "fields" },
        el("div", {}, "Total"), el("div", {}, "Stacks"), el("div", {}, "Loose"))));

    const categories = [...new Set(catalog.traps.map((t) => t.category))];
    makeSection("Traps", categories.map((cat) => ({
      head: el("div", { class: `subhead ${cat}` }, `${cat} traps`),
      entries: catalog.traps.filter((t) => t.category === cat)
        .map((t) => buildRow("traps", t, catalog.limits.trap, cat)),
    })));
    makeSection("Materials", [{
      head: null,
      entries: catalog.materials.map((m) => buildRow("stock", m, catalog.limits.material, "material")),
    }]);
  }

  function applyFilter() {
    const q = filter.query.trim().toLowerCase();
    for (const sec of sections) {
      let any = false;
      for (const b of sec.blocks) {
        let visible = 0;
        for (const { row, item, group } of b.entries) {
          const ok = (!q || item.name.toLowerCase().includes(q))
            && (!filter.ownedOnly || getValue(group, item.id) > 0);
          row.hidden = !ok;
          if (ok) visible++;
        }
        b.box.hidden = visible === 0;
        any = any || visible > 0;
      }
      sec.box.hidden = !any;
    }
    noMatch.hidden = sections.some((s) => !s.box.hidden);
  }

  build();
  return {
    paintAll,
    applyFilter,
    setQuery(q) { filter.query = q; applyFilter(); },
    setOwnedOnly(v) { filter.ownedOnly = v; applyFilter(); },
  };
}
