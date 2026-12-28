import test from "node:test";
import assert from "node:assert/strict";
import {
  available,
  collection,
  preferences,
  validLook,
  recap,
  encouragement,
  milestones,
} from "./src/journeyPlus.mjs";
import { reconcile, validGrowth } from "./src/progress.mjs";
const today = "2026-12-28";
const seed = reconcile({ today });
const run = (options = {}) =>
  reconcile({
    today,
    ...options,
    journal: { growth: seed.growth, ...options.journal },
  });
const book = { id: "a", genre: "Science fiction", status: 3, finished: today };
const profile = { ...preferences({}), name: "Vadney" };
test("All 25 rewards reference actual badges with distinct identifiers", () => {
  assert.equal(collection.length, 25);
  assert.equal(new Set(collection.map((r) => r.id)).size, 25);
  for (const r of collection) {
    assert(seed.list.some((a) => a.id === r.badge));
    if (r.kind === "card") assert(r.prompt);
  }
});
test("Five personal sci-fi books unlock Cosmic and retain it across later edits", () => {
  const books = Array.from({ length: 5 }, (_, id) => ({
    ...book,
    id: String(id),
  }));
  const four = run({
    books: [...books.slice(0, 4), { ...books[4], sample: true }],
  });
  assert.deepEqual(available(four.growth, "theme"), ["Lantern"]);
  const p = run({ books, journal: { growth: four.growth } });
  assert(available(p.growth, "theme").includes("Cosmic"));
  const saved = run({
    journal: { growth: p.growth, look: { theme: "Cosmic" } },
  });
  assert.equal(saved.xp, p.xp);
  assert.equal(
    preferences({ growth: saved.growth, look: { theme: "Cosmic" } }).theme,
    "Cosmic",
  );
  const win = milestones(four, p);
  assert.equal(
    win.rewards.find((r) => r.id === "Cosmic").name,
    "Cosmic Observatory",
  );
  assert(win.level);
  assert.equal(milestones(p, saved), null);
  assert.equal(milestones(null, p), null);
});
test("Preferences work with old data and reject malformed or unearned choices", () => {
  assert(validGrowth(seed.growth));
  assert(validLook(profile));
  for (const x of [
    null,
    [],
    { theme: "wrong" },
    { motion: "Cosmic" },
    { name: "x".repeat(41) },
    { haptic: 1 },
    { celebrations: 0 },
    { badKey: true },
  ])
    assert(!validLook(x));
  assert.equal(preferences({ look: { theme: "Cosmic" } }).theme, "");
  assert.equal(preferences({}).haptic, false);
  assert.equal(preferences({}).sound, false);
  assert(!validGrowth({ ...seed.growth, bonusDays: { a: "bad" } }));
});
test("Contextual messages respect privacy, reading units, inactivity and rest", () => {
  const current = {
    ...book,
    title: "A world",
    page: 99,
    total: 100,
    status: 1,
  };
  assert.match(encouragement(seed, current, profile, 15).text, /1 page left/);
  assert.match(
    encouragement(seed, { ...current, format: "EPUB" }, profile, 15).text,
    /1 section left/,
  );
  assert(
    !encouragement(
      seed,
      { ...current, sample: true },
      profile,
      15,
    ).text.includes(current.title),
  );
  assert.equal(
    encouragement(seed, current, { ...profile, personal: false }, 15),
    null,
  );
  const prior = run({ days: { "2026-12-25": 100 } });
  assert.match(
    encouragement(prior, null, profile, 15).text,
    /Welcome back, Vadney/,
  );
  prior.growth.schedules[today] = [0];
  assert.match(encouragement(prior, null, profile, 15).text, /rest day/);
  assert.match(
    encouragement(run({ days: { [today]: 840 } }), null, profile, 15).text,
    /1 more minute /,
  );
});
test("A frequently studied technique starts practice and the 50th exercise suggests review", () => {
  const marks = Array.from({ length: 3 }, (_, i) => ({
    id: String(i),
    kind: "Study",
    color: 1,
    analysis: "Pause",
    observation: "A hesitation",
  }));
  const p = run({ journal: { marks } });
  const tip = encouragement(p, null, profile, 15);
  assert.equal(tip.action, "exercise");
  assert.equal(tip.skill, "Dialogue");
  const work = Array.from({ length: 50 }, (_, i) => ({
    id: String(i),
    kind: "Exercise",
    tag: "Dialogue",
    body: "The bell rang.",
  }));
  const written = run({ journal: { marks, work, growth: p.growth } });
  assert.equal(encouragement(written, null, profile, 15).action, "review");
  const data = recap(written, {}, "Week");
  assert.equal(data.words, 150);
  assert.equal(data.exercise, 50);
  assert.equal(data.analyse, 3);
  assert.equal(data.lead, "Dialogue");
  assert.equal(data.xp, written.xp);
});
test("Calendar periods span years, leap days and the first recorded partial minute", () => {
  const days = { "2026-12-27": 40, [today]: 85, "2027-01-01": 70 };
  const p = run({ today: "2027-01-01", days, books: [book] });
  const week = recap(p, days, "Week"),
    month = recap(p, days, "Month");
  assert.equal(week.start, today);
  assert.equal(week.last, "2027-01-03");
  assert.equal(week.minutes, 2);
  assert.equal(week.days, 2);
  assert.equal(week.book, 1);
  assert.equal(week.xp, 153);
  assert.equal(month.book, 0);
  assert.equal(month.xp + recap(p, days, "Month", -1).xp, p.xp);
  assert.equal(
    recap(run({ today: "2024-03-02" }), {}, "Month", -1).activity.length,
    29,
  );
});
test("Weekly bonuses stay in the month of completion and do not duplicate", () => {
  const day = "2027-01-01",
    days = { [day]: 5400 };
  const p = run({ today: day, days });
  const key = today + ":wmin";
  assert.equal(p.growth.bonusDays[key], day);
  assert(validGrowth(p.growth));
  const again = run({
    today: "2027-01-02",
    days,
    journal: { growth: p.growth },
  });
  assert.equal(again.growth.bonusDays[key], day);
  assert.equal(recap(again, days, "Month").xp, again.xp);
  assert.equal(recap(again, days, "Month", -1).xp, 0);
  delete again.growth.bonusDays;
  assert.equal(recap(again, days, "Month", -1).xp, 100);
});
