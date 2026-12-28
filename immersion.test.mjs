import test from "node:test";
import assert from "node:assert/strict";
import {
  rooms,
  moods,
  forBook,
  unlocked,
  profile,
  palette,
  lightingAt,
  moodAt,
  mixFor,
  validEnvironment,
  challenge,
} from "./src/worlds.mjs";
import { reconcile, shift, validGrowth } from "./src/progress.mjs";
import { milestones } from "./src/journeyPlus.mjs";
const today = "2026-12-28";
const run = (options = {}) => reconcile({ today, ...options });
const base = run();
const book = { id: "alpha", genre: "Science fiction", status: 1 };
const marks = Array.from({ length: 10 }, (_, i) => ({
  id: "s" + i,
  book: "alpha",
  kind: "Study",
  color: 1,
  observation: "",
  text: "Warm air",
  analysis: "",
  responses: ["", "heat", "", "", ""],
}));
test("Ten starter environments, six rewards and eight distinct moods", () => {
  assert.equal(rooms.length, 16);
  assert.equal(new Set(rooms.map((r) => r.name)).size, 16);
  assert.equal(rooms.filter((r) => unlocked(r, base.growth)).length, 10);
  assert.equal(moods.length, 8);
  for (const r of rooms) {
    const c = { ...profile, room: r.id };
    assert(Object.keys(mixFor(c, 1, {})).length >= 2);
    assert.notEqual(palette(c, 1, 7)["--sheet"], palette(c, 1, 23)["--sheet"]);
  }
});
test("Time adapts locally while an explicit reading light stays fixed", () => {
  assert.deepEqual(
    [0, 5, 6, 11, 12, 16, 17, 19, 20, 23].map((h) => lightingAt("Auto", h)),
    [
      "Night",
      "Night",
      "Morning",
      "Morning",
      "Afternoon",
      "Afternoon",
      "Evening",
      "Evening",
      "Night",
      "Night",
    ],
  );
  assert.equal(lightingAt("Light", 23), "Light");
  assert.equal(lightingAt("Dark", 9), "Dark");
});
test("A pinned mood overrides this section only and silence wins over all audio", () => {
  const c = {
    ...profile,
    room: "cafe",
    pins: { 2: "Battle" },
    mood: "Discovery",
  };
  assert.equal(moodAt(c, 2).name, "Battle");
  assert.equal(moodAt(c, 1).name, "Discovery");
  assert(mixFor(c, 2, {}).Thunder);
  assert(!mixFor(c, 1, {}).Thunder);
  assert.deepEqual(mixFor({ ...c, mix: "silent" }, 2, {}), {});
  assert.deepEqual(
    mixFor({ ...profile, mix: "personal" }, 1, {
      mixtures: [{ id: "personal", layers: { Rain: 65, "file-1": 25 } }],
    }),
    { Rain: 65, "file-1": 25 },
  );
});
test("Reader profiles stay separate and a locked reward cannot be applied", () => {
  const j = {
    environments: {
      a: { ...profile, room: "gothic" },
      b: { ...profile, room: "tower" },
    },
  };
  assert.equal(forBook(j, "a").room, "gothic");
  assert.equal(forBook(j, "b").room, "");
  assert.deepEqual(forBook(j, "other"), profile);
});
test("Legacy, full and malformed atmosphere backups", () => {
  const j = { marks: [] };
  assert(validEnvironment(j));
  const full = {
    marks: [{ senses: ["Sound"], responses: Array(5).fill("") }],
    fadeSeconds: 5,
    environments: { a: { ...profile, room: "ship", pins: { 1: "Battle" } } },
    mixtures: [{ id: "a", name: "Night", layers: { Thunder: 25 } }],
  };
  assert(validEnvironment(full));
  for (const bad of [
    { fadeSeconds: -1 },
    { environments: { a: { ...profile, pins: { 0: "Battle" } } } },
    { mixtures: [{ id: "a", name: "Night", layers: { Thunder: 101 } }] },
    { marks: [{ senses: ["z"] }] },
    { marks: [{ responses: [null] }] },
  ])
    assert(!validEnvironment({ ...full, ...bad }));
});
test("Ten distinct science fiction analyses earn Quantum Laboratory just once", () => {
  const p = run({ books: [book], journal: { growth: base.growth, marks } });
  assert(validGrowth(p.growth));
  assert.equal(p.growth.unlocked["room-quantum"], today);
  assert(milestones(base, p).rewards.some((r) => r.id === "quantum"));
  for (const b of [
    { ...book, sample: true },
    { ...book, genre: "Fantasy" },
  ])
    assert(
      !run({ books: [b], journal: { marks } }).growth.unlocked["room-quantum"],
    );
  const next = run({ today: shift(today, 1), journal: { growth: p.growth } });
  assert.equal(next.growth.unlocked["room-quantum"], today);
  assert(!milestones(p, next));
});
test("Time, books, streak, writing and rank unlocks derive from existing progress", () => {
  const days = Object.fromEntries(
    Array.from({ length: 30 }, (_, i) => [shift(today, -i), 600]),
  );
  const books = Array.from({ length: 3 }, (_, i) => ({
    id: String(i),
    genre: "Fantasy",
    status: 3,
  }));
  const work = Array.from({ length: 50 }, (_, i) => ({
    kind: "Exercise",
    id: String(i),
    tag: "Dialogue",
    body: "A line",
  }));
  const p = run({ days, books, journal: { work } });
  for (const id of ["archive", "tower", "celestial", "writer"])
    assert(p.growth.unlocked["room-" + id]);
  assert(!p.growth.unlocked["room-legend"]);
  const high = run({
    days: Object.fromEntries(
      Array.from({ length: 35 }, (_, i) => [shift(today, -i), 60000]),
    ),
  });
  assert(high.growth.unlocked["room-legend"]);
});
test("The 200-word challenge uses the writer's chosen senses and application, never the quoted passage", () => {
  const text = challenge({
    senses: ["Smell", "Touch"],
    responses: ["", "", "", "", "Use hot glass"],
    text: "Quoted source",
  });
  assert.match(text, /200 words/);
  assert.match(text, /smell, touch/);
  assert.match(text, /Use hot glass/);
  assert(!text.includes("Quoted source"));
});
test("An unnamed book mix is independent of reusable mixes", () => {
  const c = {
    ...profile,
    mix: "custom",
    layers: { Rain: 18, Café: 22 },
    room: "library",
  };
  assert.deepEqual(mixFor(c, 3, {}), { Rain: 18, Café: 22 });
  assert(validEnvironment({ environments: { book: c }, marks: [] }));
  assert(
    !validEnvironment({
      environments: { book: { ...c, layers: { Rain: -1 } } },
      marks: [],
    }),
  );
});
