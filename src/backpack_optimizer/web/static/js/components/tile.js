import { catalog } from "../catalog.js";
import { el } from "../lib/dom.js";
import { initials } from "../lib/format.js";

// const imageUrl = (kind, id) => `/static/img/${kind}/${id}.webp`;
const imageUrl = (kind, id) => new URL(`../../img/${kind}/${id}.webp`, import.meta.url).href;

function attachImage(host, kind, id) {
  const img = el("img", { src: imageUrl(kind, id), alt: "", loading: "lazy" });
  img.addEventListener("error", () => { img.remove(); host.classList.add("noimg"); });
  host.append(img);
}

/** Inventory-slot tile. `kind` is "traps" or "materials". */
export function tile(kind, item, category, size) {
  const cls = kind === "traps" ? category : "material";
  const t = el("div", { class: `tile ${cls}`, "data-initials": initials(item.name), title: item.name });
  if (size) t.style.setProperty("--s", `calc(${size}px * var(--scale, 1))`);
  attachImage(t, kind, item.id);
  return t;
}

/** Small inline material icon. */
export function icon(material, size) {
  const s = el("span", { class: "ico", "data-initials": initials(material.name) });
  s.style.setProperty("--s", `calc(${size}px * var(--scale, 1))`);
  attachImage(s, "materials", material.id);
  return s;
}

/** Game-style cost line: amount, then a small material icon. */
export function recipe(trap, size = 20) {
  const wrap = el("div", { class: "recipe" });
  for (const [mid, n] of Object.entries(trap.materials)) {
    const m = catalog.matById[mid];
    wrap.append(el("span", { class: "ing", title: `${n} × ${m.name}` }, el("b", {}, String(n)), icon(m, size)));
  }
  return wrap;
}
