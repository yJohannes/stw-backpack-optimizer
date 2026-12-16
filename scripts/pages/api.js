const abortError = () => new DOMException("Aborted", "AbortError");

let worker = null;
let ready = null;
let busy = false;
let current = null;
let queued = null; // latest request wins

function start(catalogText) {
  worker = new Worker(new URL("./worker.js", import.meta.url));
  ready = new Promise((resolve) => {
    worker.onmessage = ({ data }) => {
      if (data.type === "ready") { resolve(); return; }
      const job = current;
      busy = false;
      current = null;
      if (job.signal?.aborted) job.reject(abortError());
      else if (data.error) job.reject(new Error(data.error));
      else job.resolve(data.ok);
      pump();
    };
  });
  worker.postMessage({ type: "init", catalog: catalogText });
}

async function pump() {
  if (busy || !queued) return;
  await ready;
  if (busy || !queued) return;
  const job = queued;
  queued = null;
  if (job.signal?.aborted) { job.reject(abortError()); return pump(); }
  busy = true;
  current = job;
  worker.postMessage({ type: "plan", payload: JSON.stringify({ stock: job.stock, traps: job.traps }) });
}

export async function fetchCatalog() {
  const res = await fetch(new URL("../data/catalog.json", import.meta.url));
  if (!res.ok) throw new Error(`Could not load the catalog (${res.status}).`);
  const text = await res.text();
  start(text);
  return JSON.parse(text);
}

export function fetchPlan(stock, traps, signal) {
  return new Promise((resolve, reject) => {
    queued?.reject(abortError()); // superseded before it ever started
    queued = { stock, traps, signal, resolve, reject };
    pump();
  });
}
