// node --experimental-strip-types scripts/check-page-data.mjs
import assert from "node:assert/strict";
import { parseCrux } from "../lib/page-speed-field.ts";

const s = parseCrux({ record: { metrics: { largest_contentful_paint: { percentiles: { p75: 3120 } }, interaction_to_next_paint: { percentiles: { p75: 180 } }, cumulative_layout_shift: { percentiles: { p75: "0.05" } } } } });
assert.deepEqual(s, { lcpMs: 3120, inpMs: 180, cls: 0.05 });
assert.deepEqual(parseCrux({ record: { metrics: {} } }), { lcpMs: null, inpMs: null, cls: null });
console.log("check-page-data: ok");
