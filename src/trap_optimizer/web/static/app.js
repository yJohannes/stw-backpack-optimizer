"use strict";

const MAX = 1_000_000;
const STORE_KEY = "stw-crafting:v2";
const OLD_KEY = "stw-crafting:v1";
const GROUPS = ["traps", "stock"];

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
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const emptyValues = () => ({ traps: {}, stock: {} });

const state = {
  catalog: null, matById: {}, trapById: {},
  store: null,            // { activeId, configs: [{id, name, values}] }
  values: emptyValues(),  // reference to the active config's values
  rows: { traps: {}, stock: {} },
  sections: [],
  query: "", ownedOnly: false,
  seq: 0, timer: null, lastPlan: null,
};

/* ---------- saved configurations ---------- */
function sanitize(v) {
  const out = emptyValues();
  for (const g of GROUPS) {
    const known = g === "traps" ? state.trapById : state.matById;
    for (const [id, n] of Object.entries((v && v[g]) || {})) {
      const k = Math.min(Math.floor(Number(n)) || 0, MAX);
      if (known[id] && k > 0) out[g][id] = k;
    }
  }
  return out;
}

function loadStore() {
  let s = null;
  try { s = JSON.parse(localStorage.getItem(STORE_KEY)); } catch { /* ignore */ }
  if (s && Array.isArray(s.configs) && s.configs.length) {
    s.configs = s.configs.map((c, i) => ({
      id: String(c.id || uid()),
      name: String(c.name || `Config ${i + 1}`),
      values: sanitize(c.values),
    }));
    if (!s.configs.some((c) => c.id === s.activeId)) s.activeId = s.configs[0].id;
    return s;
  }
  let legacy = emptyValues();
  try { legacy = sanitize(JSON.parse(localStorage.getItem(OLD_KEY))); } catch { /* ignore */ }
  const c = { id: uid(), name: "Config 1", values: legacy };
  return { activeId: c.id, configs: [c] };
}

function persist() {
  try { localStorage.setItem(STORE_KEY, JSON.stringify(state.store)); } catch { /* ignore */ }
}

const active = () => state.store.configs.find((c) => c.id === state.store.activeId);

function nextName() {
  const used = new Set(state.store.configs.map((c) => c.name));
  for (let n = 1; ; n++) if (!used.has(`Config ${n}`)) return `Config ${n}`;
}

function activate(id) {
  state.store.activeId = id;
  state.values = active().values;
  persist();
  renderTabs();
  paintAll();
  applyFilter();
  refresh();
}

function addConfig(name, values) {
  const c = { id: uid(), name, values };
  state.store.configs.push(c);
  activate(c.id);
}

function renderTabs() {
  const host = $("#tabs");
  host.replaceChildren();
  for (const c of state.store.configs) {
    if (c.id === state.store.activeId) {
      const input = el("input", {
        class: "tab-name", type: "text", value: c.name, maxlength: "40",
        spellcheck: "false", "aria-label": "Configuration name",
      });
      const fit = () => { input.style.width = `${Math.max(6, input.value.length + 1)}ch`; };
      fit();
      input.addEventListener("input", () => { c.name = input.value; fit(); persist(); });
      input.addEventListener("blur", () => {
        if (!c.name.trim()) { c.name = nextName(); input.value = c.name; fit(); persist(); }
      });
      input.addEventListener("keydown", (e) => { if (e.key === "Enter") input.blur(); });
      host.append(el("div", { class: "tab active" }, input));
    } else {
      const b = el("button", { class: "tab", type: "button" }, c.name || "Untitled");
      b.addEventListener("click", () => activate(c.id));
      host.append(b);
    }
  }
  const add = el("button", { class: "tab tab-add", type: "button", title: "New configuration", "aria-label": "New configuration" }, "+");
  add.addEventListener("click", () => addConfig(nextName(), emptyValues()));
  host.append(add);
  $("#del").disabled = state.store.configs.length < 2;
  host.querySelector(".active")?.scrollIntoView({ inline: "nearest", block: "nearest" });
}

function duplicateConfig() {
  addConfig(`${active().name} copy`.slice(0, 40), JSON.parse(JSON.stringify(state.values)));
}

function deleteConfig() {
  const { configs } = state.store;
  if (configs.length < 2) return;
  if (!confirm(`Delete "${active().name}"?`)) return;
  const i = configs.findIndex((c) => c.id === state.store.activeId);
  configs.splice(i, 1);
  activate(configs[Math.min(i, configs.length - 1)].id);
}

function clearAll() {
  const any = GROUPS.some((g) => Object.keys(state.values[g]).length);
  if (any && !confirm("Clear every value in this configuration?")) return;
  for (const g of GROUPS) for (const id of Object.keys(state.values[g])) delete state.values[g][id];
  paintAll();
  applyFilter();
  touch();
}

