"use strict";

const MAX = 1_000_000;
const STORE_KEY = "stw-crafting:v1";

const $ = (sel) => document.querySelector(sel);

function el(tag, props = {}, ...kids) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (k === "class") node.className = v;
    else node.setAttribute(k, v);
  }
  node.append(...kids.filter((k) => k !== null && k !== undefined));
  return node;
}

const num = (s) => {
  const digits = String(s).replace(/\D/g, "");
  return digits ? Math.min(parseInt(digits, 10), MAX) : 0;
};
const show = (n) => (n ? String(n) : "");
const initials = (name) =>
  name.split(/\s+/).slice(0, 2).map((w) => w[0]).join("").toUpperCase();

const state = {
  catalog: null,
  matById: {},
  trapById: {},
  values: { traps: {}, stock: {} },
  rows: { traps: {}, stock: {} },
  seq: 0,
  timer: null,
};

/* ---------- tiles ---------- */
function tile(kind, item, category, size) {
  const cls = kind === "traps" ? category : "material";
  const t = el("div", { class: `tile ${cls}`, "data-initials": initials(item.name) });
  if (size) t.style.setProperty("--s", `${size}px`);
  const img = el("img", { src: `/static/img/${kind}/${item.id}.webp`, alt: "", loading: "lazy" });
  img.addEventListener("error", () => { img.remove(); t.classList.add("noimg"); });
  t.append(img);
  return t;
}

/* ---------- input rows ---------- */
function getValue(group, id) { return state.values[group][id] || 0; }

function setValue(group, id, total, skip) {
  total = Math.max(0, Math.min(total, MAX));
  if (total) state.values[group][id] = total;
  else delete state.values[group][id];

  const r = state.rows[group][id];
  if (skip !== "full") r.full.value = show(total);
  if (skip !== "stacks") r.stacks.value = show(Math.floor(total / r.limit));
  if (skip !== "over") r.over.value = show(total % r.limit);
  r.row.classList.toggle("has", total > 0);
  queueRefresh();
}

function buildRow(group, item, limit, category) {
  const kind = group === "traps" ? "traps" : "materials";
  const mk = (label) => el("input", {
    type: "text", inputmode: "numeric", autocomplete: "off", spellcheck: "false",
    placeholder: "0", "aria-label": `${item.name} ${label}`,
  });
  const full = mk("total amount"), stacks = mk("stacks"), over = mk("overflow");
  const minus = el("button", { type: "button", class: "step", "aria-label": `Remove a stack of ${item.name}` }, "−");
  const plus = el("button", { type: "button", class: "step", "aria-label": `Add a stack of ${item.name}` }, "+");

  const row = el("div", { class: "row" },
    tile(kind, item, category),
    el("div", {},
      el("div", { class: "name", title: item.name }, item.name),
      el("div", { class: "fields" }, full, el("div", { class: "stepper" }, minus, stacks, plus), over)));

  state.rows[group][item.id] = { row, full, stacks, over, limit };
  const get = () => getValue(group, item.id);
  const set = (t, skip) => setValue(group, item.id, t, skip);

  full.addEventListener("input", () => set(num(full.value), "full"));
  stacks.addEventListener("input", () => set(num(stacks.value) * limit + (get() % limit), "stacks"));
  over.addEventListener("input", () => {
    const o = Math.min(num(over.value), limit - 1);
    if (over.value !== "") over.value = String(o);
    set(Math.floor(get() / limit) * limit + o, "over");
  });
  for (const input of [full, stacks, over]) {
    input.addEventListener("blur", () => set(get(), null)); // normalize display
    input.addEventListener("focus", () => input.select());
  }
  minus.addEventListener("click", () =>
    set(Math.max(0, Math.floor(get() / limit) - 1) * limit + (get() % limit), null));
  plus.addEventListener("click", () =>
    set((Math.floor(get() / limit) + 1) * limit + (get() % limit), null));
  return row;
}

function buildInputs() {
  const { catalog } = state;
  const host = $("#inputs");
  const colHeader = el("div", { class: "cols" },
    el("div"),
    el("div", { class: "fields" },
      el("div", {}, "Total"), el("div", {}, "Stacks"), el("div", {}, "Extra")));
  host.append(colHeader);

  host.append(el("h2", { class: "section-title" }, "Traps"));
  let lastCategory = null;
  for (const trap of catalog.traps) {
    if (trap.category !== lastCategory) {
      lastCategory = trap.category;
      host.append(el("div", { class: `subhead ${trap.category}` }, `${trap.category} traps`));
    }
    host.append(buildRow("traps", trap, catalog.limits.trap, trap.category));
  }

  host.append(el("h2", { class: "section-title" }, "Materials"));
  for (const mat of catalog.materials) {
    host.append(buildRow("stock", mat, catalog.limits.material, "material"));
  }
}

/* ---------- persistence ---------- */
function save() {
  try { localStorage.setItem(STORE_KEY, JSON.stringify(state.values)); } catch { /* ignore */ }
}
function restore() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORE_KEY) || "{}");
    for (const group of ["traps", "stock"]) {
      for (const [id, n] of Object.entries(saved[group] || {})) {
        if (state.rows[group][id]) setValue(group, id, Number(n) || 0, null);
      }
    }
  } catch { /* ignore */ }
}
function resetAll() {
  for (const group of ["traps", "stock"]) {
    for (const id of Object.keys(state.rows[group])) setValue(group, id, 0, null);
  }
}

