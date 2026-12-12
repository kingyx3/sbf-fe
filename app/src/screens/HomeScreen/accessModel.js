import { sortSBFCodesChronologically } from "../../components/helpers";

// One entitlement model for rendering and purchase decisions. The catalog is
// metadata; it does not itself grant access.
export function deriveAccess(catalog = [], paidCodes = []) {
  const paid = new Set(paidCodes);
  const unlimited = paid.has("Unlimited");
  const entries = catalog.filter(item => item && typeof item.name === "string");
  const accessibleCodes = sortSBFCodesChronologically([...new Set(entries
    .filter(item => item.preOrder === false && (unlimited || paid.has(item.name)))
    .map(item => item.name))]);
  return {
    hasAccess: paid.size > 0,
    unlimited,
    accessibleCodes,
    availableDashboards: unlimited ? [] : entries.filter(item => !paid.has(item.name)),
    pendingCodes: [...paid].filter(code => code !== "Unlimited" && !accessibleCodes.includes(code)),
  };
}
