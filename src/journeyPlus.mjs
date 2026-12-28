import { shift, monday, scheduled, weekday, prices } from "./progress.mjs";

// The reward key is an existing, permanent achievement ID. No XP is spent.
export const collection = [
  ["theme", "Fern", "minutes-10", "Fern glade"],
  ["theme", "Lantern", "books-1", "Lantern light"],
  ["theme", "Cosmic", "science-5", "Cosmic Observatory"],
  ["motion", "Fireflies", "days-3", "Fireflies"],
  ["motion", "Stardust", "science-1", "Stardust"],
  ["shelf", "Walnut", "notes-3", "Walnut stacks"],
  ["shelf", "Midnight", "practice-1", "Midnight gallery"],
  ["sound", "Waves", "minutes-120", "Ocean waves"],
  ["sound", "Wind", "fantasy-1", "Highland wind"],
  ["title", "Marginalia", "analysis-1", "Keeper of Margins"],
  ["title", "Wanderer", "fantasy-5", "Realm Wanderer"],
  ["title", "Cartographer", "compare-1", "Story Cartographer"],
  ["title", "Architect", "apply-5", "Architect of Worlds"],
  ["emblem", "Moon", "words-5", "Crescent"],
  ["emblem", "Feather", "practice-1", "Golden quill"],
  ["emblem", "Planet", "science-1", "Ringed planet"],
  ["emblem", "Compass", "readrun-7", "North star"],
  [
    "card",
    "Quay",
    "minutes-10",
    "The Silent Quay",
    "A boat returns with every lantern lit. Who sent it back?",
  ],
  [
    "card",
    "Palace",
    "fantasy-1",
    "The Sleeping Palace",
    "An entire city wakes at dusk. Write its first sound.",
  ],
  [
    "card",
    "Signal",
    "science-1",
    "The Last Signal",
    "A transmission arrives from a planet that no longer exists. What does it ask?",
  ],
  [
    "card",
    "Archive",
    "words-5",
    "The Glass Archive",
    "A librarian finds a word that changes meaning each night. Show its effect.",
  ],
  [
    "card",
    "Tower",
    "practice-1",
    "The Clockmaker",
    "A tower loses a minute each morning. Who notices first?",
  ],
  [
    "card",
    "Gate",
    "apply-1",
    "The Mirror Gate",
    "At the gate, a traveller must surrender a memory. Which one do they offer?",
  ],
  [
    "card",
    "Vale",
    "readrun-7",
    "Seven Dawns",
    "Describe the same valley before and after a promise is broken.",
  ],
  [
    "card",
    "Eclipse",
    "refined-1",
    "The Second Sun",
    "A second sun rises and every shadow points north. What has changed?",
  ],
].map(([kind, id, badge, name, prompt]) => ({ kind, id, badge, name, prompt }));
export const defaults = {
  name: "",
  theme: "",
  motion: "",
  shelf: "",
  title: "",
  emblem: "",
  sound: false,
  haptic: false,
  reduced: false,
  celebrations: true,
  personal: true,
};
export function validLook(look) {
  return (
    !!look &&
    typeof look === "object" &&
    !Array.isArray(look) &&
    Object.entries(look).every(([key, v]) => {
      if (key === "name") return typeof v === "string" && v.length <= 40;
      if (!Object.hasOwn(defaults, key)) return false;
      if (typeof defaults[key] === "boolean") return typeof v === "boolean";
      return (
        v === "" ||
        collection.some((item) => item.kind === key && item.id === v)
      );
    })
  );
}
export const owns = (growth, kind, id) =>
  collection.some(
    (r) => r.id === id && r.kind === kind && growth?.unlocked?.[r.badge],
  );
export function preferences(extra) {
  const look = { ...defaults, ...extra.look };
  for (const k of ["theme", "motion", "shelf", "title", "emblem"])
    if (!owns(extra.growth, k, look[k])) look[k] = "";
  return look;
}
export const available = (g, k) =>
  collection
    .filter((item) => item.kind === k && g?.unlocked?.[item.badge])
    .map((i) => i.id);
