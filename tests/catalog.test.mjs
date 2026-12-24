import { test } from "node:test";
import assert from "node:assert/strict";
import { catalogue, recordings } from "../apps/web/catalog.ts";
const row = {
  id: "01234567-abcd-1234-abcd-0123456789ab",
  title: "शीर्षक",
  "artist-credit": [{ name: "Example" }],
  releases: [{ title: "Edition" }],
};
test("metadata contains no lyric or audio fields, distinct editions survive", () => {
  const items = recordings({
    recordings: [
      row,
      row,
      {
        ...row,
        id: "11234567-abcd-1234-abcd-0123456789ab",
        lyrics: "private",
        audio: "private",
      },
      {},
    ],
  });
  assert.equal(items.length, 2);
  assert.deepEqual(items[1], {
    title: "शीर्षक",
    artist: "Example",
    id: "11234567-abcd-1234-abcd-0123456789ab",
    language: "",
    version: "Edition",
  });
});
test("rate limit, upstream cooldown, short cache and query validation", async () => {
  let clock = 0,
    calls = 0;
  const run = catalogue(
    async (url) => {
      const query = new URL(url).searchParams.get("query");
      assert.ok(query.includes('artist:"शीर्षक"'));
      assert.ok(!query.includes("*"));
      calls++;
      if (calls === 1)
        return new Response("", {
          status: 503,
          headers: { "retry-after": "4" },
        });
      return Response.json({ recordings: [row] });
    },
    () => clock,
  );
  assert.equal((await run("a")).status, 400);
  assert.equal((await run("शीर्षक*")).retry, 4);
  clock = 3000;
  assert.equal((await run("शीर्षक")).status, 429);
  clock = 4100;
  assert.equal((await run("शीर्षक")).status, 200);
  assert.equal((await run("शीर्षक")).items.length, 1);
  assert.equal(calls, 2);
  clock += 300001;
  await run("शीर्षक");
  assert.equal(calls, 3);
});
test("bad upstream metadata fails closed", async () => {
  const run = catalogue(async () => Response.json({ unexpected: true }));
  assert.equal((await run("query")).status, 502);
});
