import { validateStudio } from "./studioSchema.mjs";
export const prefix = "los.writing-studio.1";
export const projectPath = (k) =>
  k.startsWith(prefix) &&
  /^\/(?:[\w.-]+\/)*$/.test(k.slice(prefix.length)) &&
  !k.includes("..")
    ? k.slice(prefix.length)
    : null;
export function mergeDraft(raw, exercise) {
  const db = validateStudio(JSON.parse(raw));
  const id = "folio-" + exercise.id;
  if (db.docs.some((d) => d.id === id))
    throw Error(
      "This exercise is already in the Studio. Open the existing draft or create a separate exercise for a new version.",
    );
  if (exercise.kind !== "Exercise" || !exercise.body.trim())
    throw Error("Write a scene before transferring it.");
  const doc = {
    id,
    title: exercise.title,
    text: exercise.body,
    cover: 2,
    lesson: "",
    prompt: exercise.prompt,
    updated: Date.now(),
    checks: [],
    versions: [],
    next: exercise.reflection,
    done: false,
  };
  return validateStudio({ ...db, docs: [doc, ...db.docs] });
}
export function sendLocal(storage, key, expected, exercise) {
  if (!projectPath(key) || storage.getItem(key) !== expected)
    throw Error("Studio changed. Reconnect to use its latest drafts.");
  const next = mergeDraft(expected, exercise);
  storage.setItem(key, JSON.stringify(next));
  return next;
}