export function recap(p, days, unit, offset = 0) {
  const monthly = unit === "Month",
    today = p.today;
  const first = new Date(today.slice(0, 7) + "-01T00:00:00Z");
  function boundary(n) {
    if (!monthly) return shift(monday(today), n * 7);
    return new Date(
      Date.UTC(first.getUTCFullYear(), first.getUTCMonth() + n, 1),
    )
      .toISOString()
      .slice(0, 10);
  }
  const start = boundary(offset),
    last = shift(boundary(offset + 1), -1),
    end = last > today ? today : last;
  const inRange = (d) => d >= start && d <= end;
  const dates = [];
  for (let d = start; d <= last; d = shift(d, 1)) dates.push(d);
  const activity = dates.map((date) => ({
    date,
    seconds: date <= end ? days[date] || 0 : 0,
    words: date <= end ? p.growth.written[date] || 0 : 0,
  }));
  const minutes = Math.floor(activity.reduce((n, t) => n + t.seconds, 0) / 60);
  const stats = {
    minutes,
    days: activity.filter((a) => a.seconds >= 60).length,
    words: activity.reduce((n, t) => n + t.words, 0),
    writingDays: activity.filter((a) => a.words).length,
    book: 0,
    exercise: 0,
    apply: 0,
    analyse: 0,
    quests: 0,
  };
  // The difference between lifetime minute totals attributes partial minutes once.
  const before = Object.entries(days).reduce(
    (n, [d, s]) => (d < start ? n + s : n),
    0,
  );
  let xp = Math.floor(
    ((before % 60) + activity.reduce((n, a) => n + a.seconds, 0)) / 60,
  );
  const skills = new Map();
  for (const [id, [date, tag]] of Object.entries(p.growth.awards)) {
    if (!inRange(date)) continue;
    const k = id.split(":")[0];
    if (Object.hasOwn(stats, k)) stats[k]++;
    xp += prices[k];
    if (tag && p.skills.some((s) => s.title === tag))
      skills.set(tag, (skills.get(tag) || 0) + 1);
  }
  for (const [key, b] of Object.entries(p.growth.bonuses)) {
    if (!inRange(p.growth.bonusDays?.[key] || key.slice(0, 10))) continue;
    xp += b;
    if (!key.endsWith(":all")) stats.quests++;
  }
  const badges = p.list.filter((a) => inRange(a.date));
  return {
    start,
    last,
    end,
    activity,
    ...stats,
    xp,
    badges,
    lead: [...skills.entries()].sort((a, b) => b[1] - a[1])[0]?.[0],
  };
}
export function encouragement(p, current, look, goal) {
  const { today, read, skills, c, focus, growth } = p;
  if (!look.personal) return null;
  const name = look.name.trim();
  const addressed = name ? ", " + name : "";
  const minutes = read[today] || 0;
  const last = Object.keys(read)
    .filter((d) => read[d] > 0 && d < today)
    .sort()
    .at(-1);
  const message = (text, action = "read", skill = focus) => ({
    text,
    action: !current && action === "note" ? "exercise" : action,
    skill,
  });
  const book =
    current &&
    !current.sample &&
    current.status === 1 &&
    current.page > 0 &&
    current.total > 0
      ? current
      : null;
  const practiced = skills
    .filter((s) => s.counts[1] >= 3 && !s.counts[2])
    .sort((a, b) => b.counts[1] - a.counts[1])[0];
  if (
    c.exercise >= 50 &&
    Object.entries(growth.awards).some(
      ([id, [d]]) => id.startsWith("exercise:") && d === today,
    ) &&
    [50, 100, 150, 200].includes(c.exercise)
  )
    return message(
      "You’ve completed " +
        c.exercise +
        " exercises" +
        addressed +
        ". Compare an early scene with your latest one.",
      "review",
    );
  if (!minutes && scheduled(growth, today).includes(weekday(today)))
    return message(
      "Today is a rest day" +
        addressed +
        ". Your streaks are safe. Read for pleasure if you feel like it.",
    );
  if (!minutes && last && last <= shift(today, -3))
    return message(
      "Welcome back" +
        addressed +
        ". A few pages are enough to find your place again.",
    );
  if (book) {
    const left = book.total - book.page,
      unit = book.format === "EPUB" ? "section" : "page";
    if (left === 0)
      return message(
        "You’re on the last " +
          unit +
          " of " +
          book.title +
          ". What will you remember about its ending?",
        "note",
      );
    if (
      left > 0 &&
      left <=
        Math.min(book.format === "EPUB" ? 3 : 25, Math.ceil(book.total * 0.15))
    )
      return message(
        "Only " +
          left +
          " " +
          unit +
          (left === 1 ? "" : "s") +
          " left in " +
          book.title +
          ". Watch how the author brings the ending together.",
      );
  }
  if (practiced)
    return message(
      "You’ve studied " +
        practiced.title.toLowerCase() +
        " " +
        practiced.counts[1] +
        " times. Try it in a scene of your own.",
      "exercise",
      practiced.title,
    );
  if (goal > 0 && minutes > 0 && minutes < goal && goal - minutes <= 10)
    return message(
      "Just " +
        (goal - minutes) +
        " more minute" +
        (goal - minutes === 1 ? "" : "s") +
        " to reach today’s goal" +
        addressed +
        ".",
    );
  if (goal > 0 && minutes >= goal)
    return message(
      "You’ve reached your reading goal" +
        addressed +
        ". Save one detail that made the story feel real.",
      "note",
    );
  const milestone = [50, 25, 10, 1].find((n) => c.exercise === n);
  if (milestone)
    return message(
      "You’ve written " +
        milestone +
        " exercise" +
        (milestone === 1 ? "" : "s") +
        ". Which idea belongs in your manuscript?",
      "review",
    );
  if (p.reading.current >= 3 && !minutes)
    return message(
      p.reading.current +
        " reading days in your streak" +
        addressed +
        ". Make time for one scene today.",
    );
  if (c.study || c.note || minutes) {
    const questions = {
      Dialogue:
        "What does one speaker need, and how do they avoid asking for it?",
      Worldbuilding:
        "Which ordinary object tells you something about this world?",
      "Character development":
        "Which small decision changed how you saw a character?",
      "Action & combat":
        "What makes it easy to follow the action in this scene?",
      "Science & magic": "What is the price of using this power or technology?",
      Foreshadowing:
        "Which detail might mean something different on a second reading?",
      Pacing:
        "Where did the sentences become shorter? What changed in that moment?",
      Description: "Which sound or texture makes this scene feel real?",
      Voice: "Which word could only this narrator have chosen?",
    };
    return message(
      "Today’s focus is " + focus.toLowerCase() + ". " + questions[focus],
      "note",
      focus,
    );
  }
  if (name)
    return message(
      "Welcome" +
        addressed +
        ". Read one scene and notice where your attention shifts.",
    );
  return null;
}
export function milestones(prev, p) {
  if (!prev || p.xp < prev.xp) return null;
  const badges = p.list.filter((a) => a.date && !prev.growth.unlocked[a.id]);
  const rewards = collection.filter((r) =>
    badges.some((a) => a.id === r.badge),
  );
  for (const r of p.worlds || [])
    if (r.date && !prev.growth.unlocked[r.badge]) {
      rewards.push(r);
      badges.push({ id: r.badge, title: r.name + " unlocked" });
    }
  const level = p.rank.level > prev.rank.level;
  const quest = [...p.tasks, ...p.weekly].find(
    (t) => t.claimed && !prev.growth.bonuses[t.key],
  );
  if (!badges.length && !level && !quest) return null;
  return {
    badges,
    rewards,
    level: level ? p.rank.level : null,
    rank: p.rank.title,
    quest: quest
      ? p.bonus && !prev.bonus
        ? "Daily quests complete"
        : quest.title
      : "",
    xp: p.xp,
    from: prev.xp,
  };
}
