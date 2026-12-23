import { deriveSalesOffers } from "./salesModel";

const prices = { single: 2000, bundle: 2490, unlimited: 4990 };
const catalog = [
  { name: "Feb2026", preOrder: false },
  { name: "Feb2027", preOrder: false },
  { name: "Feb2028", preOrder: true },
];

test("uses latest released and next approved preorder regardless of array order", () => {
  expect(deriveSalesOffers([...catalog].reverse(), null, prices))
    .toEqual({ current: "Feb2027", next: "Feb2028", prices });
});
test("explicit offers and prices override legacy configuration", () => {
  const offers = { current: "Feb2027", next: "Feb2028", prices: { ...prices, single: 1500 } };
  expect(deriveSalesOffers(catalog, offers, prices)).toEqual(offers);
  expect(deriveSalesOffers(catalog, { ...offers, current: "Feb2026" }, prices)).toBeNull();
});
test("no phantom bundle; malformed or empty catalog fails closed", () => {
  expect(deriveSalesOffers(catalog.slice(0, 2), null, prices).next).toBeNull();
  expect(deriveSalesOffers([], null, prices)).toBeNull();
  expect(deriveSalesOffers([...catalog, catalog[0]], null, prices)).toBeNull();
});
