import React, { useState, useMemo, useEffect, useRef } from "react";
import {
  BookOpen,
  Compass,
  Telescope,
  Feather,
  ScrollText,
  Castle,
  Orbit,
  Crown,
  Gem,
  Flame,
  Snowflake,
  Check,
  ChevronRight,
  ChevronLeft,
  Sparkles,
  Target,
  Lock,
  PenLine,
  Radar,
  Trophy,
  Star,
  Library,
  BookMarked,
} from "lucide-react";
import { useRhythm, toast, day } from "./Rhythm";
import { patch, useJournal, journal } from "./journal";
import {
  reconcile,
  rankAt,
  ranks,
  levels,
  minutes,
  scheduled,
  shift,
  weekday,
  monday,
  stages,
  rarities,
} from "./progress.mjs";
import "./progress.css";
const quotes = [
  "Every page is a lesson in a choice another writer made.",
  "Read until a sentence surprises you. Pause there.",
  "Find the moment a character changes their mind.",
  "The smallest detail can make a distant world feel lived in.",
  "A few quiet minutes still move the story forward.",
  "Follow the question that pulls you to the next page.",
  "Listen for what a character leaves unsaid.",
  "Notice where the writer lets the reader imagine the rest.",
  "One good observation can become tomorrow’s scene.",
  "The second reading is where the craft comes into view.",
  "Look for a rule of this world hidden inside an ordinary habit.",
  "When the pace changes, listen to the length of the sentences.",
  "Read for pleasure today. Curiosity will do the rest.",
];
const icons = [
  BookOpen,
  Compass,
  Telescope,
  Feather,
  ScrollText,
  Castle,
  Orbit,
  Crown,
  Gem,
];
const datestr = (d, year = true) =>
  new Date(d + "T12:00:00").toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: year ? "numeric" : undefined,
  });