/* ---------- API ---------- */
function queueRefresh() {
  save();
  clearTimeout(state.timer);
  state.timer = setTimeout(refresh, 250);
}

async function refresh() {
  const seq = ++state.seq;
  const { traps, stock } = state.values;
  if (!Object.keys(traps).length && !Object.keys(stock).length) {
    renderMessage("empty", "Enter the traps and materials you have. The best crafting plan shows up here.");
    document.body.classList.remove("busy");
    return;
  }
  document.body.classList.add("busy");
  $("#status-text").textContent = "Calculating…";
  try {
    const res = await fetch("/api/plan", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ stock, traps }),
    });
    const body = await res.json();
    if (!res.ok) throw new Error(typeof body.detail === "string" ? body.detail : "Invalid input.");
    if (seq !== state.seq) return; // stale response
    renderPlan(body);
  } catch (err) {
    if (seq === state.seq) renderMessage("error", err.message);
  } finally {
    if (seq === state.seq) {
      document.body.classList.remove("busy");
      $("#status-text").textContent = "Ready";
    }
  }
}

/* ---------- output ---------- */
function renderMessage(cls, text) {
  $("#output").replaceChildren(el("div", { class: cls }, text));
}

function breakdown(n, limit) {
  return n >= limit ? `${Math.floor(n / limit)} × ${limit} + ${n % limit}` : "";
}

function outRow(kind, item, category, n, limit, slots, alts = []) {
  const sub = [breakdown(n, limit), `${slots} slot${slots === 1 ? "" : "s"}`].filter(Boolean).join(" · ");
  const label = el("div", {},
    el("div", { class: "name", title: item.name }, item.name));
  if (alts.length) {
    label.append(el("div", { class: "alt" },
      `Same recipe, or craft: ${alts.map((id) => state.trapById[id].name).join(", ")}`));
  }
  return el("div", { class: "out-row" },
    tile(kind, item, category, 56),
    label,
    el("div", {},
      el("div", { class: "qty" }, n.toLocaleString()),
      el("div", { class: "sub" }, sub)));
}

function chips(entries) {
  const wrap = el("div", { class: "chips" });
  for (const [id, n] of entries) {
    const m = state.matById[id];
    wrap.append(el("div", { class: "chip" },
      tile("materials", m, "material", 44),
      el("div", {},
        el("div", { class: "n" }, n.toLocaleString()),
        el("div", { class: "l", title: m.name }, m.name))));
  }
  return wrap;
}

function stat(label, value, cls = "") {
  return el("div", { class: `stat ${cls}` },
    el("div", { class: "k" }, label), el("div", { class: "v" }, String(value)));
}

function stepTitle(n, text) {
  return el("h2", { class: "step-title" }, el("span", { class: "badge" }, String(n)), text);
}

const slotsFor = (n, limit) => Math.ceil(n / limit);

function renderPlan(data) {
  const { limits } = state.catalog;
  const pick = (map) => state.catalog.traps.filter((t) => map[t.id] > 0);
  const rows = (list, map, withAlts) => list.map((t) =>
    outRow("traps", t, t.category, map[t.id], limits.trap,
      slotsFor(map[t.id], limits.trap), withAlts ? data.alternatives[t.id] || [] : []));

  const nodes = [
    el("div", { class: "stats" },
      stat("Slots now", data.slots_before),
      stat("After", data.slots_after),
      stat("Freed", data.slots_freed, "freed")),
  ];
  if (data.slots_freed === 0) {
    nodes.push(el("div", { class: "note" }, "This inventory is already as compact as it gets."));
  }

  let step = 1;
  const recycle = pick(data.recycle), craft = pick(data.craft), kept = pick(data.kept);

  if (kept.length) {
    nodes.push(stepTitle(step++, "Keep"));
    nodes.push(...rows(kept, data.kept, true));
  }
  if (recycle.length) {
    nodes.push(stepTitle(step++, "Recycle"));
    nodes.push(...rows(recycle, data.recycle, false));
    const back = Object.entries(data.recycled).filter(([, n]) => n > 0);
    if (back.length) nodes.push(el("div", { class: "sub-label" }, "You get back"), chips(back));
  }
  nodes.push(stepTitle(step++, "Craft"));
  if (craft.length) nodes.push(...rows(craft, data.craft, true));
  else nodes.push(el("div", { class: "note" }, "Nothing to craft."));

  const left = Object.entries(data.remaining).filter(([, n]) => n > 0);
  nodes.push(stepTitle(step++, "Leftover materials"));
  nodes.push(left.length ? chips(left)
    : el("div", { class: "note" }, "Everything gets used."));

  $("#output").replaceChildren(...nodes);
}

/* ---------- init ---------- */
async function init() {
  $("#reset").addEventListener("click", resetAll);
  try {
    const res = await fetch("/api/catalog");
    if (!res.ok) throw new Error("Could not load the catalog.");
    state.catalog = await res.json();
  } catch (err) {
    renderMessage("error", err.message);
    return;
  }
  state.matById = Object.fromEntries(state.catalog.materials.map((m) => [m.id, m]));
  state.trapById = Object.fromEntries(state.catalog.traps.map((t) => [t.id, t]));
  buildInputs();
  restore();
  refresh();
}

init();
