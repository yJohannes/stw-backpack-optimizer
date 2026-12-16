import { catalog } from "./catalog.js";
import { GROUPS, MAX, STORE_KEY } from "./constants.js";
import { uid } from "./lib/format.js";

export const emptyValues = () => ({ traps: {}, stock: {} });

let store = null; // { activeId, configs: [{ id, name, values }] }

/** Drop unknown ids and bad numbers so stale saves can never cause a 422. */
function sanitize(values) {
  const out = emptyValues();
  for (const group of GROUPS) {
    const known = group === "traps" ? catalog.trapById : catalog.matById;
    for (const [id, n] of Object.entries((values && values[group]) || {})) {
      const k = Math.min(Math.floor(Number(n)) || 0, MAX);
      if (known[id] && k > 0) out[group][id] = k;
    }
  }
  return out;
}

function readStore() {
  try {
    const s = JSON.parse(localStorage.getItem(STORE_KEY));
    if (s && Array.isArray(s.configs) && s.configs.length) return s;
  } catch { /* ignore */ }
  return null;
}

export function persist() {
  try { localStorage.setItem(STORE_KEY, JSON.stringify(store)); } catch { /* ignore */ }
}

export function initStore() {
  const saved = readStore();
  if (saved) {
    store = {
      activeId: saved.activeId,
      configs: saved.configs.map((c, i) => ({
        id: String(c.id || uid()),
        name: String(c.name || `Config ${i + 1}`),
        values: sanitize(c.values),
      })),
    };
    if (!store.configs.some((c) => c.id === store.activeId)) {
      store.activeId = store.configs[0].id;
    }
  } else {
    const first = { id: uid(), name: "Config 1", values: emptyValues() };
    store = { activeId: first.id, configs: [first] };
  }
  persist();
}

export const configs = () => store.configs;
export const activeConfig = () => store.configs.find((c) => c.id === store.activeId);
export const activeValues = () => activeConfig().values;

export function nextName() {
  const used = new Set(store.configs.map((c) => c.name));
  for (let n = 1; ; n++) if (!used.has(`Config ${n}`)) return `Config ${n}`;
}

export function switchTo(id) {
  if (!store.configs.some((c) => c.id === id)) return;
  store.activeId = id;
  persist();
}

export function addConfig(name, values = emptyValues()) {
  const config = { id: uid(), name, values };
  store.configs.push(config);
  store.activeId = config.id;
  persist();
}

export function duplicateActive() {
  const source = activeConfig();
  addConfig(`${source.name} copy`.slice(0, 40), JSON.parse(JSON.stringify(source.values)));
}

/** Returns false when it is the last config and cannot be removed. */
export function deleteActive() {
  if (store.configs.length < 2) return false;
  const i = store.configs.findIndex((c) => c.id === store.activeId);
  store.configs.splice(i, 1);
  store.activeId = store.configs[Math.min(i, store.configs.length - 1)].id;
  persist();
  return true;
}

export function renameActive(name) {
  activeConfig().name = name;
  persist();
}

export function setAmount(group, id, total) {
  const value = Math.max(0, Math.min(total, MAX));
  const values = activeValues();
  if (value) values[group][id] = value;
  else delete values[group][id];
  persist();
}

export const hasAnyValues = () => GROUPS.some((g) => Object.keys(activeValues()[g]).length > 0);

export function clearActiveValues() {
  const values = activeValues();
  for (const g of GROUPS) for (const id of Object.keys(values[g])) delete values[g][id];
  persist();
}
