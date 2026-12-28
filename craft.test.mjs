import test from "node:test";
import assert from "node:assert/strict";
import {
  blankWork,
  sources,
  validWork,
  different,
  words,
} from "./src/craft.mjs";
import { mergeDraft, sendLocal, prefix, projectPath } from "./src/transfer.mjs";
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
const raw = JSON.stringify(data);
const scene = { ...blankWork("Exercise"), body: "A new scene." };
test("Links notes and highlights across different authors only", () => {
  const [a, b] = sources(
    [
      { id: "a", author: "One", title: "Sky" },
      { id: "b", author: "Two", title: "Sun" },
    ],
    [{ id: "1", tag: "Character", book: "a", quote: "Moon" }],
    [{ id: "2", book: "b", kind: "Study", color: 0, page: 1 }],
    ["Character development"],
  );
  assert(different(a, b));
  assert(!different(a, { ...b, author: "two" }));
  assert(!different(a, { ...b, tag: "Dialogue" }));
  assert(!different(a, { ...b, author: "" }));
  assert.equal(blankWork("Exercise", a).sourceIds[0], "mark:2");
});
test("Exercise, reflection and manuscript survive serialization", () => {
  const log = blankWork("Application", null, scene);
  assert.equal(log.parent, scene.id);
  assert.equal(words(scene.body), 3);
  assert(validWork(JSON.parse(JSON.stringify([scene, log]))));
  assert(!validWork([scene, scene]));
  assert(!validWork([{ ...log, stage: "unrecognized" }]));
});
test("Append leaves prior drafts intact and blocks repeat transfers", () => {
  const once = mergeDraft(raw, scene),
    twice = mergeDraft(JSON.stringify(once), { ...scene, id: "another" });
  assert.deepEqual(once.docs[0], twice.docs[1]);
  assert.deepEqual(data.academy, twice.academy);
  assert.throws(() => mergeDraft(JSON.stringify(once), scene));
  assert.throws(() => mergeDraft("{}", scene));
  assert.throws(() => mergeDraft(raw, { ...scene, body: " " }));
});
test("Stale Studio previews and unrelated keys fail before writing", () => {
  const store = new Map(),
    key = prefix + "/studio/";
  const db = {
    getItem: (k) => store.get(k),
    setItem: (k, v) => store.set(k, v),
  };
  db.setItem(key, raw);
  assert.throws(() => sendLocal(db, key, "stale", scene));
  assert(!projectPath(prefix + "//outside/"));
  assert(!projectPath(key + ".appearance"));
  assert.throws(() => sendLocal(db, "other", undefined, scene));
  assert.equal(store.get(key), raw);
  sendLocal(db, key, raw, scene);
  assert.equal(JSON.parse(store.get(key)).docs[0].text, scene.body);
});
