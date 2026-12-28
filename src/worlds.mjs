// The palette is shared by the landscape preview, edge effects and reading surface.
export const rooms = [
  [
    "library",
    "Medieval Library",
    "candle",
    "#422136",
    "#c87138",
    "#ffdc94",
    { Fireplace: 64, Library: 46 },
  ],
  [
    "forest",
    "Enchanted Forest",
    "flies",
    "#10393b",
    "#409678",
    "#d2ffab",
    { Forest: 53, Breeze: 38, Stream: 62 },
  ],
  [
    "cosmos",
    "Cosmic Observatory",
    "stars",
    "#151837",
    "#7257aa",
    "#d9c9ff",
    { Space: 52, Engines: 27 },
  ],
  [
    "cafe",
    "Rainy Café",
    "rain",
    "#432f42",
    "#af7655",
    "#ffe4a5",
    { Rain: 72, Café: 39 },
  ],
  [
    "lab",
    "Scientist’s Laboratory",
    "current",
    "#0a3146",
    "#258eac",
    "#82f3ff",
    { Electricity: 43, Engines: 38 },
  ],
  [
    "winter",
    "Winter Cabin",
    "snow",
    "#243853",
    "#829fb4",
    "#fae3b1",
    { Fireplace: 55, Breeze: 46 },
  ],
  [
    "kingdom",
    "Ancient Kingdom",
    "petals",
    "#573340",
    "#cc8058",
    "#ffe393",
    { Breeze: 48, Bells: 40 },
  ],
  [
    "ship",
    "Interstellar Voyage",
    "warp",
    "#122341",
    "#4e73ac",
    "#aeeaff",
    { Engines: 63, Space: 43 },
  ],
  [
    "sea",
    "Underwater Sanctuary",
    "water",
    "#082d44",
    "#0e898e",
    "#94ffed",
    { Depths: 72, Stream: 21 },
  ],
  [
    "gothic",
    "Gothic Study",
    "storm",
    "#34172c",
    "#943947",
    "#ffc185",
    { Thunder: 40, Rain: 67, Clock: 38 },
  ],
  [
    "archive",
    "Ancient Library",
    "dust",
    "#422724",
    "#a76944",
    "#fff1a5",
    { Library: 67, Clock: 24, Fireplace: 25 },
    300,
    "Read for 5 hours",
    "minutes",
  ],
  [
    "tower",
    "Wizard’s Tower",
    "flies",
    "#352056",
    "#955393",
    "#fcdaff",
    { Bells: 36, Breeze: 42, Fireplace: 32 },
    3,
    "Finish 3 fantasy books",
    "fantasy",
  ],
  [
    "quantum",
    "Quantum Laboratory",
    "current",
    "#13313b",
    "#228378",
    "#a1ffd0",
    { Electricity: 56, Space: 32, Clock: 21 },
    10,
    "Analyse 10 passages in science fiction books",
    "scienceStudies",
  ],
  [
    "celestial",
    "Celestial Archives",
    "stars",
    "#221443",
    "#534994",
    "#ffecaf",
    { Space: 58, Library: 35, Bells: 20 },
    30,
    "Reach a 30-day reading streak",
    "longest",
  ],
  [
    "writer",
    "Master Writer’s Study",
    "candle",
    "#381e1c",
    "#9b4c28",
    "#ffce82",
    { Fireplace: 60, Rain: 37, Library: 38 },
    50,
    "Complete 50 writing exercises",
    "exercise",
  ],
  [
    "legend",
    "Legendary Observatory",
    "warp",
    "#201e38",
    "#965383",
    "#ffd98e",
    { Space: 60, Engines: 36, Bells: 25 },
    50,
    "Reach Legendary Author at level 50",
    "level",
  ],
].map(([id, name, effect, ink, sky, light, sounds, goal, task, metric]) => ({
  id,
  name,
  effect,
  ink,
  sky,
  light,
  sounds,
  goal,
  task,
  metric,
}));
export const moods = [
  ["Peaceful", "#79b899", "flies", { Stream: 45, Forest: 27 }],
  ["Mystery", "#7567b3", "dust", { Breeze: 42, Clock: 26 }],
  ["Suspense", "#574568", "storm", { Engines: 42, Clock: 58 }],
  ["Battle", "#ce5d37", "storm", { Breeze: 80, Thunder: 56 }],
  ["Discovery", "#60cbd2", "stars", { Space: 42, Bells: 32 }],
  ["Sadness", "#597fac", "rain", { Rain: 75 }],
  ["Romance", "#df8188", "candle", { Fireplace: 56 }],
  ["Cosmic horror", "#613384", "warp", { Space: 70, Depths: 58 }],
].map(([name, tint, effect, sounds]) => ({ name, tint, effect, sounds }));
export const roomFor = (id) => rooms.find((r) => r.id === id);
export const unlocked = (r, g) =>
  !!r && (!r.goal || !!g?.unlocked?.["room-" + r.id]);
