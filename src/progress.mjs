import { roomAwards } from "./worlds.mjs";
import { categories, normalTag, words } from "./craft.mjs";

export const ranks = [
  [1, 0, "Curious Reader", "#ffcf91"],
  [5, 500, "Page Explorer", "#ade0c7"],
  [10, 1500, "Knowledge Seeker", "#b1d6ff"],
  [15, 3000, "Literary Apprentice", "#f1baff"],
  [20, 5000, "Story Analyst", "#8de5e5"],
  [25, 8000, "Worldbuilder", "#ffaf98"],
  [30, 12000, "Narrative Architect", "#d5c7ff"],
  [40, 20000, "Master Storyteller", "#ffc0dc"],
  [50, 35000, "Legendary Author", "#ffdf72"],
];
export function rankAt(xp) {
  const index = ranks.findLastIndex((r) => r[1] <= xp);
  const [base, min, title, color] = ranks[index],
    next = ranks[index + 1];
  const step = next ? (next[1] - min) / (next[0] - base) : 0;
  const level = next ? base + Math.floor((xp - min) / step) : base;
  return {
    index,
    title,
    color,
    level,
    next,
    from: min + (level - base) * step,
    to: next ? min + (level - base + 1) * step : null,
  };
}
export const stages = ["Discover", "Understand", "Practise", "Apply", "Refine"];
export const levels = ["Light", "Balanced", "Dedicated", "Author"];
export const minutes = [10, 25, 45, 60];
export const prices = {
  note: 10,
  study: 5,
  analyse: 20,
  word: 5,
  compare: 30,
  exercise: 50,
  apply: 75,
  book: 150,
  legacy: 5,
  technique: 0,
  revise: 0,
};
const MS = 86400000;
const stamp = (d) => Date.parse(d + "T00:00:00Z");
export const shift = (d, n) =>
  new Date(stamp(d) + n * MS).toISOString().slice(0, 10);
export const weekday = (d) => (new Date(stamp(d)).getUTCDay() + 6) % 7;
export const monday = (d) => shift(d, -weekday(d));
export const calendarDay = (d) =>
  [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, "0"),
    String(d.getDate()).padStart(2, "0"),
  ].join("-");
const validDate = (d) =>
  typeof d === "string" &&
  /^\d{4}-\d{2}-\d{2}$/.test(d) &&
  Number.isFinite(stamp(d)) &&
  shift(d, 0) === d;
const number = (x) => Number.isSafeInteger(x) && x >= 0;
const map = (v, fn) =>
  v &&
  typeof v === "object" &&
  !Array.isArray(v) &&
  Object.entries(v).every(([k, x]) => fn(x, k));