/* ---------- icons & tiles ---------- */
function tile(kind, item, category, size) {
  const cls = kind === "traps" ? category : "material";
  const t = el("div", { class: `tile ${cls}`, "data-initials": initials(item.name), title: item.name });
  if (size) t.style.setProperty("--s", `${size}px`);
  const img = el("img", { src: `/static/img/${kind}/${item.id}.webp`, alt: "", loading: "lazy" });
  img.addEventListener("error", () => { img.remove(); t.classList.add("noimg"); });
  t.append(img);
  return t;
}

function icon(mat, size) {
  const s = el("span", { class: "ico", "data-initials": initials(mat.name) });
  s.style.setProperty("--s", `${size}px`);
  const img = el("img", { src: `/static/img/materials/${mat.id}.webp`, alt: "", loading: "lazy" });
  img.addEventListener("error", () => { img.remove(); s.classList.add("noimg"); });
  s.append(img);
  return s;
}

/** Game-style cost line: amount, then a small material icon. */
function recipe(trap, size = 20) {
  const wrap = el("div", { class: "recipe" });
  for (const [mid, n] of Object.entries(trap.materials)) {
    const m = state.matById[mid];
    wrap.append(el("span", { class: "ing", title: `${n} × ${m.name}` }, el("b", {}, String(n)), icon(m, size)));
  }
  return wrap;
}

/* ---------- input rows ---------- */
const getValue = (group, id) => state.values[group][id] || 0;

function paint(group, id, skip) {
  const r = state.rows[group][id];
  const total = getValue(group, id);
  if (skip !== "full") r.full.value = show(total);
  if (skip !== "stacks") r.stacks.value = show(Math.floor(total / r.limit));
  if (skip !== "over") r.over.value = show(total % r.limit);
  r.row.classList.toggle("has", total > 0);
}

function paintAll() {
  for (const g of GROUPS) for (const id of Object.keys(state.rows[g])) paint(g, id, null);
}

function setValue(group, id, total, skip) {
  total = Math.max(0, Math.min(total, MAX));
  if (total) state.values[group][id] = total;
  else delete state.values[group][id];
  paint(group, id, skip);
  touch();
}

function touch() {
  persist();
  clearTimeout(state.timer);
  state.timer = setTimeout(refresh, 250);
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
  const full = mk("total amount"), stacks = mk("stacks"), over = mk("extra");
  const get = () => getValue(group, item.id);
  const set = (t, skip) => setValue(group, item.id, t, skip);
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
        field(full, () => set(0, null)),
        el("div", { class: "stepper" }, minus, field(stacks, () => set(get() % limit, null)), plus),
        field(over, () => set(stackPart(), null)))));

  state.rows[group][item.id] = { row, full, stacks, over, limit };

  full.addEventListener("input", () => set(num(full.value), "full"));
  full.addEventListener("keydown", (e) => {
    if (e.key !== "ArrowUp" && e.key !== "ArrowDown") return;
    e.preventDefault();
    const d = (e.key === "ArrowUp" ? 1 : -1) * (e.shiftKey ? 10 : 1);
    set(get() + d, null);
  });
  stacks.addEventListener("input", () => set(num(stacks.value) * limit + (get() % limit), "stacks"));
  over.addEventListener("input", () => {
    const o = Math.min(num(over.value), limit - 1);
    if (over.value !== "") over.value = String(o);
    set(stackPart() + o, "over");
  });
  for (const input of [full, stacks, over]) {
    input.addEventListener("blur", () => paint(group, item.id, null));
    input.addEventListener("focus", () => input.select());
  }
  minus.addEventListener("click", () => set(Math.max(0, Math.floor(get() / limit) - 1) * limit + (get() % limit), null));
  plus.addEventListener("click", () => set((Math.floor(get() / limit) + 1) * limit + (get() % limit), null));
  return { row, item, group };
}

