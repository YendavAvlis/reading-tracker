import { Landscape } from "./Scenery";
import React, { useId, useState } from "react";
import {
  Award,
  Check,
  ChevronLeft,
  ChevronRight,
  Compass,
  Feather,
  Lock,
  Moon,
  Orbit,
  Star,
  Waves,
  Wind,
  PenLine,
  ArrowRight,
} from "lucide-react";
import { useJournal } from "./journal";
import { useRhythm } from "./Rhythm";
import { collection, preferences, recap } from "./journeyPlus.mjs";
import { FeedbackSettings, Count, updateLook } from "./Celebrate";
import { MusicButton } from "./Music";
export const emblems = { Moon, Feather, Planet: Orbit, Compass };
export function Profile({ look }) {
  const title = collection.find(
    (r) => r.kind === "title" && r.id === look.title,
  )?.name;
  return look.name || title ? (
    <span className="honor">
      {[look.name, title].filter(Boolean).join(" · ")}
    </span>
  ) : null;
}
const palettes = [
  ["#21264b", "#da875b", "#fad99c"],
  ["#21353b", "#43917e", "#ffdc93"],
  ["#321f51", "#9c5184", "#ffd9ad"],
  ["#194662", "#79a5a9", "#fff1b6"],
  ["#562637", "#cb684a", "#ffe0ad"],
  ["#202e55", "#616fc4", "#d6e4ff"],
  ["#293045", "#ad915c", "#fff1ad"],
  ["#221c30", "#774f6c", "#ffb970"],
];
function Illustration({ id }) {
  const uid = useId().replace(/:/g, ""),
    index = collection
      .filter((r) => r.kind === "card")
      .findIndex((r) => r.id === id);
  const [ink, sky, light] = palettes[index];
  return (
    <svg className="folioArt" viewBox="0 0 200 142" aria-hidden="true">
      <defs>
        <linearGradient id={uid} x2="0" y2="1">
          <stop stopColor={ink} />
          <stop offset="1" stopColor={sky} />
        </linearGradient>
      </defs>
      <path fill={"url(#" + uid + ")"} d="M0 0H200V142H0z" />
      {Array.from({ length: 24 }, (_, i) => (
        <circle
          key={i}
          cx={5 + ((37 * i + index * 11) % 190)}
          cy={6 + ((i * 47) % 76)}
          r={i % 5 === 0 ? 1.1 : 0.55}
          fill={light}
        />
      ))}
      <circle
        cx={id === "Quay" ? 60 : 100}
        cy="58"
        r="32"
        fill={light}
        opacity=".16"
      />
      <circle cx={id === "Quay" ? 60 : 100} cy="58" r="26" fill={light} />
      <path
        d="M0 77L23 61L48 86L72 75L103 101L147 74L164 80L200 52V142H0Z"
        fill={ink}
        opacity=".6"
      />
      <path d="M0 92Q45 78 110 103L200 80V142H0Z" fill={ink} />
      {id === "Quay" && (
        <g>
          <path d="M0 106H200V142H0Z" fill={sky} />
          <path d="M25 119h74m-48 6h29m-43 6h44" stroke={light} />
          <path
            d="M90 112h64l-11 9h-43zm31-2V48l-26 60zm5-46v43h24z"
            fill={ink}
          />
        </g>
      )}
      {id === "Palace" && (
        <g fill={ink}>
          {[0, 1, 2, 3, 4].map((i) => (
            <g
              key={i}
              transform={
                "translate(" +
                (51 + i * 20) +
                "," +
                (Math.abs(i - 2) * 11 + 14) +
                ")"
              }
            >
              <path d="M0 90V34L9 10L18 34V90Z" />
              <path d="M7 42h4v9H7z" fill={light} />
            </g>
          ))}
        </g>
      )}
      {id === "Signal" && (
        <g>
          <ellipse
            cx="100"
            cy="58"
            rx="53"
            ry="10"
            fill="none"
            stroke={light}
            transform="rotate(-21 100 58)"
          />
          <path d="M45 62l32 20q-28 9-32-20M57 77l-5 20h14z" fill={ink} />
        </g>
      )}
      {id === "Archive" && (
        <g fill={ink}>
          {[38, 59, 80, 101, 122, 143].map((x) => (
            <path
              key={x}
              d={"M" + x + " 110v-45q10-24 20 0v45h-6V68q-5-13-9 0v42z"}
            />
          ))}
        </g>
      )}
      {id === "Tower" && (
        <g fill={ink}>
          <path d="M82 110V46H78L100 6L122 46H118V110Z" />
          <circle cx="100" cy="59" r="12" fill={light} />
          <path d="M100 49v10l7 4" stroke={ink} strokeWidth="2" fill="none" />
        </g>
      )}
      {id === "Gate" && (
        <g>
          <path d="M70 100V56Q100 3 130 56V100Z" fill={ink} />
          <path d="M79 100V58Q100 23 121 58V100L145 140H55Z" fill={light} />
          <path d="M86 99L112 52M103 97l14-25" stroke={sky} />
        </g>
      )}
      {id === "Vale" && (
        <g fill={ink}>
          {[10, 18, 32, 151, 166, 179, 190].map((x) => (
            <path key={x} d={"M" + x + " " + ((x % 17) + 37) + "l-15 50h30Z"} />
          ))}
        </g>
      )}
      {id === "Eclipse" && (
        <g>
          <circle cx="103" cy="55" r="25" fill={ink} />
          <circle cx="144" cy="38" r="8" fill={light} />
          <path d="M36 104L73 55l39 55" fill={ink} />
        </g>
      )}
      <path fill="none" stroke={light} opacity=".65" d="M8 8h184v126H8z" />
    </svg>
  );
}
const labels = {
  theme: "Reader themes",
  motion: "Backgrounds",
  shelf: "Bookshelves",
  sound: "Soundscapes",
  title: "Profile titles",
  emblem: "Emblems",
  card: "Literary cards",
};
function Item({ item: r, p, act }) {
  const look = preferences(useJournal()),
    [flipped, flip] = useState(false);
  const earned = p.growth.unlocked[r.badge],
    badge = p.list.find((a) => a.id === r.badge),
    equipped = look[r.kind] === r.id;
  const Icon =
    emblems[r.id] ||
    (r.id === "Waves" ? Waves : r.id === "Wind" ? Wind : Award);
  return (
    <div
      className={
        "collectible " + (earned ? "owned " : "") + (equipped ? "applied" : "")
      }
    >
      {r.kind === "card" ? (
        <Illustration id={r.id} />
      ) : (
        <div className={"rewardSample sample" + r.id}>
          {r.kind === "theme" ? (
            "Aa"
          ) : r.kind === "shelf" ? (
            <>
              {[1, 2, 3, 4].map((i) => (
                <i key={i} />
              ))}
            </>
          ) : (
            <Icon />
          )}
        </div>
      )}
      <div className="rewardBody">
        <small>{labels[r.kind]}</small>
        <strong>{r.name}</strong>
        {!earned ? (
          <>
            <span className="lockText">
              <Lock />
              {badge.desc}
            </span>
            <progress value={badge.amount} max={badge.goal} />
          </>
        ) : r.kind === "card" ? (
          <>
            <button aria-expanded={flipped} onClick={() => flip(!flipped)}>
              {flipped ? "Close card" : "Reveal prompt"}
            </button>
            {flipped && (
              <div className="cardPrompt">
                {r.prompt}
                <button onClick={() => act("card", r)}>
                  <PenLine />
                  Write a scene
                </button>
              </div>
            )}
          </>
        ) : r.kind === "sound" ? (
          <div className="soundReward">
            <MusicButton />
            <span>Play in Music</span>
          </div>
        ) : (
          <button
            aria-pressed={equipped}
            onClick={() => updateLook({ [r.kind]: equipped ? "" : r.id })}
          >
            {equipped ? (
              <>
                <Check />
                Remove
              </>
            ) : (
              "Use " +
              {
                theme: "theme",
                title: "title",
                shelf: "shelf",
                motion: "background",
                emblem: "emblem",
              }[r.kind]
            )}
          </button>
        )}
      </div>
    </div>
  );
}
export function Rewards({ p, act }) {
  const [kind, select] = useState("all"),
    [owned, filter] = useState(false);
  const has = (r) => !!p.growth.unlocked[r.badge];
  const visible = collection
    .filter((r) => (kind === "all" || kind === r.kind) && (!owned || has(r)))
    .sort((a, b) => Number(has(b)) - Number(has(a)));
  return (
    <div className="rewardPage">
      <div className="guildLine">
        <h3>Rewards</h3>
        <b>
          {collection.filter(has).length} / {collection.length} unlocked
        </b>
      </div>
      <small>
        Achievements unlock these automatically. Try a new look, sound or
        writing prompt. Your XP stays yours.
      </small>
      <details className="worldPrizes">
        <summary>
          Reward environments · {p.worlds.filter((r) => r.date).length} / 6
        </summary>
        {p.worlds.map((r) => (
          <button key={r.id} onClick={() => act("world", r.id)}>
            <Landscape room={r} />
            <span>
              <b>{r.name}</b>
              <small>
                {r.date
                  ? "Unlocked · " + short(r.date)
                  : r.task + " · " + r.amount + " / " + r.goal}
              </small>
            </span>
            {r.date ? <Check /> : <Lock />}
          </button>
        ))}
      </details>
      <div className="pickRewards">
        <select
          aria-label="Reward type"
          value={kind}
          onChange={(e) => select(e.target.value)}
        >
          <option value="all">All rewards</option>
          {Object.keys(labels).map((k) => (
            <option value={k} key={k}>
              {labels[k]}
            </option>
          ))}
        </select>
        <button aria-pressed={owned} onClick={() => filter(!owned)}>
          {owned && <Check />}Unlocked
        </button>
      </div>
      <div className="rewardGrid">
        {visible.map((r) => (
          <Item key={r.id} item={r} p={p} act={act} />
        ))}
      </div>
      {!visible.length && (
        <p>
          No rewards unlocked here yet. Tap Unlocked to see how to earn them.
        </p>
      )}
    </div>
  );
}
const short = (d) =>
  new Date(d + "T12:00:00").toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
  });