const fmt = (n) => n.toLocaleString("en");
const weekdays = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
export function useProgress(books, notes) {
  const { days } = useRhythm(),
    extra = useJournal();
  const [today, set] = useState(day());
  const prior = useRef(null);
  const waiting = useRef(null);
  useEffect(() => () => waiting.current?.(), []);
  useEffect(() => {
    const tick = () => set(day()),
      t = setInterval(tick, 20000);
    document.addEventListener("visibilitychange", tick);
    return () => {
      clearInterval(t);
      document.removeEventListener("visibilitychange", tick);
    };
  }, []);
  const state = useMemo(
    () => reconcile({ books, notes, journal: extra, days, today }),
    [books, notes, extra, days, today],
  );
  useEffect(() => {
    if (state.changed && journal() === extra) patch({ growth: state.growth });
    const prev = prior.current;
    prior.current = state;
    if (!prev || state.xp < prev.xp) return;
    const wins = state.list.filter(
      (x) => x.date && !prev.growth.unlocked[x.id],
    );
    const promotion = state.rank.level > prev.rank.level;
    const quest = [...state.tasks, ...state.weekly].find(
      (t) => t.claimed && !prev.growth.bonuses[t.key],
    );
    const msg = promotion
      ? "Level " + state.rank.level + " · " + state.rank.title
      : wins.length
        ? "Unlocked · " +
          wins[0].title +
          (wins.length > 1 ? " + " + (wins.length - 1) : "")
        : quest
          ? state.bonus && !prev.bonus
            ? "All daily quests complete · +75 XP"
            : quest.title + " · +" + quest.reward + " XP"
          : "";
    if (msg) {
      waiting.current?.();
      let observer;
      function announce() {
        if (document.querySelector("dialog[open]")) return;
        observer?.disconnect();
        toast(msg, "win");
      }
      const timer = setTimeout(() => {
        observer = new MutationObserver(announce);
        observer.observe(document.body, { childList: true, subtree: true });
        announce();
      }, 450);
      waiting.current = () => {
        clearTimeout(timer);
        observer?.disconnect();
      };
    }
  }, [state]);
  return state;
}
function Rank({ p, compact = false }) {
  const { rank: r, xp } = p,
    Icon = icons[r.index];
  return (
    <div
      className={"guildRank " + (compact ? "compactRank" : "")}
      style={{ "--gold": r.color }}
    >
      <div className="guildLine">
        <span className="guildSeal" key={r.level}>
          <Icon />
        </span>
        <div className="guildName">
          <small>
            Level {r.level} · {fmt(xp)} XP
          </small>
          <strong>{r.title}</strong>
        </div>
        {compact ? <ChevronRight /> : <Star />}
      </div>
      <div className="guildTrack">
        <i
          style={{
            width: (r.to ? (100 * (xp - r.from)) / (r.to - r.from) : 100) + "%",
          }}
        />
      </div>
      <div className="guildFooter">
        <span>
          {r.to
            ? fmt(r.to - xp) + " XP to level " + (r.level + 1)
            : "Highest rank reached"}
        </span>
        <span>
          {p.tasks.filter((q) => q.done).length}/{p.tasks.length} quests
        </span>
      </div>
    </div>
  );
}
function Ladder({ p }) {
  return (
    <details className="guildDetails">
      <summary>Ranks and XP rewards</summary>
      {ranks.map(([l, min, title], i) => {
        const Icon = icons[i];
        return (
          <div
            key={title}
            className={"tier " + (i === p.rank.index ? "here" : "")}
          >
            <Icon />
            <span>
              {title}
              <small>Level {l}</small>
            </span>
            <b>{fmt(min)} XP</b>
          </div>
        );
      })}
      <p>
        Earn 1 XP per minute, 5 per highlight or word, 10 per notebook note, 20
        per analysis, 30 per author comparison, 50 per exercise with writing, 75
        per manuscript application and 150 per finished personal book.
      </p>
      <small>
        Each milestone pays once per entry. Your level follows the new rank
        thresholds. Deleting an entry keeps earned XP. Previous studies keep at
        least their original credit. Sample book completions are excluded.
      </small>
    </details>
  );
}
function Tasks({ items, act, focus }) {
  return items.map((t) => (
    <button
      className={"quest " + (t.done ? "claimed" : "")}
      key={t.key}
      onClick={() => act(t.action, focus)}
      disabled={t.done}
    >
      <span className="questIcon">
        {t.done ? <Check /> : t.action === "read" ? <BookOpen /> : <PenLine />}
      </span>
      <span className="questTitle">
        {t.title}
        <small>
          {t.done ? "Completed" : fmt(t.amount) + " / " + fmt(t.goal)}
        </small>
        <span className="questTrack">
          <i
            style={{
              width:
                (t.done ? 100 : Math.min(100, (t.amount / t.goal) * 100)) + "%",
            }}
          />
        </span>
      </span>
      <span>{t.claimed && !t.done ? "XP earned" : "+" + t.reward + " XP"}</span>
      {!t.done && <ChevronRight />}
    </button>
  ));
}
function Quests({ p, act }) {
  const { growth: g, today } = p;
  const { month, year } = useJournal();
  const done = Object.entries(g.awards)
    .filter(([k]) => k.startsWith("book:"))
    .map(([, v]) => v[0]);
  return (
    <>
      <Ladder p={p} />
      <div className="guildLine">
        <h3>Daily quests</h3>
        <label>
          <select
            value={g.intensity}
            aria-label="Quest intensity"
            onChange={(e) =>
              patch({ growth: { ...g, intensity: +e.target.value } })
            }
          >
            {levels.map((v, i) => (
              <option key={v} value={i}>
                {v} · {minutes[i]} min
              </option>
            ))}
          </select>
        </label>
      </div>
      <small>
        {scheduled(g, today).includes(weekday(today))
          ? "Today is a rest day. Quests are optional."
          : "Resets at local midnight. Tap a quest to start."}
      </small>
      <Tasks items={p.tasks} act={act} focus={p.focus} />
      <div className="questBonus">
        <Sparkles />
        {p.bonus ? "Daily bonus earned" : "Complete all daily quests"}
        <b>+75 XP</b>
      </div>
      <small>
        Today’s suggested skill is {p.focus.toLowerCase()}, based on your least
        practised techniques. Changing intensity keeps claimed rewards. Your
        daily reading goal is separate.
      </small>
      <h3>This week</h3>
      <small>
        {datestr(monday(today), false)} – {datestr(shift(monday(today), 6))}
      </small>
      <Tasks items={p.weekly} act={act} focus={p.focus} />
      <h3>Book targets</h3>
      {["month", "year"].map((k, i) => {
        const goal = i ? year : month,
          count = done.filter(
            (d) => d && d.startsWith(today.slice(0, i ? 4 : 7)),
          ).length;
        return (
          <div key={k}>
            <div className="guildLine">
              <span>Books this {k}</span>
              <b>
                {count} / {goal}
              </b>
            </div>
            <progress max={goal} value={count} />
          </div>
        );
      })}
      <details className="guildDetails">
        <summary>Change book targets</summary>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const f = new FormData(e.target);
            if (patch({ month: +f.get("month"), year: +f.get("year") })) {
              toast("Targets saved");
              e.target.parentElement.open = false;
            }
          }}
        >
          <div className="pair">
            {["month", "year"].map((name, i) => (
              <label key={name}>
                Per {name}
                <input
                  type="number"
                  min="1"
                  max="999"
                  defaultValue={i ? year : month}
                  name={name}
                  required
                />
              </label>
            ))}
          </div>
          <button className="primary">Save targets</button>
        </form>
      </details>
    </>
  );
}
const groupIcons = {
  Reading: BookMarked,
  Study: Library,
  Writing: Feather,
  Skills: Gem,
  Habits: Flame,
};
function Gallery({ p }) {
  const [group, filter] = useState("All"),
    [search, query] = useState(""),
    [rarity, set] = useState("All"),
    [state, view] = useState("All");
  const unlocked = p.list.filter((a) => a.date);
  const items = p.list
    .filter(
      (a) =>
        (group === "All" || group === a.group) &&
        (rarity === "All" || a.rarity === rarity) &&
        (state === "All" || (state === "Unlocked") === !!a.date) &&
        (a.title + " " + a.desc)
          .toLowerCase()
          .includes(search.toLowerCase().trim()),
    )
    .sort(
      (a, b) =>
        Number(!!b.date) - Number(!!a.date) ||
        (b.date || "").localeCompare(a.date || "") ||
        b.amount / b.goal - a.amount / a.goal,
    );
  return (
    <>
      <div className="guildLine">
        <h3>Achievements</h3>
        <b>
          {unlocked.length} / {p.list.length}
        </b>
      </div>
      <progress value={unlocked.length} max={p.list.length} />
      <div className="guildFilters">
        <input
          aria-label="Search achievements"
          type="search"
          placeholder="Search badges"
          value={search}
          onChange={(e) => query(e.target.value)}
        />
        {[
          [group, filter, "Categories", Object.keys(groupIcons)],
          [rarity, set, "Rarity", rarities],
          [state, view, "Status", ["Unlocked", "Locked"]],
        ].map(([v, f, k, options]) => (
          <select
            key={k}
            aria-label={k}
            value={v}
            onChange={(e) => f(e.target.value)}
          >
            <option value="All">
              All{" "}
              {k === "Categories"
                ? "categories"
                : k === "Status"
                  ? "badges"
                  : "rarities"}
            </option>
            {options.map((t) => (
              <option key={t}>{t}</option>
            ))}
          </select>
        ))}
      </div>
      <div className="medals">
        {items.map((a) => {
          const Icon = groupIcons[a.group];
          return (
            <div
              key={a.id}
              data-rarity={a.rarity}
              className={"medal " + (a.date ? "unlocked" : "")}
            >
              <div className="guildLine">
                <span>{a.rarity}</span>
                {a.date ? <Check /> : <Lock />}
              </div>
              <div className="medallion">
                <Icon />
              </div>
              <strong>{a.title}</strong>
              <small>{a.desc}</small>
              <progress max={a.goal} value={a.date ? a.goal : a.amount} />
              <small>
                {a.date
                  ? "Earned " + datestr(a.date)
                  : fmt(a.amount) + " / " + fmt(a.goal)}
              </small>
            </div>
          );
        })}
      </div>
      {!items.length && <p>No matches. Try another filter.</p>}
    </>
  );
}
function Streaks({ p }) {
  const [mode, choose] = useState("reading"),
    [date, pick] = useState(p.today),
    [offset, move] = useState(0);
  const { growth: g, today } = p,
    read = mode === "reading",
    values = read ? p.read : g.written,
    stats = p[mode],
    rest = scheduled(g, today);
  const end = shift(monday(today), 6 - offset * 7),
    begin = shift(end, -104);
  function toggle(n) {
    const next = rest.includes(n) ? rest.filter((x) => x !== n) : [...rest, n];
    if (next.length > 6) return;
    patch({ growth: { ...g, schedules: { ...g.schedules, [today]: next } } });
  }
  function description(d) {
    const n = values[d] || 0;
    if (d > today) return "Upcoming";
    if (n) return n + (read ? " min" : n === 1 ? " word" : " words");
    if (stats.frozen.includes(d)) return "Freeze used";
    if (scheduled(g, d).includes(weekday(d))) return "Rest day";
    return d === today ? "Still time today" : "No activity";
  }
  return (
    <>
      <div className="dual">
        {["reading", "writing"].map((k) => (
          <button key={k} aria-pressed={mode === k} onClick={() => choose(k)}>
            {k === "reading" ? <BookOpen /> : <PenLine />}
            {k === "reading" ? "Reading" : "Writing"}
          </button>
        ))}
      </div>
      <div className="runStats">
        {[
          [stats.current, "Current"],
          [stats.longest, "Best"],
          [
            stats.consistency === null ? "–" : stats.consistency + "%",
            "This week",
          ],
        ].map(([n, label]) => (
          <div key={label}>
            <strong>{n}</strong>
            <small>{label}</small>
          </div>
        ))}
      </div>
      <p>
        {stats.hits} of {stats.planned} scheduled{" "}
        {stats.planned === 1 ? "day" : "days"} so far this week.{" "}
        {read
          ? "One minute of reading counts as an active day."
          : "Add new words to a saved exercise or notebook draft to count a writing day. Only words above the previous high count."}
      </p>
      <div className="guildLine">
        <button
          aria-label="Earlier weeks"
          onClick={() => {
            move(offset + 15);
            pick(shift(begin, -1));
          }}
        >
          <ChevronLeft />
        </button>
        <b>
          {datestr(begin, false)} – {datestr(end)}
        </b>
        <button
          aria-label="Later weeks"
          disabled={!offset}
          onClick={() => {
            move(offset - 15);
            pick(offset === 15 ? today : shift(end, 105));
          }}
        >
          <ChevronRight />
        </button>
      </div>
      <div className="heat">
        {weekdays.map((s, i) => (
          <span key={s} style={{ gridRow: i + 1, gridColumn: 1 }}>
            {s[0]}
          </span>
        ))}
        {Array.from({ length: 105 }, (_, i) => {
          const d = shift(begin, i),
            n = values[d] || 0;
          const strength =
            d > today
              ? "future"
              : n
                ? 1 +
                  [read ? 10 : 25, read ? 25 : 75, read ? 45 : 150].filter(
                    (v) => n >= v,
                  ).length
                : stats.frozen.includes(d)
                  ? "ice"
                  : scheduled(g, d).includes(weekday(d))
                    ? "rest"
                    : 0;
          return (
            <button
              key={d}
              aria-label={datestr(d) + " · " + description(d)}
              aria-pressed={date === d}
              data-tone={strength}
              onClick={() => pick(d)}
            >
              {strength === "ice" ? "❄" : strength === "rest" ? "·" : ""}
            </button>
          );
        })}
      </div>
      <div className="guildLine heatKey">
        <span>
          {datestr(date, false)} · {description(date)}
        </span>
        <span>
          Less{" "}
          {[0, 1, 2, 3, 4].map((v) => (
            <i data-tone={v} key={v} />
          ))}{" "}
          More
        </span>
      </div>
      <div className="iceBox">
        <Snowflake />
        <div>
          <b>
            {stats.freezes} / 2 {mode} freezes
          </b>
          <small>
            {stats.freezes === 2
              ? "Your reserve is full."
              : stats.until +
                " active " +
                (stats.until === 1 ? "day" : "days") +
                " to your next freeze."}{" "}
            A freeze automatically covers a missed day after midnight. Reading
            and writing earn separate freezes every seven active days.
          </small>
        </div>
      </div>
      <h3>Weekly rest days</h3>
      <div className="restDays">
        {weekdays.map((s, i) => (
          <button
            key={s}
            aria-label={s}
            disabled={rest.length >= 6 && !rest.includes(i)}
            aria-pressed={rest.includes(i)}
            onClick={() => toggle(i)}
          >
            {s.slice(0, 2)}
          </button>
        ))}
      </div>
      <small>
        From today, selected days protect both streaks without using a freeze.
        Rest days and freezes keep a streak alive without adding active days.
      </small>
      <h3>Monthly activity</h3>
      <Month values={values} today={today} describe={description} />
    </>
  );
}
function Month({ values, today, describe }) {
  const [step, set] = useState(0);
  const d = new Date(today + "T12:00:00");
  d.setDate(1);
  d.setMonth(d.getMonth() + step);
  const first = day(0, d),
    total = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
  return (
    <>
      <div className="guildLine">
        <button aria-label="Previous month" onClick={() => set(step - 1)}>
          <ChevronLeft />
        </button>
        <b>{d.toLocaleDateString("en", { month: "long", year: "numeric" })}</b>
        <button
          aria-label="Next month"
          disabled={!step}
          onClick={() => set(step + 1)}
        >
          <ChevronRight />
        </button>
      </div>
      <div className="calendar">
        {weekdays.map((t) => (
          <small key={t}>{t[0]}</small>
        ))}
        {Array.from({ length: total }, (_, i) => {
          const k = shift(first, i);
          return (
            <span
              key={i}
              style={{ gridColumn: i ? undefined : weekday(first) + 1 }}
              title={describe(k)}
              className={
                (values[k] > 0 ? "read " : "") + (today === k ? "today" : "")
              }
            >
              {i + 1}
            </span>
          );
        })}
      </div>
    </>
  );
}
const abbreviations = [
  "World",
  "Dialogue",
  "Character",
  "Action",
  "Clues",
  "Systems",
  "Pacing",
  "Detail",
  "Voice",
];
function RadarPlot({ skills, index, pick }) {
  const xy = (i, r) => [
    170 + Math.sin((i * 2 * Math.PI) / 9) * r,
    142 - Math.cos((i * 2 * Math.PI) / 9) * r,
  ];
  const points = (fn) => skills.map((s, i) => xy(i, fn(s)).join(",")).join(" ");
  return (
    <svg
      className="skillPlot"
      viewBox="0 0 340 275"
      aria-label="Skill practice radar"
      role="img"
    >
      {[100, 80, 60, 40, 20].map((r) => (
        <polygon
          key={r}
          points={points(() => r)}
          fill={r % 40 ? "#f4ede2" : "#fffaf2"}
          stroke="#d9cebd"
        />
      ))}
      {skills.map((s, i) => {
        const [x, y] = xy(i, 100);
        return (
          <line key={i} x1="170" y1="142" x2={x} y2={y} stroke="#d9cebd" />
        );
      })}
      <polygon
        points={points((s) => s.level * 10)}
        fill="#cd573a45"
        stroke="#a84123"
        strokeWidth="2"
      />
      {skills.map((s, i) => {
        const [x, y] = xy(i, s.level * 10),
          [a, b] = xy(i, 128);
        return (
          <g key={i} onClick={() => pick(i)} style={{ cursor: "pointer" }}>
            <circle
              cx={x}
              cy={y}
              r={i === index ? 5 : 3}
              fill={i === index ? "#28253e" : "#b64827"}
            />
            <text
              x={a}
              y={b + 4}
              textAnchor="middle"
              fontSize="12"
              fontWeight="600"
              fill={i === index ? "#a84123" : "#4f4651"}
            >
              {abbreviations[i]}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
const instructions = [
  "Identify this technique in a notebook note, saved study or technique card.",
  "Add a passage and explain why it works, or compare two authors.",
  "Write a scene in an exercise or a notebook draft.",
  "Log a chapter or scene as Applied in Manuscript.",
  "Set an application to Revised and add revision notes.",
];
function Skills({ p, act }) {
  const [index, pick] = useState(() =>
    p.skills.findIndex((s) => s.title === p.focus),
  );
  const s = p.skills[index] || p.skills[0];
  return (
    <>
      <div className="guildLine">
        <h3>Writing skills</h3>
        <b>{p.skills.filter((s) => s.next === -1).length} / 9 refined</b>
      </div>
      <small>
        Each distinct stage adds two levels. The chart reflects practice. Use
        revision notes to assess quality.
      </small>
      <RadarPlot skills={p.skills} index={index} pick={pick} />
      <label>
        Explore a skill
        <select
          aria-label="Explore a skill"
          value={index}
          onChange={(e) => pick(+e.target.value)}
        >
          {p.skills.map((v, i) => (
            <option value={i} key={i}>
              {v.title} · Level {v.level}/10
            </option>
          ))}
        </select>
      </label>
      <div className="skillList">
        {s.counts.map((count, i) => (
          <div key={i} className={count ? "met" : ""}>
            <span>{count ? <Check /> : i + 1}</span>
            <strong>{stages[i]}</strong>
            <small>
              {count ? count + " logged" : i === s.next ? "Next step" : "Open"}
            </small>
          </div>
        ))}
      </div>
      <div className="nextStep">
        <strong>
          {s.next === -1
            ? "All five stages complete"
            : stages[s.next] + " · " + s.title}
        </strong>
        <p>
          {instructions[s.next] ||
            "Try this technique again in a different scene."}
        </p>
        <button
          className="primary"
          onClick={() =>
            act(
              ["note", "analyse", "exercise", "apply", "revise"][s.next] ||
                "exercise",
              s.title,
            )
          }
        >
          {[
            "Add note",
            "Analyse a passage",
            "Write an exercise",
            "Log application",
            "Review application",
          ][s.next] || "Write another scene"}
          <ChevronRight />
        </button>
      </div>
      <h3>All skills</h3>
      {p.skills.map((v, i) => (
        <button
          className="skillRow"
          key={i}
          onClick={(e) => {
            pick(i);
            e.currentTarget
              .closest("dialog")
              .querySelector(".skillPlot")
              .scrollIntoView({ block: "start" });
          }}
        >
          <span>{v.title}</span>
          <span className="steps">
            {v.counts.map((n, k) => (
              <i key={k} className={n ? "filled" : ""} />
            ))}
          </span>
          <b>{v.level}/10</b>
        </button>
      ))}
    </>
  );
}
export function Journey({ p, open, act }) {
  const [tab, set] = useState(0);
  if (open)
    return (
      <button
        className="guildPreview"
        onClick={open}
        aria-label="Reading journey"
      >
        <Rank p={p} compact />
        <em>
          {quotes[Math.floor(Date.parse(p.today) / 86400000) % quotes.length]}
        </em>
      </button>
    );
  return (
    <div className="progression guild">
      <Rank p={p} />
      <div className="guildNav">
        {[
          ["Quests", Target],
          ["Badges", Trophy],
          ["Streaks", Flame],
          ["Skills", Radar],
        ].map(([name, Icon], i) => (
          <button
            key={i}
            aria-pressed={tab === i}
            onClick={(e) => {
              set(i);
              e.currentTarget.closest("dialog").scrollTop = 0;
            }}
          >
            <Icon />
            {name}
          </button>
        ))}
      </div>
      {tab === 0 ? (
        <Quests p={p} act={act} />
      ) : tab === 1 ? (
        <Gallery p={p} />
      ) : tab === 2 ? (
        <Streaks p={p} />
      ) : (
        <Skills p={p} act={act} />
      )}
    </div>
  );
}