export function roomAwards(g, c, reading, rank, today) {
  const values = {
    ...c,
    longest: reading.longest,
    level: rank.level,
    scienceStudies: Object.keys(g.scienceStudies || {}).length,
  };
  return rooms
    .filter((r) => r.goal)
    .map((r) => {
      const id = "room-" + r.id,
        amount = values[r.metric] || 0;
      if (amount >= r.goal) g.unlocked[id] ??= today;
      return { ...r, amount, date: g.unlocked[id], badge: id };
    });
}
export const modes = [
  "Battery saver",
  "Balanced",
  "Cinematic",
  "Reduced motion",
];
export const lighting = ["Auto", "Light", "Dark"];
export const profile = {
  room: "",
  mode: "Balanced",
  intensity: 52,
  light: "Auto",
  mood: "",
  pins: {},
  mix: "",
  playlist: "",
  duration: 25,
  objective: "",
  technique: "",
  wake: false,
  ruler: 0,
  turn: false,
  autoHide: true,
};
export function forBook(j, id) {
  const cfg = { ...profile, ...j.environments?.[id] };
  if (!unlocked(roomFor(cfg.room), j.growth)) cfg.room = "";
  return cfg;
}
export const moodAt = (cfg, page) =>
  moods.find((m) => m.name === (cfg.pins[page] || cfg.mood));
export function lightingAt(light, hour) {
  return light === "Auto"
    ? hour >= 6 && hour < 12
      ? "Morning"
      : hour >= 12 && hour < 17
        ? "Afternoon"
        : hour >= 17 && hour < 20
          ? "Evening"
          : "Night"
    : light;
}
export function palette(cfg, page, hour) {
  const room = roomFor(cfg.room),
    m = moodAt(cfg, page);
  if (!room && !m) return {};
  const stage = lightingAt(cfg.light, hour),
    dark = ["Dark", "Night"].includes(stage);
  const ink = room?.ink || "#242335",
    tint = m?.tint || room.sky;
  const base = dark
    ? stage === "Night"
      ? "#090b12"
      : "#14131b"
    : stage === "Evening"
      ? "#ffe7be"
      : stage === "Morning"
        ? "#fffdf1"
        : "#fffdfa";
  const blend = (a, b, n) =>
    "color-mix(in srgb, " + a + " " + n + "%, " + b + ")";
  const sheet = blend(
    base,
    blend(ink, tint, m ? 30 : 78),
    100 - Math.round(cfg.intensity * (dark ? 0.47 : 0.13)),
  );
  const type = dark ? "#fbf2e5" : "#22202a";
  return {
    "--sheet": sheet,
    "--type": type,
    "--edge": blend(sheet, type, 76),
    "--tint": blend(sheet, type, 93),
    "--mark": dark ? room?.light || "#ffda93" : ink,
    "--shine": room?.light || "#ffe6af",
    "--hue": tint,
    "--strength": cfg.intensity / 100,
  };
}
export function mixFor(cfg, page, j) {
  if (cfg.mix === "silent") return {};
  const preset = j.mixtures?.find((m) => m.id === cfg.mix);
  const base =
    (cfg.mix === "custom" ? cfg.layers : preset?.layers) ||
    roomFor(cfg.room)?.sounds ||
    {};
  const mood = moodAt(cfg, page);
  if (!mood) return { ...base };
  return {
    ...Object.fromEntries(
      Object.entries(base).map(([k, v]) => [k, Math.round(v * 0.55)]),
    ),
    ...mood.sounds,
  };
}
export const senses = ["Sight", "Sound", "Smell", "Touch", "Taste", "Emotion"];
export const questions = [
  "What emotion does this passage create?",
  "Which sensory details create that feeling?",
  "How do sentence lengths and pauses shape the mood?",
  "What makes this fictional world believable?",
  "How could you use this in your own novel?",
];
export function challenge(m) {
  const cues =
    m.senses?.map((s) => s.toLowerCase()).join(", ") ||
    "sound, touch and smell";
  return (
    "In 200 words, describe the eleven seconds of Einstein’s experiment in Legends of Science through " +
    cues +
    ". Let the reader sense that something has gone wrong without saying it directly." +
    (m.responses?.[4]?.trim()
      ? "\n\nTry this idea · " + m.responses[4].trim()
      : "")
  );
}
const record = (x) => !!x && typeof x === "object" && !Array.isArray(x);
const str = (x) => typeof x === "string";
const range = (x, max) => Number.isInteger(x) && x >= 0 && x <= max;
const mood = (x) => x === "" || moods.some((m) => m.name === x);
export function validEnvironment(j) {
  return (
    (j.environments === undefined ||
      (record(j.environments) &&
        Object.values(j.environments).every(
          (c) =>
            record(c) &&
            (c.layers === undefined ||
              (record(c.layers) &&
                Object.values(c.layers).every((n) => range(n, 100)))) &&
            (c.room === "" || !!roomFor(c.room)) &&
            modes.includes(c.mode) &&
            range(c.intensity, 100) &&
            lighting.includes(c.light) &&
            mood(c.mood) &&
            record(c.pins) &&
            Object.entries(c.pins).every(
              ([n, v]) => /^[1-9]\d*$/.test(n) && mood(v),
            ) &&
            [c.objective, c.technique, c.playlist, c.mix].every(str) &&
            range(c.ruler, 95) &&
            range(c.duration, 240) &&
            [c.autoHide, c.turn, c.wake].every((v) => typeof v === "boolean"),
        ))) &&
    (j.mixtures === undefined ||
      (Array.isArray(j.mixtures) &&
        j.mixtures.every(
          (v) =>
            record(v) &&
            str(v.id) &&
            str(v.name) &&
            record(v.layers) &&
            Object.values(v.layers).every((n) => range(n, 100)),
        ))) &&
    (j.fadeSeconds === undefined || range(j.fadeSeconds, 10)) &&
    j.marks.every(
      (m) =>
        m &&
        (m.senses === undefined ||
          (Array.isArray(m.senses) &&
            m.senses.every((s) => senses.includes(s)))) &&
        (m.responses === undefined ||
          (Array.isArray(m.responses) &&
            m.responses.length === 5 &&
            m.responses.every(str))),
    )
  );
}
