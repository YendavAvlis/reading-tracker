import { validEnvironment } from "./worlds.mjs";
import { validLook } from "./journeyPlus.mjs";
import { validGrowth } from "./progress.mjs";
import { validWork } from "./craft.mjs";
import { useSyncExternalStore } from "react";
import { toast } from "./Rhythm";
export const scope = new URL(".", location.href).pathname;
export const extraKey = "folio-journal:" + scope;
const base = {
  marks: [],
  work: [],
  lists: [],
  links: {},
  month: 1,
  year: 12,
  ambience: 0.35,
};
export const techniques = [
  "Worldbuilding",
  "Dialogue",
  "Character development",
  "Action & combat",
  "Foreshadowing",
  "Science & magic",
  "Pacing",
  "Description",
  "Voice",
];
export const colors = [
  "#f5cc43",
  "#74bafa",
  "#72d199",
  "#f48579",
  "#b997ef",
  "#ffa563",
  "#65cbd2",
  "#deb48e",
  "#ee8eb0",
];
export const kinds = ["Study", "Bookmark", "Word"];
export function validExtra(x) {
  return (
    x &&
    (x.queue === undefined ||
      (Array.isArray(x.queue) &&
        x.queue.every((v) => typeof v === "string"))) &&
    (x.atlas === undefined ||
      (Array.isArray(x.atlas) &&
        x.atlas.every(
          (c) =>
            c &&
            Number.isInteger(c.at) &&
            c.at >= 0 &&
            [
              "id",
              "book",
              "title",
              "body",
              "kind",
              "from",
              "to",
              "date",
              "image",
            ].every((k) => typeof c[k] === "string") &&
            (!c.image ||
              /^data:image\/jpeg;base64,[a-zA-Z0-9+/=]+$/.test(c.image)),
        ))) &&
    (x.work === undefined ||
      (Array.isArray(x.work) &&
        x.work.every(
          (w) =>
            w &&
            (w.history === undefined ||
              (Array.isArray(w.history) &&
                w.history.every(
                  (h) =>
                    validWork([h]) &&
                    h.id === w.id &&
                    Number.isInteger(h.version),
                ))),
        ))) &&
    (x.look === undefined || validLook(x.look)) &&
    (x.growth === undefined || validGrowth(x.growth)) &&
    (x.work === undefined || validWork(x.work)) &&
    Array.isArray(x.marks) &&
    validEnvironment(x) &&
    x.marks.every(
      (m) =>
        m &&
        kinds.includes(m.kind) &&
        Number.isInteger(m.page) &&
        m.page > 0 &&
        techniques[m.color] &&
        ["id", "book", "text", "observation", "analysis", "application"].every(
          (k) => typeof m[k] === "string",
        ),
    ) &&
    Array.isArray(x.lists) &&
    x.lists.every(
      (l) =>
        l &&
        typeof l.id === "string" &&
        typeof l.name === "string" &&
        Array.isArray(l.ids) &&
        l.ids.every((i) => typeof i === "string"),
    ) &&
    x.links &&
    typeof x.links === "object" &&
    Object.values(x.links).every((i) => typeof i === "string") &&
    [x.month, x.year].every((v) => Number.isInteger(v) && v > 0) &&
    Number.isFinite(x.ambience) &&
    x.ambience >= 0 &&
    x.ambience <= 1
  );
}
function read() {
  try {
    let x = JSON.parse(localStorage.getItem(extraKey));
    if (validExtra(x)) return x;
  } catch {}
  return base;
}
let state = read();
const subs = new Set();
function listen(fn) {
  subs.add(fn);
  return () => subs.delete(fn);
}
function emit(x) {
  state = x;
  subs.forEach((f) => f());
}
window.addEventListener("storage", (e) => {
  if (e.key === extraKey) emit(read());
});
export const journal = () => state;
export const useJournal = () => useSyncExternalStore(listen, journal);
export function patch(changes) {
  const next = { ...state, ...changes };
  try {
    localStorage.setItem(extraKey, JSON.stringify(next));
    emit(next);
    return true;
  } catch {
    toast("Saving failed. Check free storage.", "error");
    return false;
  }
}
