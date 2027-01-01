import test from "node:test";
import assert from "node:assert/strict";
import {
  profileText,
  picks,
  twins,
  visibleCards,
  generate,
  directives,
} from "./src/insights.mjs";
import { categories, blankWork } from "./src/craft.mjs";
import { mergeDraft } from "./src/transfer.mjs";
test("Style comparison measures sentences, passages, quotation and diversity", () => {
  const r = profileText("“Stay here,” she said.\nShe waited.");
  assert.equal(r.count, 6);
  assert.equal(r.sentences, 2);
  assert.equal(r.paragraphs, 2);
  assert.equal(r.metrics[0], 3);
  assert.ok(Math.abs(r.metrics[1] - 100 / 3) < 1e-6);
  assert.equal(r.metrics[1] + r.metrics[2], 100);
  assert.deepEqual(r.bins, [2, 0, 0]);
  assert.equal(profileText("   "), null);
  assert.equal(profileText("and ".repeat(200)).metrics[3], 1);
});
test("Recommendations rank sequels and exclude finished books", () => {
  const series = {
    id: "a",
    series: "Stars",
    order: 1,
    status: 3,
    author: "Ann",
    title: "Across",
  };
  const later = { ...series, id: "b", order: 2, status: 2, title: "Below" };
  const other = { id: "c", title: "Distant", status: 2 };
  assert.deepEqual(
    picks([series, other, later]).map((p) => p.b.id),
    ["b", "c"],
  );
  assert.equal(twins(later, { ...later, id: "d", title: "BE-LOW!" }), true);
  assert.equal(twins(later, { ...later, id: "d", author: "Ben" }), false);
  assert.equal(twins(series, series), false);
});
test("Spoilers suppress future endpoints, relationships and other books", () => {
  const cards = [
    { id: "a", at: 1, book: "test" },
    { id: "b", at: 20, book: "test" },
    { id: "c", at: 1, book: "test", from: "a", to: "b" },
    { id: "d", at: 1, book: "foreign" },
  ];
  const book = { id: "test", page: 10, status: 1 };
  assert.deepEqual(
    visibleCards(cards, book).map((c) => c.id),
    ["a"],
  );
  assert.equal(visibleCards(cards, { ...book, page: 20 }).length, 3);
  assert.equal(visibleCards(cards, { ...book, status: 3 }).length, 3);
});
test("Every technique has a prompt, a constraint variation and a scene link", () => {
  for (const t of categories.concat("Suspense")) {
    const scene = generate(t, "A quiet lab", 0, "Reflect the loss");
    assert.ok(
      scene.includes(directives[t]) &&
        scene.includes("A quiet lab") &&
        scene.includes("Reflect the loss"),
    );
    assert.notEqual(scene, generate(t, "A quiet lab", 1, "Reflect the loss"));
  }
});
test("Transferring a revision preserves edited Studio drafts", () => {
  const data = {
    schema: 2,
    name: "Writer",
    goal: 4,
    sessionTime: 10,
    size: 20,
    docs: [],
    notes: {},
    links: [],
    sessions: [],
    academy: { version: 1, pace: 4, progress: {}, entries: [], history: [] },
  };
  const first = { ...blankWork("Exercise"), body: "Original" };
  const once = mergeDraft(JSON.stringify(data), first);
  once.docs[0].text = "Edited in Studio";
  const second = { ...first, id: first.id + "-v2", body: "Revised in Folio" };
  const twice = mergeDraft(JSON.stringify(once), second);
  assert.deepEqual(
    twice.docs.map((x) => x.text),
    ["Revised in Folio", "Edited in Studio"],
  );
  assert.throws(() => mergeDraft(JSON.stringify(twice), second));
});
