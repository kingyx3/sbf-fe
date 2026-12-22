/** Keep missing enrichment distinct from the legitimate numeric value zero. */
export const walkingValue = (flat, includeLrt, field) => {
  const combined = flat[`mrt_lrt_${field}`];
  // Undefined is a legacy dataset without the combined field; explicit null
  // means the closest MRT/LRT route is unavailable and must not silently fall back.
  const value = includeLrt && combined !== undefined ? combined : flat[field];
  return Number.isFinite(value) && value >= 0 ? value : null;
};

export const roiValue = (flat) => (
  Number.isFinite(flat.price) && flat.price > 0 &&
  Number.isFinite(flat.approximate_resale_value) && flat.approximate_resale_value > 0
    ? (flat.approximate_resale_value - flat.price) / flat.price * 100
    : null
);

export const optionalRangeMatches = (value, range, defaultRange) => {
  if (!range || range.every(v => v == null)) return true;
  // The default slider represents no restriction, not a requirement for data.
  if (defaultRange && range[0] === defaultRange[0] && range[1] === defaultRange[1]) return true;
  return Number.isFinite(value) && (range[0] == null || value >= range[0]) &&
    (range[1] == null || value <= range[1]);
};

export const numericRange = (values, fallback) => {
  const known = values.filter(Number.isFinite);
  return known.length ? [Math.min(...known), Math.max(...known)] : fallback;
};


// A station can be known even when its historical walking route is not.
export const mrtSummary = (flat) => {
  if (!flat.nearest_mrt) return "Station unavailable";
  const name = flat.nearest_mrt.replace(" MRT STATION", "").replace(" LRT STATION", "").trim();
  const minutes = walkingValue(flat, false, "walking_time_in_mins");
  const origin = flat.accessibility_origin === "project" ? ", project estimate" : "";
  if (minutes !== null) return `${name} (~${minutes}min walk${origin})`;
  return `${name} (walk unavailable)`;
};


// MOE DIST_CODE 1 and 2 are disjoint bands. A "within 2km" search
// must match both, without rewriting the original admissions categories.
export const schoolsWithin2km = flat => [
  ...(Array.isArray(flat.schools_within_1km) ? flat.schools_within_1km : []),
  ...(Array.isArray(flat.schools_within_2km) ? flat.schools_within_2km : []),
];
