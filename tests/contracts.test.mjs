import { test } from "node:test";
import assert from "node:assert/strict";
import { capabilities, demo, resolveLocale } from "../apps/web/data.ts";
test("every external capability is disabled with a reason", () => {
  for (const feature of Object.values(capabilities)) {
    assert.equal(feature.enabled, false);
    assert.ok(feature.reason);
  }
  assert.equal(demo.source, "demo");
  assert.deepEqual(
    demo.search("सतरंगा", "Hindi"),
    demo.search("satranga", "All"),
  );
  assert.deepEqual(demo.search("सतरंगा", "Punjabi"), []);
});
test("first supported language wins, independent of country", () => {
  assert.equal(resolveLocale(["fr-CA", "ur-IN", "hi-IN"]), "ur");
  assert.equal(resolveLocale(["en-IN", "hi"]), "en");
  assert.equal(resolveLocale(["hi-US"]), "hi");
  assert.equal(resolveLocale(["xx"]), "en");
});
