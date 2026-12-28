import React, { useState, useRef, useEffect } from "react";
import { Award, ChevronRight, ChevronLeft, Lock, Sparkles } from "lucide-react";
import { day, useRhythm, toast } from "./Rhythm";
import { useJournal, patch } from "./journal";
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
export function Journey({ books, notes, open, close }) {
  const { days } = useRhythm(),
    { marks, month, year } = useJournal();
  const [today, date] = useState(day()),
    [shift, move] = useState(0);
  useEffect(() => {
    const id = setInterval(() => date(day()), 30000);
    return () => clearInterval(id);
  }, []);
  const now = new Date(today + "T12:00:00"),
    start = (now.getDay() + 6) % 7;
  const week = Array.from(
    { length: 7 },
    (_, i) => days[day(i - start, now)] || 0,
  );
  const minutes = Math.floor(
    Object.values(days).reduce((a, b) => a + b, 0) / 60,
  );
  const finished = books.filter((b) => b.status === 3 && !b.sample);
  const studies = marks.filter((m) => m.kind === "Study"),
    words = marks.filter((m) => m.kind === "Word");
  const xp =
    minutes +
    finished.length * 100 +
    notes.length * 10 +
    studies.length * 10 +
    words.length * 5;
  const level = 1 + Math.floor(xp / 150);
  const badges = [
    ["First light", "Read 10 minutes", minutes >= 10],
    ["Word collector", "Save 5 words", words.length >= 5],
    ["Close reader", "Write 3 notes", notes.length + studies.length >= 3],
    ["Story seeker", "Finish a book", finished.length > 0],
    [
      "Polymath",
      "Study all 6 techniques",
      new Set(studies.map((m) => m.color)).size === 6,
    ],
    [
      "Regular",
      "Read on 14 days",
      Object.values(days).filter((v) => v >= 60).length >= 14,
    ],
  ];
  const totals = [
    week.filter((n) => n >= 60).length,
    Math.floor(week.reduce((a, b) => a + b, 0) / 60),
    ...[7, 4].map(
      (n) =>
        finished.filter((b) => b.finished?.startsWith(today.slice(0, n)))
          .length,
    ),
  ];
  const goals = [4, 90, month, year];
  const wins = [
    ...badges.filter((x) => x[2]).map((x) => x[0]),
    ...[
      "Four reading days",
      "90 minutes",
      "Monthly goal",
      "Annual goal",
    ].filter((_, i) => totals[i] >= goals[i]),
    "Level " + level,
  ];
  const previous = useRef({ wins, level });
  useEffect(() => {
    const earned = wins.find((x) => !previous.current.wins.includes(x));
    if (open && earned && level >= previous.current.level) {
      setTimeout(() => toast("Unlocked · " + earned, "win"), 300);
    }
    previous.current = { wins, level };
  }, [xp, month, year, today, totals.join()]);
  if (open)
    return (
      <button className="journey" onClick={open}>
        <Award />
        <span>
          <b>
            Level {level} · {xp} XP
          </b>
          <em>
            {quotes[Math.floor(Date.parse(today) / 86400000) % quotes.length]}
          </em>
        </span>
        <ChevronRight />
      </button>
    );
  const d = new Date(now.getFullYear(), now.getMonth() + shift, 1),
    count = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
  return (
    <div className="progression">
      <div className="rank">
        <Sparkles />
        <h2>
          Level {level} · {xp} XP
        </h2>
        <progress max={150} value={xp % 150} />
        <span>{150 - (xp % 150)} XP to the next level</span>
      </div>
      <small>
        Earn 1 XP per minute, 5 per saved word, 10 per note or study and 100 per
        finished book. XP reflects your current library.
      </small>
      <h3>Challenges · Monday to Sunday</h3>
      {["Days read", "Minutes read", "Books this month", "Books this year"].map(
        (t, i) => (
          <div key={i}>
            {i === 2 && <h3>Book targets</h3>}
            <div className="row">
              {t}
              <b>
                {totals[i]} / {goals[i]}
              </b>
            </div>
            <progress value={totals[i]} max={goals[i]} />
          </div>
        ),
      )}
      <details>
        <summary>Change book targets</summary>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const f = new FormData(e.target);
            if (patch({ month: +f.get("month"), year: +f.get("year") })) {
              close();
              toast("Targets saved");
            }
          }}
        >
          <div className="pair">
            {["month", "year"].map((name, i) => (
              <label key={name}>
                Per {name}
                <input
                  name={name}
                  type="number"
                  defaultValue={i ? year : month}
                  min={1}
                  max={999}
                  required
                />
              </label>
            ))}
          </div>
          <button className="primary">Save targets</button>
        </form>
      </details>
      <h3>Badges</h3>
      <div className="pair">
        {badges.map(([title, desc, earned]) => (
          <div className={"badge " + (earned ? "earned" : "")} key={title}>
            {earned ? <Award /> : <Lock />}
            <b>{title}</b>
            <small>{desc}</small>
          </div>
        ))}
      </div>
      <div className="row">
        <button aria-label="Previous month" onClick={() => move(shift - 1)}>
          <ChevronLeft />
        </button>
        <h3>
          {d.toLocaleDateString("en", { month: "long", year: "numeric" })}
        </h3>
        <button
          aria-label="Next month"
          disabled={!shift}
          onClick={() => move(shift + 1)}
        >
          <ChevronRight />
        </button>
      </div>
      <div className="calendar">
        {[..."MTWTFSS"].map((c, i) => (
          <small key={i}>{c}</small>
        ))}
        {Array.from({ length: count }, (_, i) => {
          const key = day(i, d),
            m = Math.floor((days[key] || 0) / 60);
          return (
            <span
              key={i}
              style={{ gridColumn: i ? undefined : 1 + ((d.getDay() + 6) % 7) }}
              title={m + " minutes"}
              className={(m ? "read " : "") + (today === key ? "today" : "")}
            >
              {i + 1}
            </span>
          );
        })}
      </div>
      <small>Coloured days mark at least one minute of reading.</small>
    </div>
  );
}
