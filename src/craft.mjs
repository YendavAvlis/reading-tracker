export const prompts = {
  Worldbuilding:
    "Show a custom through an ordinary transaction. Let a newcomer break it and face a consequence before anyone explains the rule.",
  Dialogue:
    "Write six lines between two people who want different things. Let the reader infer what one speaker is hiding from a change in subject.",
  "Character development":
    "Give a character the same choice twice. Change their second response and let a gesture reveal what they learned.",
  "Action & combat":
    "Give the reader one fixed landmark. Write three moves in which a character loses an advantage and has to change tactics.",
  Foreshadowing:
    "Plant an ordinary object in a quiet scene. Bring it back after a revelation so the first scene reads differently.",
  "Science & magic":
    "Show a powerful ability solving one problem and causing another. Make its cost visible before anyone names the rule.",
  Pacing:
    "Compress a journey into one sentence, then spend a paragraph on the last second before a crucial decision.",
  Description:
    "Describe a familiar room through three details only a worried visitor would notice. Leave the emotion unnamed.",
  Voice:
    "Tell one discovery twice, first as a scientist and then as a witness. Change syntax and word choice while keeping the facts intact.",
};
export const categories = Object.keys(prompts);
export const types = ["Exercise", "Comparison", "Technique", "Application"];
export const stages = ["Planned", "Drafted", "Applied", "Revised"];
export const normalTag = (t) =>
  t === "Character" ? "Character development" : t;
export function sources(books, notes, marks, colors) {
  const index = new Map(books.map((b) => [b.id, b]));
  return [
    ...marks
      .filter((m) => m.kind === "Study")
      .map((m) => ({
        id: "mark:" + m.id,
        book: m.book,
        tag: colors[m.color],
        quote: m.text,
        observation: m.observation,
        analysis: m.analysis,
        idea: m.application,
        loc:
          (index.get(m.book)?.format === "EPUB" ? "Section " : "Page ") +
          m.page,
      })),
    ...notes.map((n) => ({
      id: "note:" + n.id,
      book: n.book,
      tag: normalTag(n.tag),
      quote: n.quote,
      observation: n.idea,
      analysis: "",
      idea: "",
      draft: n.draft,
      loc: n.loc,
    })),
  ]
    .filter((s) => index.has(s.book))
    .map((s) => ({
      ...s,
      title: index.get(s.book).title,
      author: index.get(s.book).author.trim(),
    }));
}
export const different = (a, b) =>
  !!(
    a &&
    b &&
    a.book !== b.book &&
    a.author &&
    b.author &&
    a.author.toLowerCase() !== b.author.toLowerCase() &&
    a.tag === b.tag
  );
export function blankWork(kind, source, parent) {
  const tag = source?.tag || parent?.tag || "Worldbuilding";
  return {
    id: crypto.randomUUID(),
    kind,
    tag,
    title:
      kind === "Exercise"
        ? (parent?.title || tag) + " practice"
        : kind === "Application"
          ? parent?.title || tag
          : "",
    body: kind === "Exercise" ? source?.draft || "" : "",
    reflection: "",
    prompt:
      kind === "Exercise"
        ? [
            prompts[tag],
            source?.idea ||
              parent?.reflection ||
              (parent?.kind === "Technique" ? parent.body : ""),
          ]
            .filter(Boolean)
            .join("\n\n")
        : "",
    stage: stages[0],
    project: "Legends of Science",
    location: "",
    sourceIds: source ? [source.id] : parent?.sourceIds || [],
    parent: parent?.id || "",
    updated: Date.now(),
  };
}
export function validWork(rows) {
  return (
    Array.isArray(rows) &&
    rows.every(
      (r) =>
        r &&
        types.includes(r.kind) &&
        categories.includes(r.tag) &&
        stages.includes(r.stage) &&
        [
          "id",
          "title",
          "prompt",
          "body",
          "reflection",
          "project",
          "location",
          "parent",
        ].every((k) => typeof r[k] === "string") &&
        /^[a-zA-Z0-9_-]{1,75}$/.test(r.id) &&
        Number.isSafeInteger(r.updated) &&
        r.updated >= 0 &&
        r.updated < 8640000000000000 &&
        Array.isArray(r.sourceIds) &&
        r.sourceIds.length <= 2 &&
        r.sourceIds.every((x) => typeof x === "string"),
    ) &&
    new Set(rows.map((r) => r.id)).size === rows.length
  );
}
export function words(s) {
  return s.trim() ? s.trim().split(/\s+/).length : 0;
}
