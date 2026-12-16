import { catalog } from "../catalog.js";
import { el } from "../lib/dom.js";
import { breakdown, slotsFor } from "../lib/format.js";
import { recipe, tile } from "./tile.js";

export function renderMessage(host, cls, text) {
  host.replaceChildren(el("div", { class: cls }, text));
}

/** Alternatives at 75% size to the left of the main tile, separated by "/". */
function trapGroup(trap, alts) {
  const g = el("div", { class: "tgroup" });
  for (const id of alts) {
    const a = catalog.trapById[id];
    g.append(tile("traps", a, a.category, 42), el("span", { class: "slash" }, "/"));
  }
  g.append(tile("traps", trap, trap.category, 56));
  return g;
}

function outRow(trap, n, alts = []) {
  const limit = catalog.limits.trap;
  const slots = slotsFor(n, limit);
  const sub = [breakdown(n, limit), `${slots} slot${slots === 1 ? "" : "s"}`].filter(Boolean).join(" · ");
  const label = el("div", {}, el("div", { class: "name", title: trap.name }, trap.name));
  if (alts.length) {
    label.append(el("div", { class: "alt" }, `or ${alts.map((id) => catalog.trapById[id].name).join(" / ")}`));
  }
  label.append(recipe(trap, 18));
  return el("div", { class: "out-row" },
    trapGroup(trap, alts),
    label,
    el("div", {}, el("div", { class: "qty" }, n.toLocaleString()), el("div", { class: "sub" }, sub)));
}

function chips(entries) {
  const wrap = el("div", { class: "chips" });
  for (const [id, n] of entries) {
    const m = catalog.matById[id];
    wrap.append(el("div", { class: "chip" },
      tile("materials", m, "material", 40),
      el("div", {},
        el("div", { class: "n" }, n.toLocaleString()),
        el("div", { class: "l", title: m.name }, m.name))));
  }
  return wrap;
}

const stat = (label, value, cls = "") =>
  el("div", { class: `stat ${cls}` }, el("div", { class: "k" }, label), el("div", { class: "v" }, String(value)));

const stepTitle = (n, text) =>
  el("h2", { class: "step-title" }, el("span", { class: "badge" }, String(n)), text);

export function renderPlan(host, data) {
  const pick = (map) => catalog.traps.filter((t) => map[t.id] > 0);
  const rows = (map, withAlts) => pick(map).map((t) =>
    outRow(t, map[t.id], withAlts ? data.alternatives[t.id] || [] : []));

  const nodes = [el("div", { class: "stats" },
    stat("Slots now", data.slots_before),
    stat("After", data.slots_after),
    stat("Freed", data.slots_freed, "freed"))];

  if (!data.optimal) {
    nodes.push(el("div", { class: "warn" },
      "Time limit reached. This plan is good but might not be the best possible."));
  }

  if (data.slots_freed === 0) {
    nodes.push(el("div", { class: "note" }, "This inventory is already as compact as it gets."));
  }

  const pool = Object.entries(data.pool).filter(([, n]) => n > 0);
  if (pool.length) {
    nodes.push(el("div", { class: "sub-label" }, "Total materials · all traps recycled"), chips(pool));
  }

  let step = 1;
  if (pick(data.kept).length) nodes.push(stepTitle(step++, "Keep"), ...rows(data.kept, true));
  if (pick(data.recycle).length) {
    nodes.push(stepTitle(step++, "Recycle"), ...rows(data.recycle, false));
    const back = Object.entries(data.recycled).filter(([, n]) => n > 0);
    if (back.length) nodes.push(el("div", { class: "sub-label" }, "You get back"), chips(back));
  }
  nodes.push(stepTitle(step++, "Craft"));
  if (pick(data.craft).length) nodes.push(...rows(data.craft, true));
  else nodes.push(el("div", { class: "note" }, "Nothing to craft."));

  const left = Object.entries(data.remaining).filter(([, n]) => n > 0);
  nodes.push(stepTitle(step++, "Leftover materials"));
  nodes.push(left.length ? chips(left) : el("div", { class: "note" }, "Everything gets used."));

  host.replaceChildren(...nodes);
}

/** Plain-text version of a plan for the clipboard. */
export function planText(data, configName) {
  const lines = [`${configName}: ${data.slots_before} → ${data.slots_after} slots (freed ${data.slots_freed})`];
  const section = (title, map, byId, withAlts) => {
    const items = Object.entries(map).filter(([, n]) => n > 0);
    if (!items.length) return;
    lines.push("", `${title}:`);
    for (const [id, n] of items) {
      const alts = withAlts ? (data.alternatives[id] || []).map((a) => catalog.trapById[a].name) : [];
      lines.push(`  ${n}× ${byId[id].name}${alts.length ? ` (or ${alts.join(" / ")})` : ""}`);
    }
  };
  section("Keep", data.kept, catalog.trapById, true);
  section("Recycle", data.recycle, catalog.trapById, false);
  section("Craft", data.craft, catalog.trapById, true);
  section("Leftover", data.remaining, catalog.matById, false);
  return lines.join("\n");
}
