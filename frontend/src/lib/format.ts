// Shared money formatting and chart colours for the landing previews.

/** Old vs New regime colours. Validated with the dataviz palette script (all six checks pass on the card surface). */
export const REGIME_COLORS = { old: "#b5b8aa", new: "#f96835" } as const;

/** Indian-style rupee amounts: ₹97,500 · ₹1.12 L · ₹3.45 Cr */
export const inr = (n: number) =>
  n >= 10000000 ? `₹${(n / 10000000).toFixed(2)} Cr` : n >= 100000 ? `₹${(n / 100000).toFixed(2)} L` : `₹${Math.round(n).toLocaleString("en-IN")}`;
