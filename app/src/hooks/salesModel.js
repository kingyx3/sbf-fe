// Catalog entries are metadata, not access grants. The server validates checkout.
const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const rank = code => typeof code === "string" && code.length === 7 &&
  /^20\d{2}$/.test(code.slice(3)) && months.includes(code.slice(0, 3))
  ? Number(code.slice(3)) * 12 + months.indexOf(code.slice(0, 3)) : -1;

export function deriveSalesOffers(entries, configured, legacyPrices) {
  if (!Array.isArray(entries)) return null;
  const catalog = new Map();
  for (const item of entries) {
    if (item?.name === "Unlimited") continue;
    if (!item || rank(item.name) < 0 || typeof item.preOrder !== "boolean" ||
        catalog.has(item.name)) return null;
    catalog.set(item.name, item.preOrder);
  }
  const current = [...catalog].filter(([, pending]) => !pending)
    .map(([code]) => code).sort((a, b) => rank(b) - rank(a))[0];
  if (!current) return null;
  const next = [...catalog].filter(([code, pending]) => pending && rank(code) > rank(current))
    .map(([code]) => code).sort((a, b) => rank(a) - rank(b))[0] || null;
  const offers = configured == null ? { current, next, prices: legacyPrices } : configured;
  if (!offers || offers.current !== current ||
      (configured != null && (!offers.next || catalog.get(offers.next) !== true ||
      rank(offers.next) <= rank(current))) ||
      !["single", "bundle", "unlimited"].every(key =>
        Number.isSafeInteger(offers.prices?.[key]) && offers.prices[key] > 0)) return null;
  return { current, next: offers.next, prices: offers.prices };
}
