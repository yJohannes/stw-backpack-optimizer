const abortError = () => new DOMException("Aborted", "AbortError");

let worker = null;
let ready = null;
let busy = false;
let current = null;
let queued = null; // latest request wins

const loader = document.getElementById("loader");

function setLoader(text, failed = false) {
  if (!loader) return;
  loader.hidden = text === null;
  loader.classList.toggle("fail", failed);
  loader.querySelector(".loader-text").textContent = text ?? "";
}

function start(catalogText) {
  setLoader("Loading solver… (first visit only, then cached)");
  worker = new Worker(new URL("./worker.js", import.meta.url));
  ready = new Promise((resolve, reject) => {
    worker.onmessage = ({ data }) => {
      if (data.type === "progress") { setLoader(data.text); return; }
      if (data.type === "ready") { setLoader(null); resolve(); return; }
      if (data.type === "fatal") { setLoader(data.error, true); reject(new Error(data.error)); return; }
      const job = current;
      busy = false;
      current = null;
      if (job.signal?.aborted) job.reject(abortError());
      else if (data.error) job.reject(new Error(data.error));
      else job.resolve(data.ok);
      pump();
    };
  });
  ready.catch(() => {});   // reported through pump(); avoids an unhandled rejection
  worker.postMessage({ type: "init", catalog: catalogText });
}

async function pump() {
  if (busy || !queued) return;
  try {
    await ready;
  } catch (err) {
    const job = queued;
    queued = null;
    job?.reject(err);
    return;
  }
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
