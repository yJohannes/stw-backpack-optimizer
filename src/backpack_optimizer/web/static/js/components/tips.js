import { TIPS_KEY } from "../constants.js";

/** Dismissible how-to box. The choice is remembered; the "?" button brings it back. */
export function createTips({ box, closeButton, toggleButton }) {
  const read = () => {
    try { return localStorage.getItem(TIPS_KEY) === "1"; } catch { return false; }
  };
  const write = (hidden) => {
    try { localStorage.setItem(TIPS_KEY, hidden ? "1" : "0"); } catch { /* ignore */ }
  };
  const apply = (hidden) => {
    box.hidden = hidden;
    toggleButton.setAttribute("aria-expanded", String(!hidden));
  };

  apply(read());
  closeButton.addEventListener("click", () => { write(true); apply(true); });
  toggleButton.addEventListener("click", () => {
    const hide = !box.hidden;
    write(hide);
    apply(hide);
  });
}
