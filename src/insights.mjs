const token = /[\p{L}\p{N}]+(?:['’\-][\p{L}\p{N}]+)*/gu;
const words = (text) => text.toLowerCase().match(token) || [];
const cues = new Set(
  "red blue golden black white dark bright pale silver green grey gray amber soft rough smooth sharp hot warm cold cool icy heavy light wet dry sweet sour bitter salty metallic loud quiet faint silent shrill low deep dim vivid still narrow tall vast tiny huge thin thick distant strange old young shadowy fragrant dusty smoky damp rustling whisper whispered smell taste glow gleam echo shimmer".split(
    " ",
  ),
);
export function profileText(text) {
  const all = words(text),
    count = all.length;
  if (count < 2) return null;
  const paragraphs = text.split(/\n+/).filter((p) => words(p).length);
  const lengths = text
    .split(/[.!?…]+[”"’]*\s+|\n+/u)
    .map((s) => words(s).length)
    .filter(Boolean);
  const quoted = words(
    (text.match(/“[^”]*”|"[^"]*"|‘[^’]*’|^\s*[—–].+$/gmu) || []).join(" "),
  ).length;
  const bins = [0, 0, 0];
  lengths.forEach((n) => bins[n < 9 ? 0 : n < 21 ? 1 : 2]++);
  const freq = new Map();
  for (const w of all)
    if (
      cues.has(w) ||
      /(?:ous|ful|less|ish|ly|ent|ive|ant|ic|able|ible)$/.test(w)
    )
      freq.set(w, (freq.get(w) || 0) + 1);
  const windows = [];
  for (let i = 0; i + 100 <= count; i += 100)
    windows.push(new Set(all.slice(i, i + 100)).size);
  const unique = windows.length
    ? windows.reduce((a, b) => a + b, 0) / windows.length
    : (new Set(all).size * 100) / count;
  return {
    count,
    paragraphs: paragraphs.length,
    sentences: lengths.length,
    metrics: [
      count / lengths.length,
      (quoted * 100) / count,
      100 - (quoted * 100) / count,
      unique,
      count / paragraphs.length,
      lengths.length / paragraphs.length,
      ([...freq.values()].reduce((s, n) => s + n, 0) * 100) / count,
    ],
    bins,
    examples: [...freq]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6)
      .map(([w]) => w),
  };
}
export const normalized = (s) =>
  String(s || "")
    .normalize("NFKD")
    .toLowerCase()
    .replace(/[^\p{L}\d]/gu, "");
export function twins(a, b) {
  return (
    a.id !== b.id &&
    ((!!a.isbn && a.isbn === b.isbn) ||
      (!!normalized(a.title) &&
        normalized(a.title) === normalized(b.title) &&
        (!a.author ||
          !b.author ||
          normalized(a.author) === normalized(b.author))))
  );
}
export function picks(books) {
  const read = books.filter((b) => b.status !== 2 && !b.sample);
  return books
    .filter((b) => b.status === 2)
    .map((b) => {
      const series =
        !!b.series &&
        read.find((x) => x.series === b.series && +x.order < +b.order);
      const author = !!b.author && read.find((x) => x.author === b.author);
      const genre = read.filter((x) => b.genre && x.genre === b.genre);
      const rated = genre.filter((x) => x.rating >= 4);
      return {
        b,
        score:
          (series ? 9 : 0) +
          (author ? 4 : 0) +
          Math.min(3, genre.length) +
          Math.min(3, rated.length),
        why: series
          ? "Continue " + b.series
          : author
            ? "You read " + author.title
            : rated.length
              ? "You rated " + rated[0].title + " highly"
              : genre.length
                ? "More " + b.genre.toLowerCase()
                : "Explore a new part of your shelf",
      };
    })
    .sort((x, y) => y.score - x.score || (+x.b.order || 0) - (+y.b.order || 0));
}
export const types = [
  "Character",
  "Location",
  "Timeline",
  "Magic system",
  "Science system",
  "Faction",
  "Plot thread",
  "Mystery",
];
export function visibleCards(cards, book) {
  const unlocked = book.status === 3 ? Infinity : book.page;
  const rows = cards.filter((c) => c.book === book.id && c.at <= unlocked);
  return rows.filter(
    (c) =>
      !c.from ||
      (rows.some((r) => r.id === c.from) && rows.some((r) => r.id === c.to)),
  );
}
export const directives = {
  Worldbuilding:
    "Show the rules of the laboratory through a visitor’s mistake. Never explain the rule directly.",
  Dialogue:
    "Write six exchanges between Marie and Einstein. Let a change of subject reveal that the experiment failed.",
  "Character development":
    "Rewrite the eleven seconds from Marie’s point of view. Reveal her fear through a decision.",
  "Action & combat":
    "A door buckles as the machine starts. Keep the exit in view and force a change of tactics.",
  Foreshadowing:
    "Let Marie notice a single white hair. Give it an innocent explanation that will change meaning later.",
  "Science & magic":
    "Reveal the cost of time travel through a physical change before anyone explains the science.",
  Pacing:
    "Tell the same moment in 50, 150 and 300 words. Delay the revelation until the last sentence each time.",
  Description:
    "Describe the eleven seconds using sound and texture. Create suspense without revealing the outcome.",
  Voice:
    "Tell the same discovery in a laboratory report and then in a private confession. Keep the facts identical.",
  Suspense:
    "Build dread across eleven seconds. Cut away just before the result appears.",
};
export function generate(tag, scene, round, idea) {
  const extra = [
    "Begin with a physical detail.",
    "Leave one important fact unsaid.",
    "Start at the end and work backwards.",
    "Let the last line contradict the opening.",
    "Use a single recurring sound.",
    "Give the observer a secret objective.",
  ];
  const start = scene.trim() || "Einstein’s eleven-second experiment";
  return [
    start,
    directives[tag],
    extra[round % extra.length],
    idea?.trim() && "Apply your observation — " + idea.trim(),
  ]
    .filter(Boolean)
    .join("\n\n");
}
