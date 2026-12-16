import { MAX } from "../constants.js";

/** Parse user text into a clamped non-negative integer. */
export const num = (s) => {
  const digits = String(s).replace(/\D/g, "");
  return digits ? Math.min(parseInt(digits, 10), MAX) : 0;
};

/** Empty string for zero so placeholders show through. */
export const show = (n) => (n ? String(n) : "");

export const initials = (name) =>
  name.split(/\s+/).slice(0, 2).map((w) => w[0]).join("").toUpperCase();

export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

export const slotsFor = (n, limit) => Math.ceil(n / limit);

export const breakdown = (n, limit) =>
  n >= limit ? `${Math.floor(n / limit)} × ${limit} + ${n % limit}` : "";
