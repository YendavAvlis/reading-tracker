// Writing Studio 2.1 validation rules and public identifiers, adapted from model.mjs and academy.mjs.
// Only accept v2 workspaces. Folio does not migrate another app's data.
const cast = [
  { id: "einstein" },
  { id: "tesla" },
  { id: "newton" },
  { id: "copernicus" },
  { id: "pythagoras" },
  { id: "mendeleev" },
  { id: "galileo" },
  { id: "euler" },
  { id: "watt" },
  { id: "ohm" },
  { id: "volta" },
  { id: "curie" },
  { id: "davinci" },
  { id: "archimedes" },
  { id: "hawking" },
  { id: "darwin" },
  { id: "faraday" },
  { id: "schrodinger" },
  { id: "turing" },
  { id: "edison" },
  { id: "lovelace" },
];
const exercises = [
  { id: "white" },
  { id: "cup" },
  { id: "stop" },
  { id: "mirror" },
  { id: "verbs" },
  { id: "marie" },
  { id: "voice" },
  { id: "borrowed" },
  { id: "loss" },
  { id: "eleven" },
  { id: "noise" },
  { id: "rival" },
  { id: "voices" },
  { id: "gravity" },
  { id: "price" },
  { id: "knock" },
  { id: "lens" },
  { id: "choice" },
];
const course = [
  { id: "L01" },
  { id: "L02" },
  { id: "L03" },
  { id: "L04" },
  { id: "L05" },
  { id: "L06" },
  { id: "L07" },
  { id: "L08" },
  { id: "L09" },
  { id: "L10" },
  { id: "L11" },
  { id: "L12" },
  { id: "L13" },
  { id: "L14" },
  { id: "L15" },
  { id: "L16" },
  { id: "L17" },
  { id: "L18" },
  { id: "L19" },
  { id: "L20" },
  { id: "L21" },
  { id: "L22" },
  { id: "L23" },
  { id: "L24" },
  { id: "L25" },
  { id: "L26" },
  { id: "L27" },
  { id: "L28" },
  { id: "W08" },
];
const byId = (id) => exercises.find((e) => e.id === id);
const lesson = (id) => course.find((e) => e.id === id);
const submitReady = (p, d) =>
  !!(p?.read && p.reflection.trim() && d?.text.trim());
export const day = (d = new Date()) =>
  [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, "0"),
    String(d.getDate()).padStart(2, "0"),
  ].join("-");
export const dateFrom = (key) => new Date(key + "T12:00:00");

export const fields = {
  scenes: [
    "Scene title",
    "Cause",
    "Conflict",
    "Outcome",
    "What the reader learns",
    "What the character believes",
    "Clue or reveal",
    "Viewpoint notes",
  ],
  rules: [
    "Rule or place",
    "Scientific basis & source",
    "Fictional departure",
    "Trigger & scope",
    "Cost & limits",
    "Failure case",
    "Observable evidence",
    "Character belief",
    "Effect on everyday life",
  ],
  words: [
    "Word or phrase",
    "Meaning",
    "Source or context",
    "Usage notes",
    "My sentence",
  ],
};
const string = (x) => typeof x === "string";
const obj = (x) => x && typeof x === "object" && !Array.isArray(x);
const id = (x) => string(x) && /^[\w-]{1,100}$/.test(x);
const time = (x) => Number.isSafeInteger(x) && x >= 0 && x < 8640000000000000;
const all = (a, f) => Array.isArray(a) && a.every(f);
const unique = (a) => new Set(a.map((x) => x.id)).size === a.length;
export function validateAcademy(db, cast) {
  const a = db.academy,
    person = (x) => cast.some((c) => c.id === x);
  const people = (p) => all(p, person) && new Set(p).size === p.length;
  const valid = (p) =>
    obj(p) &&
    typeof p.read === "boolean" &&
    string(p.reflection) &&
    string(p.plan) &&
    ["Self", "Reader"].includes(p.reviewer) &&
    time(p.started) &&
    time(p.updated) &&
    all(p.quiz, (x) => [0, 1, 2].includes(x)) &&
    people(p.people) &&
    all(p.scores, (x) => [null, 0, 1, 2, 3, 4].includes(x)) &&
    p.scores.length === 5 &&
    all(p.notes, string) &&
    p.notes.length === 5;
  const doc = (x) => db.docs.some((d) => d.id === x);
  const entry = (e) =>
    obj(e) &&
    id(e.id) &&
    Object.hasOwn(fields, e.kind) &&
    all(e.values, string) &&
    e.values.length === fields[e.kind].length &&
    e.values[0].trim() &&
    time(e.time) &&
    ["Idea", "Canon", "Uncertain"].includes(e.state) &&
    people(e.people) &&
    (!e.lesson ? e.lesson === "" : lesson(e.lesson)) &&
    (e.doc === "" || doc(e.doc)) &&
    [e.order, e.chrono].every((x) => Number.isSafeInteger(x) && x >= 0) &&
    (e.rule === "" ||
      a.entries.some((r) => r?.kind === "rules" && r.id === e.rule));
  if (
    !obj(a) ||
    a.version !== 1 ||
    ![1, 2, 3, 4, 5, 6, 7].includes(a.pace) ||
    !obj(a.progress) ||
    !Object.entries(a.progress).every(([k, p]) => lesson(k) && valid(p)) ||
    !all(a.entries, entry) ||
    !unique(a.entries) ||
    !all(
      a.history,
      (h) =>
        valid(h) &&
        id(h.id) &&
        time(h.time) &&
        lesson(h.lesson) &&
        a.progress[h.lesson] &&
        string(h.title) &&
        string(h.text) &&
        submitReady(h, h) &&
        h.scores.every((n, i) => n === null || h.notes[i].trim()) &&
        (status(h) !== "Revise" || h.plan.trim()),
    ) ||
    !unique(a.history)
  )
    throw Error("Invalid Academy record");
  const assigned = db.docs.filter((d) => d.academy !== undefined);
  if (
    assigned.some(
      (d) => !lesson(d.academy) || d.lesson || !a.progress[d.academy],
    ) ||
    new Set(assigned.map((d) => d.academy)).size !== assigned.length
  )
    throw Error("Invalid lesson link");
  return db;
}