export function Dashboard({ p, tip, act }) {
  const { days } = useRhythm();
  const [unit, choose] = useState("Week"),
    [offset, move] = useState(0),
    [selected, inspect] = useState(null);
  const data = recap(p, days, unit, offset),
    month = unit === "Month";
  const title = month
    ? new Date(data.start + "T12:00:00").toLocaleDateString("en-GB", {
        month: "long",
        year: "numeric",
      })
    : short(data.start) +
      (data.start.slice(0, 4) !== data.last.slice(0, 4)
        ? " " + data.start.slice(0, 4)
        : "") +
      " – " +
      short(data.last) +
      " " +
      data.last.slice(0, 4);
  const max = Math.max(...data.activity.map((a) => a.seconds), 60);
  const chosen = data.activity.find((d) => d.date === selected);
  const elapsed = data.activity.filter((d) => d.date <= data.end).length;
  const stats = [
    [data.quests, "Quests"],
    [data.book, "Books finished"],
    [data.exercise, "Exercises"],
    [data.badges.length, "Badges"],
    [data.analyse, "Analyses"],
    [data.apply, "Applications"],
  ];
  return (
    <div className="dashboard">
      {tip && (
        <div className="readingTip">
          <span>
            <Star />
            For you
          </span>
          <p>{tip.text}</p>
          <button onClick={() => act(tip.action, tip.skill)}>
            {
              {
                read: "Keep reading",
                note: "Capture a note",
                exercise: "Write a scene",
                review: "Revisit early work",
              }[tip.action]
            }
            <ArrowRight />
          </button>
        </div>
      )}
      <div className="dual">
        {["Week", "Month"].map((t) => (
          <button
            key={t}
            aria-pressed={t === unit}
            onClick={() => {
              choose(t);
              move(0);
              inspect(null);
            }}
          >
            {t === "Week" ? "Weekly recap" : "Monthly recap"}
          </button>
        ))}
      </div>
      <div className="guildLine">
        <button
          aria-label="Earlier period"
          disabled={data.start < "1901-01-01"}
          onClick={() => {
            move(offset - 1);
            inspect(null);
          }}
        >
          <ChevronLeft />
        </button>
        <b>{title}</b>
        <button
          aria-label="Later period"
          disabled={!offset}
          onClick={() => {
            move(offset + 1);
            inspect(null);
          }}
        >
          <ChevronRight />
        </button>
      </div>
      <div className="recapArt" key={unit + offset}>
        <div className="recapNumbers">
          {[
            [data.minutes, "Minutes"],
            [data.words, "Words written"],
            [data.xp, "XP earned"],
          ].map(([n, t]) => (
            <div key={t}>
              <strong>
                <Count n={n} from={0} />
              </strong>
              <small>{t}</small>
            </div>
          ))}
        </div>
        <div className={"readingBars " + (month ? "monthly" : "")}>
          {data.activity.map((d, i) => {
            const label =
              short(d.date) +
              " · " +
              Math.floor(d.seconds / 60) +
              " min · " +
              d.words +
              " words";
            return (
              <button
                key={d.date}
                aria-label={label}
                aria-pressed={selected === d.date}
                disabled={d.date > data.end}
                onClick={() => inspect(d.date)}
              >
                <i
                  style={{
                    height: Math.max(
                      d.seconds ? 6 : 2,
                      Math.round((64 * d.seconds) / max),
                    ),
                  }}
                />
                {!month && (
                  <span>{["M", "T", "W", "T", "F", "S", "S"][i]}</span>
                )}
              </button>
            );
          })}
        </div>
        {month ? (
          <select
            className="pickDay"
            aria-label="Reading time by day"
            value={selected || ""}
            onChange={(e) => inspect(e.target.value)}
          >
            <option value="">Reading time · Choose a day</option>
            {data.activity
              .filter((d) => d.date <= data.end)
              .map((d) => (
                <option key={d.date} value={d.date}>
                  {short(d.date)} · {Math.floor(d.seconds / 60)} min · {d.words}{" "}
                  words
                </option>
              ))}
          </select>
        ) : (
          <small>
            {chosen
              ? short(selected) +
                " · " +
                Math.floor(chosen.seconds / 60) +
                " min · " +
                chosen.words +
                " words"
              : "Reading time · Tap a day for details"}
          </small>
        )}
      </div>
      <div className="recapRings" key={"rings" + unit + offset}>
        {[
          [data.days, "Reading days"],
          [data.writingDays, "Writing days"],
        ].map(([v, t]) => (
          <div key={t}>
            <span
              className="ring"
              aria-hidden="true"
              style={{ "--turn": (360 * v) / elapsed + "deg" }}
            >
              <b>{v}</b>
            </span>
            <div>
              <b>{t}</b>
              <small>
                {v} of {elapsed} {elapsed === 1 ? "day" : "days"}
              </small>
            </div>
          </div>
        ))}
      </div>
      <div className="summaryTiles">
        {stats.map(([v, t]) => (
          <div key={t}>
            <b>{v}</b>
            <small>{t}</small>
          </div>
        ))}
      </div>
      {data.lead && (
        <p>
          Most practised technique · <b>{data.lead}</b>
        </p>
      )}
      <details className="guildDetails">
        <summary>
          {data.badges.length} {data.badges.length === 1 ? "badge" : "badges"}{" "}
          earned
        </summary>
        {data.badges.map((b) => (
          <div className="tier" key={b.id}>
            <Award />
            {b.title}
            <small>{short(b.date)}</small>
          </div>
        ))}
        {!data.badges.length && <p>No badges in this period yet.</p>}
      </details>
      <details className="guildDetails">
        <summary>Tips and celebration settings</summary>
        <FeedbackSettings />
      </details>
    </div>
  );
}
