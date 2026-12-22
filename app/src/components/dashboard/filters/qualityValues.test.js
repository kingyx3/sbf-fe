import { filterData } from './filterLogic';
import { numericRange, roiValue, walkingValue, mrtSummary } from './qualityValues';

const missing = { price: 100, approximate_resale_value: null, walking_time_in_mins: null, walking_distance_in_m: null };
const known = { price: 100, approximate_resale_value: 150, walking_time_in_mins: 0, walking_distance_in_m: 33 };
const defaults = { walkingTimeRange: [0, 30], walkingDistRange: [0, 1000], roiRange: [-50, 100] };

test('defaults do not remove units with unavailable optional enrichment', () => {
  expect(filterData([missing, known], defaults, false, defaults)).toEqual([missing, known]);
});
test('an active walking or ROI constraint excludes unavailable values, not legitimate zero', () => {
  expect(filterData([missing, known], {...defaults, walkingTimeRange: [0, 5]}, false, defaults)).toEqual([known]);
  expect(filterData([missing, known], {...defaults, roiRange: [10, 100]}, false, defaults)).toEqual([known]);
});
test('explicit unknown closest LRT does not silently fall back; legacy undefined may fall back', () => {
  expect(walkingValue({...known, mrt_lrt_walking_time_in_mins: null}, true, 'walking_time_in_mins')).toBeNull();
  expect(walkingValue(known, true, 'walking_time_in_mins')).toBe(0);
  expect(roiValue(missing)).toBeNull();
  expect(numericRange([null, 0, 5], [0, 60])).toEqual([0, 5]);
});


test('known station label survives an unavailable walking route', () => {
  expect(mrtSummary({nearest_mrt: 'KHATIB MRT STATION', walking_time_in_mins: null}))
    .toBe('KHATIB (walk unavailable)');
  expect(mrtSummary({nearest_mrt: 'KHATIB MRT STATION', walking_time_in_mins: 0, accessibility_origin: 'project'}))
    .toBe('KHATIB (~0min walk, project estimate)');
  expect(mrtSummary({})).toBe('Station unavailable');
});