export function validateStudio(v) {
  const str = (x) => typeof x === "string";
  const time = (t) => Number.isFinite(t) && t >= 0 && t < 8640000000000000;
  const valid = (id) => str(id) && /^[a-zA-Z0-9_-]{1,100}$/.test(id);
  const person = (id) => cast.some((c) => c.id === id);
  const list = (l, check) => Array.isArray(l) && l.every(check);
  const version = (v) =>
    v && str(v.text) && str(v.title) && str(v.label) && time(v.time);
  const doc = (d) =>
    d &&
    valid(d.id) &&
    str(d.text) &&
    str(d.title) &&
    time(d.updated) &&
    [0, 1, 2, 3].includes(d.cover) &&
    str(d.prompt) &&
    str(d.next) &&
    typeof d.done === "boolean" &&
    (d.lesson === "" || byId(d.lesson)) &&
    list(d.versions, version) &&
    list(d.checks, (x) => [0, 1, 2].includes(x));
  const session = (s) =>
    s &&
    valid(s.id) &&
    valid(s.doc) &&
    time(s.time) &&
    str(s.title) &&
    str(s.next) &&
    Number.isInteger(s.words) &&
    s.words >= 0 &&
    s.day === day(dateFrom(s.day)) &&
    (s.lesson === "" || byId(s.lesson));
  if (
    !v ||
    v.schema !== 2 ||
    !str(v.name) ||
    !v.name.trim() ||
    !Number.isInteger(v.goal) ||
    v.goal < 1 ||
    v.goal > 7 ||
    ![17, 20, 23, 26].includes(v.size) ||
    ![5, 10, 15, 20, 25, 30].includes(v.sessionTime) ||
    !list(v.docs, doc) ||
    new Set(v.docs.map((d) => d.id)).size !== v.docs.length ||
    !list(v.sessions, session) ||
    !list(
      v.links,
      (l) =>
        l &&
        valid(l.id) &&
        person(l.a) &&
        person(l.b) &&
        l.a !== l.b &&
        str(l.note) &&
        str(l.kind),
    ) ||
    !v.notes ||
    typeof v.notes !== "object" ||
    Array.isArray(v.notes) ||
    !Object.entries(v.notes).every(
      ([k, o]) =>
        person(k) &&
        o &&
        typeof o === "object" &&
        !Array.isArray(o) &&
        Object.values(o).every(str),
    )
  )
    throw Error(
      "This file isn’t a valid Writing Studio backup. Your current work is unchanged.",
    );

  return validateAcademy(v, cast);
}
