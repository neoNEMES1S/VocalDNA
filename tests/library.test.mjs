import { test } from "node:test";
import assert from "node:assert/strict";
import {
  parseCues,
  parseSections,
  findSongs,
  shift,
} from "../apps/web/library.ts";
test("user-provided timings only", () => {
  assert.deepEqual(parseCues("", 60), []);
  assert.equal(parseCues("[00:12.50] A", 15)[0].time, 12.5);
  for (const invalid of [
    "one",
    "[00:60] A",
    "[00:03] A\n[00:02] B",
    "[00:15] C",
  ])
    assert.throws(() => parseCues(invalid, 15));
  assert.deepEqual(parseSections("4-20 Hook", 20), [
    { name: "Hook", start: 4, end: 20 },
  ]);
  for (const invalid of ["0-14 A", "0-70 B", "-1-20 A", "5-36 B"])
    assert.throws(() => parseSections(invalid, 35));
});
test("authorized song lookup and whole semitone containment", () => {
  const song = {
    title: "शीर्षक",
    artist: "A",
    aliases: "Sheershak",
    album: "Album 1",
    language: "Hindi",
    genre: "Test",
  };
  for (const q of ["शीर्षक", "sheershak", "album 1"])
    assert.equal(findSongs([song], q, "Hindi", "Test").length, 1);
  assert.deepEqual(findSongs([song], "", "Tamil", ""), []);
  const range = { low: 220, high: 440 };
  assert.equal(shift({ low: 220, high: 440 }, range), 0);
  assert.equal(shift({ low: 110, high: 220 }, range), 12);
  assert.equal(shift({ low: 110, high: 440 }, range), null);
  assert.equal(shift({}, range), null);
});
