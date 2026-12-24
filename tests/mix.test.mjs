import test from "node:test";
import assert from "node:assert/strict";
import { wav } from "../apps/web/audio/mix.ts";
test("PCM export uses the supplied samples, avoiding overload and preserving silence", async () => {
  const bytes = await wav(
    new Float32Array([0, 0.5, -0.5, 2, -2, 0]),
    44100,
  ).arrayBuffer();
  assert.equal(bytes.byteLength, 56);
  const data = new DataView(bytes);
  assert.equal(data.getUint32(24, true), 44100);
  assert.equal(data.getUint32(40, true), 12);
  assert.deepEqual(
    Array.from({ length: 6 }, (_, i) => data.getInt16(44 + 2 * i, true)),
    [0, 8192, -8192, 32767, -32767, 0],
  );
});
