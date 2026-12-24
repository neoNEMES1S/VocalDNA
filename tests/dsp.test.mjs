import test from "node:test";
import assert from "node:assert/strict";
import { analyze, rate } from "../apps/web/audio/dsp.ts";
const signal = (fn, seconds = 15) =>
  Float32Array.from({ length: seconds * rate }, (_, i) => fn(i / rate));
for (const f of [65, 220, 440, 1050]) {
  test("pitch " + f, () => {
    const r = analyze(signal((t) => 0.3 * Math.sin(2 * Math.PI * f * t)));
    assert.ok(Math.abs(1200 * Math.log2(r.stats.median / f)) < 25);
    assert.ok(Math.abs(r.level + 13.47) < 0.1);
  });
}
test("chirp and silent gap", () => {
  const r = analyze(
    signal((t) =>
      t > 6 && t < 9 ? 0 : 0.2 * Math.sin(2 * Math.PI * (130 * t + 10 * t * t)),
    ),
  );
  assert.equal(r.frames[350].hz, null);
  assert.ok(r.stats.low < 160 && r.stats.high > 400);
});
test("abstains on short, silent, clipped and noisy samples", () => {
  let seed = 4;
  for (const x of [
    signal(() => 0, 2),
    signal(() => 0),
    signal((t) => Math.sign(Math.sin(1000 * t))),
    signal(
      () => 0.4 * ((seed = (seed * 16807) % 2147483647) / 2147483647 - 0.5),
    ),
  ]) {
    const r = analyze(x);
    assert.ok(r.quality);
    assert.equal(r.stats, null);
  }
});
test("spectrum locates known components and differences in level", () => {
  const x = signal(
    (t) => (t < 7.5 ? 0.1 : 0.4) * Math.sin(2 * Math.PI * 500 * t),
  );
  const s = analyze(x).spectrum;
  assert.equal(s.peak, 500);
  assert.ok(Math.abs(s.centroid - 500) < 1);
  assert.ok(s.rolloff >= 500 && s.rolloff < 520);
  assert.ok(s.harmonicFraction > 0.98);
  assert.ok(Math.abs(s.spread - 12.04) < 0.1);
  assert.ok(s.rows[0].bands[8] > s.rows[0].bands[50]);
  assert.equal(analyze(signal(() => 0)).spectrum, null);
});
test("two components produce a power-weighted centroid", () => {
  const report = analyze(
    signal(
      (t) =>
        0.2 *
        (Math.sin(2 * Math.PI * 250 * t) + Math.sin(2 * Math.PI * 500 * t)),
    ),
  );
  assert.ok(Math.abs(report.spectrum.centroid - 375) < 1);
  assert.ok(Math.abs(report.stats.median - 250) < 1);
});
