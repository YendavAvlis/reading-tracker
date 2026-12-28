import test from "node:test";
import assert from "node:assert/strict";
import {
  rankAt,
  ranks,
  streaks,
  shift,
  monday,
  validGrowth,
  reconcile,
} from "./src/progress.mjs";
import { blankWork } from "./src/craft.mjs";
const today = "2026-12-28";
const run = (growth, options = {}) =>
  reconcile({ today, ...options, journal: { growth, ...options.journal } });
const seed = run().growth;
const note = {
  id: "a",
  tag: "Dialogue",
  idea: "subtext",
  quote: "How are you?",
  draft: "",
};
const study = {
  kind: "Study",
  id: "1",
  text: "A passage",
  observation: "A rule",
  analysis: "",
  color: 0,
};
const book = { id: "b", status: 3, genre: "Fantasy", finished: today };
const exercise = { ...blankWork("Exercise"), body: "Run into the wind" };
test("The nine rank thresholds and all fifty levels match the progression", () => {
  const seen = new Set();
  for (let i = 0; i < 36000; i++) {
    const r = rankAt(i);
    seen.add(r.level);
    assert(i >= r.from && (!r.to || i < r.to));
  }
  assert.equal(seen.size, 50);
  ranks.forEach(([l, n, t]) => {
    assert.equal(rankAt(n).level, l);
    assert.equal(rankAt(n).title, t);
    if (n) assert.equal(rankAt(n - 1).level, l - 1);
  });
});
test("v2.0 studies and notes preserve prior XP and six legacy achievements", () => {
  const state = run(undefined, {
    notes: [note],
    books: [book, { ...book, id: "s", sample: true }],
    journal: { marks: [study] },
  });
  assert.equal(state.xp, 190);
  assert(validGrowth(state.growth));
  assert.equal(state.list.length, 86);
  assert.equal(new Set(state.list.map((a) => a.id)).size, state.list.length);
  for (const t of [
    "First light",
    "Word collector",
    "Close reader",
    "Story seeker",
    "Polymath",
    "Regular",
  ])
    assert(state.list.some((a) => a.title === t));
  const deleted = run(state.growth);
  assert.equal(deleted.xp, state.xp);
  assert.equal(deleted.growth.unlocked["books-1"], today);
  assert.equal(run(deleted.growth, { books: [book] }).xp, state.xp);
});
test("Revisiting and re-saving progress cannot repeat the same milestone", () => {
  const journal = { marks: [study], work: [exercise] };
  const first = run(seed, { journal });
  const analysed = run(first.growth, {
    journal: {
      ...journal,
      marks: [{ ...study, analysis: "This creates tension." }],
    },
  });
  assert.equal(analysed.xp, first.xp + 20);
  const repeated = run(analysed.growth, { journal });
  assert.equal(repeated.xp, analysed.xp);
  assert.equal(repeated.growth.written[today], 4);
  const nextDay = shift(today, 1);
  const edit = run(repeated.growth, {
    today: nextDay,
    journal: { work: [{ ...exercise, body: exercise.body + " at dawn" }] },
  });
  assert.equal(edit.growth.written[nextDay], 2);
  assert.equal(edit.writing.current, 2);
  assert.equal(edit.c.exercise, 1);
});
test("Daily bonuses are unique across a change of intensity and week resets on Monday", () => {
  const growth = { ...seed, intensity: 0 };
  const days = { [today]: 600 };
  const completed = run(growth, { notes: [note], days });
  assert.equal(completed.bonus, 75);
  assert.equal(completed.xp, 10 + 10 + 20 + 25 + 30 + 75);
  const repeat = run(
    { ...completed.growth, intensity: 3 },
    { notes: [note], days },
  );
  assert.equal(repeat.xp, completed.xp);
  const tomorrow = run(repeat.growth, {
    notes: [note],
    days,
    today: shift(today, 1),
  });
  assert.equal(tomorrow.tasks.filter((t) => t.done).length, 0);
  assert.equal(tomorrow.weekly[0].amount, 1);
  assert.equal(monday("2027-01-03"), today);
  assert.equal(
    run(repeat.growth, { days, today: shift(today, 7) }).weekly[0].amount,
    0,
  );
});
test("Weekly goals pay 100 XP each, once per week", () => {
  const days = Object.fromEntries(
    [0, 1, 2, 3].map((i) => [shift(today, i), 1800]),
  );
  const input = { today: shift(today, 3), days };
  const p = run(seed, input);
  assert.equal(p.weekly.filter((t) => t.done).length, 2);
  assert.equal(p.xp, 120 + 200 + 25);
  assert.equal(run(p.growth, input).xp, p.xp);
});
test("Seven active days earn a freeze, rest protects runs and missed days reset only current", () => {
  const days = Object.fromEntries(
    Array.from({ length: 7 }, (_, i) => [shift(today, -7 + i), 1]),
  );
  assert.equal(streaks(days, today, seed).freezes, 1);
  const next = streaks(days, shift(today, 1), seed);
  assert.equal(next.current, 7);
  assert.deepEqual(next.frozen, [today]);
  const after = streaks(days, shift(today, 2), seed);
  assert.equal(after.current, 0);
  assert.equal(after.longest, 7);
  const schedule = { schedules: { [today]: [0] } };
  const rested = streaks(days, shift(today, 1), schedule);
  assert.equal(rested.current, 7);
  assert.equal(rested.freezes, 1);
  const resumed = streaks(
    { ...days, [shift(today, 2)]: 5 },
    shift(today, 2),
    schedule,
  );
  assert.equal(resumed.current, 8);
  assert.equal(resumed.returns, 1);
  assert.equal(resumed.consistency, 50);
});
test("Skills require evidence of each stage. Only revised work with revision notes counts for refinement", () => {
  const a = {
    ...blankWork("Application"),
    stage: "Planned",
    body: "Change the ending.",
  };
  const journal = {
    marks: [{ ...study, analysis: "sets a limit" }],
    work: [exercise, a],
  };
  const planned = run(seed, { journal });
  assert.deepEqual(planned.skills[0].counts, [1, 1, 1, 0, 0]);
  const applied = run(planned.growth, {
    journal: { work: [{ ...a, stage: "Revised" }] },
  });
  assert.equal(applied.skills[0].level, 8);
  const revised = run(applied.growth, {
    journal: { work: [{ ...a, stage: "Revised", reflection: "shortened" }] },
  });
  assert.equal(revised.skills[0].level, 10);
  assert.equal(revised.xp, applied.xp);
  assert.equal(revised.c.apply, 1);
});
test("Migration and three generations of activity produce valid backup state", () => {
  const p = run(seed, {
    books: [book],
    notes: [note],
    days: { [today]: 4000 },
    journal: { marks: [study], work: [exercise] },
  });
  assert(validGrowth(JSON.parse(JSON.stringify(p.growth))));
  assert(
    !validGrowth({
      ...p.growth,
      schedules: { [today]: [0, 1, 2, 3, 4, 5, 6] },
    }),
  );
  assert(!validGrowth({ ...p.growth, bonuses: { [today + ":all"]: 1e10 } }));
  assert(!validGrowth({ ...p.growth, awards: { bad: true } }));
});
test("Higher intensity shows actual progress and cannot award the same reading XP a second time", () => {
  const light = run({ ...seed, intensity: 0 }, { days: { [today]: 600 } });
  const author = run(
    { ...light.growth, intensity: 3 },
    { days: { [today]: 600 } },
  );
  assert.equal(author.tasks[0].done, false);
  assert.equal(author.tasks[0].claimed, true);
  assert.equal(author.tasks[0].amount, 10);
  assert.equal(author.xp, light.xp);
  const goal = run(author.growth, { days: { [today]: 3600 } });
  assert.equal(goal.xp, light.xp + 50);
});
