import test from "node:test";
import assert from "node:assert/strict";
import { bands, note, rangeTest } from "../apps/web/audio/insights.ts";
const frames = Array.from({ length: 750 }, (_, i) => ({
  time: i * 0.02,
  hz: i < 375 ? 220 : 440,
}));
test("stable repeats and note conversion", () => {
  assert.deepEqual(rangeTest(frames), { low: 220, high: 440 });
  assert.equal(note(440), "A4");
  assert.equal(note(261.63), "C4");
  assert.equal(rangeTest(frames.slice(0, 200)), null);
  assert.equal(
    rangeTest(frames.map((f) => (f.time < 3 ? { ...f, hz: 330 } : f))),
    null,
  );
});
test("fingerprint is deterministic and preserves sustained silence", () => {
  const report = { frames, stats: { median: 300 } };
  const a = bands(report);
  assert.deepEqual(a, bands(report));
  assert.ok(a[0] < a[143]);
  assert.equal(
    bands({ ...report, frames: frames.map((f) => ({ ...f, hz: null })) })[0],
    null,
  );
  assert.deepEqual(bands({ ...report, stats: null }), []);
});
import { steadyWindow } from "../apps/web/audio/insights.ts";
test("sustained note spread excludes gaps and requires coverage", () => {
  assert.deepEqual(steadyWindow(frames, 0), { median: 220, cents: 0 });
  assert.equal(steadyWindow(frames, 6.5).cents, 1200);
  assert.equal(steadyWindow(frames.slice(0, 74), 0), null);
});