function buildInputs() {
  const { catalog } = state;
  const host = $("#inputs");
  host.append(el("div", { class: "cols" },
    el("div"),
    el("div", { class: "fields" },
      el("div", {}, "Total"), el("div", {}, "Stacks"), el("div", {}, "Extra"))));

  const makeSection = (title, subs) => {
    const box = el("div", { class: "section" }, el("h2", { class: "section-title" }, title));
    const blocks = subs.map(({ head, entries }) => {
      const b = el("div", { class: "block" });
      if (head) b.append(head);
      entries.forEach((e) => b.append(e.row));
      box.append(b);
      return { box: b, entries };
    });
    host.append(box);
    state.sections.push({ box, blocks });
  };

  const cats = [...new Set(catalog.traps.map((t) => t.category))];
  makeSection("Traps", cats.map((cat) => ({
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
  const q = state.query.trim().toLowerCase();
  for (const sec of state.sections) {
    let any = false;
    for (const b of sec.blocks) {
      let visible = 0;
      for (const { row, item, group } of b.entries) {
        const ok = (!q || item.name.toLowerCase().includes(q))
          && (!state.ownedOnly || getValue(group, item.id) > 0);
        row.hidden = !ok;
        if (ok) visible++;
      }
      b.box.hidden = visible === 0;
      any = any || visible > 0;
    }
    sec.box.hidden = !any;
  }
  $("#no-match").hidden = state.sections.some((s) => !s.box.hidden);
}

/* ---------- API ---------- */
async function refresh() {
  const seq = ++state.seq;
  const { traps, stock } = state.values;
  if (!Object.keys(traps).length && !Object.keys(stock).length) {
    state.lastPlan = null;
    $("#copy").disabled = true;
    $("#jump").textContent = "Plan ↓";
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
    if (seq !== state.seq) return;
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

const slotsFor = (n, limit) => Math.ceil(n / limit);
const breakdown = (n, limit) => (n >= limit ? `${Math.floor(n / limit)} × ${limit} + ${n % limit}` : "");

/** Alternatives at 75% size to the left of the main tile, separated by "/". */
function trapGroup(trap, alts) {
  const g = el("div", { class: "tgroup" });
  for (const id of alts) {
    const a = state.trapById[id];
    g.append(tile("traps", a, a.category, 42), el("span", { class: "slash" }, "/"));
  }
  g.append(tile("traps", trap, trap.category, 56));
  return g;
}

function outRow(trap, n, alts = []) {
  const { limits } = state.catalog;
  const sub = [breakdown(n, limits.trap), `${slotsFor(n, limits.trap)} slot${slotsFor(n, limits.trap) === 1 ? "" : "s"}`]
    .filter(Boolean).join(" · ");
  const label = el("div", {}, el("div", { class: "name", title: trap.name }, trap.name));
  if (alts.length) {
    label.append(el("div", { class: "alt" }, `or ${alts.map((id) => state.trapById[id].name).join(" / ")}`));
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
    const m = state.matById[id];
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

function renderPlan(data) {
  state.lastPlan = data;
  $("#copy").disabled = false;
  $("#jump").textContent = `Plan · freed ${data.slots_freed} ↓`;

  const pick = (map) => state.catalog.traps.filter((t) => map[t.id] > 0);
  const rows = (map, withAlts) => pick(map).map((t) =>
    outRow(t, map[t.id], withAlts ? data.alternatives[t.id] || [] : []));

  const nodes = [el("div", { class: "stats" },
    stat("Slots now", data.slots_before),
    stat("After", data.slots_after),
    stat("Freed", data.slots_freed, "freed"))];
  if (data.slots_freed === 0) {
    nodes.push(el("div", { class: "note" }, "This inventory is already as compact as it gets."));
  }

  let step = 1;
  if (pick(data.kept).length) {
    nodes.push(stepTitle(step++, "Keep"), ...rows(data.kept, true));
  }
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

  $("#output").replaceChildren(...nodes);
}

function planText(data) {
  const lines = [`${active().name}: ${data.slots_before} → ${data.slots_after} slots (freed ${data.slots_freed})`];
  const section = (title, map, byId, withAlts) => {
    const items = Object.entries(map).filter(([, n]) => n > 0);
    if (!items.length) return;
    lines.push("", `${title}:`);
    for (const [id, n] of items) {
      const alts = withAlts ? (data.alternatives[id] || []).map((a) => state.trapById[a].name) : [];
      lines.push(`  ${n}× ${byId[id].name}${alts.length ? ` (or ${alts.join(" / ")})` : ""}`);
    }
  };
  section("Keep", data.kept, state.trapById, true);
  section("Recycle", data.recycle, state.trapById, false);
  section("Craft", data.craft, state.trapById, true);
  section("Leftover", data.remaining, state.matById, false);
  return lines.join("\n");
}

async function copyPlan() {
  if (!state.lastPlan) return;
  const btn = $("#copy");
  try {
    await navigator.clipboard.writeText(planText(state.lastPlan));
    btn.textContent = "Copied!";
  } catch {
    btn.textContent = "Copy failed";
  }
  setTimeout(() => { btn.textContent = "Copy plan"; }, 1400);
}

/* ---------- init ---------- */
async function init() {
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

  state.store = loadStore();
  state.values = active().values;

  buildInputs();
  renderTabs();
  paintAll();
  applyFilter();

  $("#dup").addEventListener("click", duplicateConfig);
  $("#del").addEventListener("click", deleteConfig);
  $("#clear").addEventListener("click", clearAll);
  $("#copy").addEventListener("click", copyPlan);
  $("#search").addEventListener("input", (e) => { state.query = e.target.value; applyFilter(); });
  $("#owned").addEventListener("change", (e) => { state.ownedOnly = e.target.checked; applyFilter(); });

  persist();
  refresh();
}

init();