export function validGrowth(g) {
  return (
    g?.version === 1 &&
    number(g.intensity) &&
    g.intensity < 4 &&
    map(
      g.awards,
      (a, k) =>
        Array.isArray(a) &&
        Object.hasOwn(prices, k.split(":")[0]) &&
        (a[0] === "" || validDate(a[0])) &&
        typeof a[1] === "string",
    ) &&
    map(g.written, (x, d) => number(x) && validDate(d)) &&
    map(g.lengths, number) &&
    map(g.unlocked, validDate) &&
    (g.scienceStudies === undefined || map(g.scienceStudies, validDate)) &&
    map(
      g.bonuses,
      (x, k) => number(x) && x <= 100 && validDate(k.split(":")[0]),
    ) &&
    map(
      g.schedules,
      (s, d) =>
        validDate(d) &&
        Array.isArray(s) &&
        s.length <= 6 &&
        s.every((x) => number(x) && x < 7),
    ) &&
    (g.bonusDays === undefined || map(g.bonusDays, validDate)) &&
    map(g.focus, (s, d) => validDate(d) && categories.includes(s))
  );
}
export function scheduled(g, d) {
  const key = Object.keys(g.schedules)
    .filter((k) => k <= d)
    .sort()
    .pop();
  return key ? g.schedules[key] : [];
}
// Replay actual activity in calendar order. Rest and frozen days bridge a run
// without inventing activity. An unfinished day never consumes a freeze.
export function streaks(values, today, g) {
  const active = Object.keys(values)
    .filter((k) => values[k] > 0 && k <= today && validDate(k))
    .sort();
  const frozen = [],
    rests = [];
  let current = 0,
    longest = 0,
    freezes = 0,
    earned = 0,
    returns = 0,
    previous;
  for (const date of [...active, shift(today, 1)]) {
    if (previous && current) {
      for (let d = shift(previous, 1); d < date && d < today; d = shift(d, 1)) {
        if (scheduled(g, d).includes(weekday(d))) {
          rests.push(d);
          continue;
        }
        if (freezes) {
          freezes--;
          frozen.push(d);
        } else {
          current = 0;
          break;
        }
      }
    }
    if (date > today) break;
    if (previous && stamp(date) - stamp(previous) >= MS * 3) returns++;
    current++;
    longest = Math.max(longest, current);
    if (++earned % 7 === 0) freezes = Math.min(2, freezes + 1);
    previous = date;
  }
  const elapsed = Array.from({ length: weekday(today) + 1 }, (_, i) =>
    shift(monday(today), i),
  ).filter((d) => !scheduled(g, d).includes(weekday(d)));
  const hits = elapsed.filter((d) => values[d] > 0).length;
  return {
    current,
    longest,
    freezes,
    frozen,
    rests,
    returns,
    active: active.length,
    until: 7 - (earned % 7),
    consistency: elapsed.length
      ? Math.round((100 * hits) / elapsed.length)
      : null,
    hits,
    planned: elapsed.length,
  };
}
export const rarities = ["Common", "Rare", "Epic", "Legendary", "Mythic"];
function describe(verb, goal) {
  const phrase =
    goal === 1
      ? verb.replace(
          /\b(books|exercises|passages|skills|applications|times|days)\b/g,
          (x) => x.slice(0, -1),
        )
      : verb;
  return phrase.replace("#", goal.toLocaleString("en"));
}
function collection(c, skills, reading, writing) {
  const all = [];
  function series(group, key, amount, verb, goals, names, offset = 0) {
    goals.forEach((goal, i) =>
      all.push({
        id: key + "-" + goal,
        group,
        goal,
        amount,
        title: names[i],
        desc: describe(verb, goal),
        rarity: rarities[Math.min(4, offset + i)],
      }),
    );
  }
  series(
    "Reading",
    "minutes",
    c.minutes,
    "Read # minutes",
    [10, 120, 600, 3000, 12000],
    [
      "First light",
      "Two quiet hours",
      "Time traveller",
      "Deep immersion",
      "Keeper of time",
    ],
  );
  series(
    "Reading",
    "books",
    c.book,
    "Finish # books",
    [1, 5, 10, 25, 50],
    [
      "Story seeker",
      "Shelf starter",
      "Bookworm",
      "Library keeper",
      "Living library",
    ],
  );
  series(
    "Reading",
    "fantasy",
    c.fantasy,
    "Finish # fantasy books",
    [1, 5, 15],
    ["Beyond the gate", "Realm Traveller", "Dragon keeper"],
    1,
  );
  series(
    "Reading",
    "science",
    c.science,
    "Finish # science fiction books",
    [1, 5, 15],
    ["First orbit", "Universe Explorer", "Star navigator"],
    1,
  );
  series(
    "Reading",
    "words",
    c.word,
    "Save # vocabulary words",
    [5, 25, 100, 250, 500],
    [
      "Word collector",
      "Wordsmith",
      "Lexicographer",
      "Word alchemist",
      "Walking dictionary",
    ],
  );
  series(
    "Study",
    "notes",
    c.note + c.study,
    "Save # notes or studies",
    [3, 15, 50, 150],
    ["Close reader", "Margin writer", "Annotator", "Archive keeper"],
  );
  series(
    "Study",
    "analysis",
    c.analyse,
    "Analyse # passages",
    [1, 10, 50, 100, 250],
    [
      "Look closer",
      "Pattern seeker",
      "Literary detective",
      "The Scholar",
      "Critical eye",
    ],
  );
  series(
    "Study",
    "compare",
    c.compare,
    "Compare authors # times",
    [1, 5, 20],
    ["Two perspectives", "Cross-reader", "Voice curator"],
    1,
  );
  series(
    "Study",
    "breadth",
    skills.slice(0, 6).filter((s) => s.counts[0] > 0).length,
    "Discover all six highlight techniques",
    [6],
    ["Polymath"],
    2,
  );
  series(
    "Writing",
    "practice",
    c.exercise,
    "Complete # writing exercises",
    [1, 10, 25, 50, 100],
    [
      "First lines",
      "The Apprentice",
      "Story crafter",
      "Scene builder",
      "Prose architect",
    ],
  );
  series(
    "Writing",
    "apply",
    c.apply,
    "Apply # techniques to a manuscript",
    [1, 5, 15, 30, 50],
    [
      "From page to pen",
      "In the draft",
      "Story weaver",
      "Narrative designer",
      "The Author",
    ],
  );
  series(
    "Writing",
    "revise",
    c.revise,
    "Revise and reflect on # applications",
    [1, 5, 15, 30],
    ["Second look", "Line editor", "Sculptor", "Master reviser"],
    1,
  );
  series(
    "Writing",
    "written",
    c.written,
    "Write # words in exercises",
    [100, 1000, 5000, 20000, 50000],
    [
      "A paragraph",
      "A thousand words",
      "Gathering momentum",
      "Novella",
      "Novel distance",
    ],
  );
  const awards = [
    ["Worldbuilder", 50, 0],
    ["Dialogue Master", 20, 2],
    ["Character sculptor", 10, 2],
    ["Choreographer", 10, 2],
    ["The Prophet", 5, 3],
    ["Master of Science", 25, 0],
    ["Keeper of rhythm", 10, 2],
    ["Sensory artist", 10, 2],
    ["Voice finder", 10, 2],
  ];
  skills.forEach((s, i) => {
    const [name, n, k] = awards[i];
    series(
      "Skills",
      "skill" + i,
      s.counts[k],
      [
        "Discover # examples of ",
        "",
        "Complete # exercises in ",
        "Log # manuscript applications of ",
      ][k] + s.title,
      [n],
      [name],
      i < 6 ? 3 : 2,
    );
  });
  series(
    "Skills",
    "refined",
    skills.filter((s) => s.level === 10).length,
    "Complete all five stages in # skills",
    [1, 3, 9],
    ["Full circle", "Versatile pen", "Renaissance writer"],
    2,
  );
  series(
    "Habits",
    "days",
    reading.active,
    "Read on # days",
    [3, 14, 60, 180, 365],
    [
      "Getting started",
      "Regular",
      "Reading habit",
      "Dedicated reader",
      "A year of stories",
    ],
  );
  series(
    "Habits",
    "readrun",
    reading.longest,
    "Build a # day reading streak",
    [3, 7, 14, 30, 100],
    ["Spark", "On a roll", "Steady flame", "Unstoppable", "Eternal flame"],
  );
  series(
    "Habits",
    "writerun",
    writing.longest,
    "Build a # day writing streak",
    [3, 7, 14, 30],
    ["Daily pages", "Pen in motion", "Steady hand", "Writing ritual"],
    1,
  );
  series(
    "Habits",
    "return",
    reading.returns,
    "Resume reading after a break, # times",
    [1, 3, 10],
    ["Welcome back", "New beginnings", "The comeback"],
    0,
  );
  series(
    "Habits",
    "quests",
    c.perfect,
    "Complete every daily quest on # days",
    [1, 7, 30, 100],
    ["Quest complete", "Seven victories", "Trailblazer", "Odyssey"],
    1,
  );
  return all;
}
export function reconcile({
  books = [],
  notes = [],
  journal = {},
  days = {},
  today,
}) {
  const old = journal.growth,
    initial = !old;
  const g = old
    ? structuredClone(old)
    : {
        version: 1,
        awards: {},
        lengths: {},
        written: {},
        schedules: {},
        intensity: 1,
        focus: {},
        unlocked: {},
        bonuses: {},
      };
  const when = initial ? "" : today;
  function credit(type, id, tag = "", date = when) {
    const k = type + ":" + id;
    if (!Object.hasOwn(g.awards, k)) g.awards[k] = [date, tag];
  }
  function text(id, tag, body, date) {
    const n = words(body || "");
    if (!n) return;
    credit("exercise", id, tag, date);
    const delta = n - (g.lengths[id] || 0);
    if (delta > 0) {
      g.lengths[id] = n;
      if (date) g.written[date] = (g.written[date] || 0) + delta;
    }
  }
  for (const b of books)
    if (!b.sample && b.status === 3) {
      const finished =
        validDate(b.finished) && b.finished <= today ? b.finished : "";
      credit("book", b.id, b.genre, finished);
      if (finished) g.awards["book:" + b.id][0] = finished;
    }
  for (const n of notes) {
    const tag = normalTag(n.tag);
    credit("note", n.id, tag);
    if (n.idea.trim() && n.quote.trim()) credit("analyse", "n" + n.id, tag);
    text("n" + n.id, tag, n.draft, when);
  }
  for (const m of journal.marks || []) {
    if (m.kind === "Word" && m.text.trim()) credit("word", m.id);
    if (m.kind !== "Study") continue;
    const tag = categories[m.color];
    credit("study", m.id, tag);
    if (
      (m.analysis.trim() || m.responses?.slice(0, 4).some((t) => t.trim())) &&
      (m.observation.trim() || m.text.trim())
    )
      credit("analyse", "m" + m.id, tag);
    else if (initial) credit("legacy", m.id, tag);
  }
  for (const w of journal.work || []) {
    const d = initial && w.updated ? calendarDay(new Date(w.updated)) : when;
    const date = d <= today && validDate(d) ? d : when;
    if (w.kind === "Exercise") text("e" + w.id, w.tag, w.body, date);
    if (!w.body.trim()) continue;
    if (w.kind === "Technique") credit("technique", w.id, w.tag, date);
    if (w.kind === "Comparison") credit("compare", w.id, w.tag, date);
    if (w.kind === "Application" && ["Applied", "Revised"].includes(w.stage)) {
      credit("apply", w.id, w.tag, date);
      if (w.stage === "Revised" && w.reflection.trim())
        credit("revise", w.id, w.tag, date);
    }
  }
  const skills = categories.map((title) => ({
    title,
    counts: [0, 0, 0, 0, 0],
  }));
  const start = monday(today);
  const sum = (values) => Object.values(values).reduce((a, b) => a + b, 0);
  const read = Object.fromEntries(
    Object.entries(days)
      .filter(([d]) => d <= today)
      .map(([d, s]) => [d, Math.floor(s / 60)]),
  );
  const c = {
    minutes: Math.floor(sum(days) / 60),
    written: sum(g.lengths),
    fantasy: 0,
    science: 0,
    perfect: 0,
    ...Object.fromEntries(Object.keys(prices).map((k) => [k, 0])),
  };
  let xp = c.minutes;
  const daily = {},
    week = {},
    prior = categories.map(() => 0);
  for (const [key, [date, tag]] of Object.entries(g.awards)) {
    const type = key.split(":")[0];
    c[type]++;
    xp += prices[type];
    if (date === today) daily[type] = (daily[type] || 0) + 1;
    if (date >= start && date <= today) week[type] = (week[type] || 0) + 1;
    if (type === "book") {
      if (tag === "Fantasy") c.fantasy++;
      if (tag === "Science fiction") c.science++;
    }
    const i = categories.indexOf(tag);
    if (i < 0) continue;
    const step = {
      study: 0,
      note: 0,
      technique: 0,
      analyse: 1,
      compare: 1,
      exercise: 2,
      apply: 3,
      revise: 4,
    }[type];
    if (step !== undefined) {
      skills[i].counts[step]++;
      if (date !== today) prior[i]++;
      if (date === today) daily[tag] = (daily[tag] || 0) + 1;
    }
  }
  for (const s of skills) {
    s.level = s.counts.filter((n) => n > 0).length * 2;
    s.next = s.counts.indexOf(0);
  }
  const reading = streaks(read, today, g),
    writing = streaks(g.written, today, g);
  const i = g.intensity,
    dayIndex = Math.floor(stamp(today) / MS);
  const weak = categories.filter((_, k) => prior[k] === Math.min(...prior));
  const focus = (g.focus[today] ??= weak[dayIndex % weak.length]);
  const tasks = [],
    weekly = [];
  function quest(group, id, title, amount, goal, reward, action) {
    const key =
      (group === tasks ? today : start) +
      ":" +
      (group === tasks ? "d" : "w") +
      id;
    if (amount >= goal && !g.bonuses[key]) {
      g.bonuses[key] = reward;
      if (group === weekly) (g.bonusDays ??= {})[key] = today;
    }
    group.push({
      key,
      title,
      amount,
      goal,
      reward,
      done: amount >= goal,
      claimed: !!g.bonuses[key],
      action,
    });
  }
  quest(
    tasks,
    "read",
    "Read for " + minutes[i] + " minutes",
    read[today] || 0,
    minutes[i],
    25,
    "read",
  );
  if (i === 0)
    quest(
      tasks,
      "study",
      "Save a note or highlight",
      (daily.study || 0) + (daily.note || 0),
      1,
      30,
      "note",
    );
  else if (dayIndex % 2 === 0)
    quest(
      tasks,
      "study",
      "Analyse a passage",
      daily.analyse || 0,
      1,
      30,
      "analyse",
    );
  else
    quest(
      tasks,
      "study",
      "Work on " + focus,
      daily[focus] || 0,
      1,
      30,
      "focus",
    );
  if (i >= 1)
    quest(tasks, "word", "Save vocabulary", daily.word || 0, i, 15, "word");
  if (i >= 2)
    quest(
      tasks,
      "write",
      "Write original words",
      g.written[today] || 0,
      i === 2 ? 75 : 100,
      50,
      "exercise",
    );
  const bonusKey = today + ":all";
  if (tasks.every((t) => t.done)) g.bonuses[bonusKey] ??= 75;
  const dates = Array.from({ length: 7 }, (_, j) => shift(start, j));
  const weekMin = Math.floor(
    dates.reduce((n, d) => n + (days[d] || 0), 0) / 60,
  );
  const activeDays = dates.filter((d) => read[d] > 0).length;
  const planned = dates.filter(
    (d) => !scheduled(g, d).includes(weekday(d)),
  ).length;
  const daysGoal = Math.max(1, Math.min(planned, [3, 4, 5, 6][i]));
  quest(weekly, "day", "Reading days", activeDays, daysGoal, 100, "read");
  quest(
    weekly,
    "min",
    "Minutes read",
    weekMin,
    Math.min([30, 90, 180, 300][i], minutes[i] * planned) || minutes[i],
    100,
    "read",
  );
  quest(
    weekly,
    "skill",
    "Writing exercises",
    week.exercise || 0,
    [1, 2, 3, 4][i],
    100,
    "exercise",
  );
  c.perfect = Object.keys(g.bonuses).filter((k) => k.endsWith(":all")).length;
  const sci = new Set(
    books
      .filter((b) => !b.sample && b.genre === "Science fiction")
      .map((b) => b.id),
  );
  for (const [id, book] of [
    ...notes.map((n) => ["n" + n.id, n.book]),
    ...(journal.marks || []).map((m) => ["m" + m.id, m.book]),
  ]) {
    if (sci.has(book) && g.awards["analyse:" + id])
      (g.scienceStudies ??= {})[id] ??= today;
  }
  const list = collection(c, skills, reading, writing);
  for (const a of list) {
    if (a.amount >= a.goal) g.unlocked[a.id] ??= today;
    a.date = g.unlocked[a.id];
  }
  xp += sum(g.bonuses);
  const worlds = roomAwards(g, c, reading, rankAt(xp), today);
  return {
    growth: g,
    changed: JSON.stringify(g) !== JSON.stringify(old),
    xp,
    rank: rankAt(xp),
    worlds,
    tasks,
    weekly,
    bonus: g.bonuses[bonusKey],
    focus,
    skills,
    reading,
    writing,
    list,
    c,
    today,
    read,
  };
}
