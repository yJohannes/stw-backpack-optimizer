/** The loaded catalog plus id lookups. Imported as a live binding. */
export let catalog = null;

export function setCatalog(raw) {
  catalog = {
    ...raw,
    matById: Object.fromEntries(raw.materials.map((m) => [m.id, m])),
    trapById: Object.fromEntries(raw.traps.map((t) => [t.id, t])),
  };
}
