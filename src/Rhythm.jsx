import React, {
  useState,
  useEffect,
  useLayoutEffect,
  useRef,
  useSyncExternalStore,
} from "react";
import { createPortal } from "react-dom";
import { gsap } from "gsap";
import {
  Flame,
  Check,
  ChevronRight,
  Clock3,
  Sparkles,
  Target,
  BookOpen,
  X,
} from "lucide-react";
import "./rhythm.css";

const key = "folio-rhythm:" + new URL(".", location.href).pathname;
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
export function enter(node, from = {}) {
  if (
    !node ||
    reduced.matches ||
    document.documentElement.classList.contains("quiet")
  )
    return;
  const animation = gsap.fromTo(
    node,
    { opacity: 0, y: 8, ...from },
    {
      opacity: 1,
      x: 0,
      y: 0,
      scale: 1,
      rotationY: 0,
      duration: 0.24,
      overwrite: true,
      ease: "power2.out",
      clearProps: "transform,opacity",
    },
  );
  return () => {
    animation.progress(1).kill();
  };
}
export function useEntrance(ref, deps) {
  useLayoutEffect(() => enter(ref.current), deps);
}
let sequence = 0;
export function toast(text, kind = "ok") {
  window.dispatchEvent(
    new CustomEvent("folio-message", {
      detail: { text, kind, id: ++sequence },
    }),
  );
}
export function Toasts({ target }) {
  const [msg, set] = useState(null);
  const ref = useRef(null);
  useEffect(() => {
    const show = (e) => set(e.detail);
    window.addEventListener("folio-message", show);
    return () => window.removeEventListener("folio-message", show);
  }, []);
  useLayoutEffect(() => {
    if (target) set(null);
  }, [target]);
  useEntrance(ref, [msg?.id, target]);
  useEffect(() => {
    if (!msg) return;
    const end = setTimeout(() => set(null), msg.kind === "error" ? 5200 : 3000);
    return () => clearTimeout(end);
  }, [msg]);
  const Icon =
    msg?.kind === "error" ? X : msg?.kind === "win" ? Sparkles : Check;
  const node = (
    <div className="toaster" aria-live="polite" aria-atomic="true">
      {msg && (
        <div key={msg.id} ref={ref} className={"notice " + msg.kind}>
          <Icon />
          {msg.text}
        </div>
      )}
    </div>
  );
  return target ? createPortal(node, target) : node;
}

const defaults = { goal: 15, days: {} };
export function validRhythm(r) {
  return (
    r &&
    Number.isInteger(r.goal) &&
    r.goal >= 0 &&
    r.goal <= 240 &&
    r.days &&
    typeof r.days === "object" &&
    !Array.isArray(r.days) &&
    Object.entries(r.days).every(
      ([k, v]) =>
        /^\d{4}-\d\d-\d\d$/.test(k) &&
        Number.isFinite(v) &&
        v >= 0 &&
        v <= 86400,
    )
  );
}
function read() {
  try {
    let r = JSON.parse(localStorage.getItem(key));
    if (validRhythm(r)) return r;
  } catch {}
  return defaults;
}
let state = read();
const listeners = new Set();
function subscribe(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}
function refresh(r) {
  state = r;
  listeners.forEach((fn) => fn());
}
window.addEventListener("storage", (e) => {
  if (e.key === key) refresh(read());
});
export const getRhythm = () => state;
export function useRhythm() {
  return useSyncExternalStore(subscribe, getRhythm);
}
export function storeRhythm(r) {
  try {
    localStorage.setItem(key, JSON.stringify(r));
    refresh(r);
    return true;
  } catch {
    toast("Unable to save reading time. Check available storage.", "error");
    return false;
  }
}
export function day(offset = 0, now = new Date()) {
  const d = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate() + offset,
    12,
  );
  return [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, "0"),
    String(d.getDate()).padStart(2, "0"),
  ].join("-");
}
function record(seconds, date = day()) {
  const { days, goal } = read();
  const prev = days[date] || 0;
  const next = Math.min(86400, prev + seconds);
  if (!storeRhythm({ goal, days: { ...days, [date]: next } })) return false;
  if (goal && prev < goal * 60 && next >= goal * 60)
    window.dispatchEvent(
      new CustomEvent("folio-win", {
        detail: { goal: "Daily goal reached · " + goal + " min" },
      }),
    );
  else if (seconds >= 60) toast("Reading time logged");
  return true;
}
export function useReadingClock(enabled) {
  useEffect(() => {
    if (!enabled) return;
    let start = document.hidden ? null : Date.now();
    function tick() {
      const now = Date.now();
      if (start !== null) {
        const seconds = Math.round((now - start) / 1000);
        if (seconds > 0 && seconds <= 15) {
          const d = new Date(now),
            midnight = new Date(
              d.getFullYear(),
              d.getMonth(),
              d.getDate(),
            ).getTime();
          const today = Math.min(seconds, Math.floor((now - midnight) / 1000));
          if (today < seconds) record(seconds - today, day(-1, d));
          if (today) record(today, day(0, d));
        }
      }
      start = document.hidden ? null : now;
    }
    const timer = setInterval(tick, 5000);
    document.addEventListener("visibilitychange", tick);
    window.addEventListener("pagehide", tick);
    return () => {
      clearInterval(timer);
      tick();
      document.removeEventListener("visibilitychange", tick);
      window.removeEventListener("pagehide", tick);
    };
  }, [enabled]);
}
function summary({ days, goal }) {
  let streak = 0,
    offset = days[day()] >= 60 ? 0 : -1;
  while (days[day(offset--)] >= 60) streak++;
  const today = days[day()] || 0;
  const done = goal > 0 && today >= goal * 60;
  const minutes = Math.floor(today / 60);
  return {
    streak,
    minutes,
    done,
    today,
    ratio: goal ? Math.min(1, today / (goal * 60)) : 0,
  };
}
function Week({ days }) {
  return (
    <div className="week">
      {Array.from({ length: 7 }, (_, i) => {
        const date = day(i - 6);
        const seconds = days[date] || 0;
        const label = new Date(date + "T12:00:00").toLocaleDateString("en", {
          weekday: "short",
        });
        return (
          <span
            key={date}
            aria-label={label + " " + Math.floor(seconds / 60) + " minutes"}
            className={i === 6 ? "today" : ""}
          >
            {label[0]}
            <i className={seconds >= 60 ? "met" : ""}>
              {seconds >= 60 && <Check />}
            </i>
          </span>
        );
      })}
    </div>
  );
}
export function Rhythm({ open, run }) {
  const r = useRhythm(),
    { streak, minutes, done, ratio } = summary(r);
  const [, setDate] = useState(day());
  useEffect(() => {
    const id = setInterval(() => setDate(day()), 30000);
    return () => clearInterval(id);
  }, []);
  return (
    <button
      className="rhythm"
      onClick={open}
      aria-label="Reading goals and activity"
    >
      <span className="ring" style={{ "--turn": ratio * 360 + "deg" }}>
        {done ? <Check /> : <BookOpen />}
      </span>
      <span className="goaltext">
        <b>{done ? "Goal reached" : "Today’s reading"}</b>
        <small>
          {minutes}
          {r.goal ? " / " + r.goal : ""} min
        </small>
      </span>
      <Week days={r.days} />
      <span className="streak">
        <Flame />
        <b>{run ?? streak}</b>
        <small>day{(run ?? streak) === 1 ? "" : "s"}</small>
      </span>
      <ChevronRight />
    </button>
  );
}
export function Goals({ close, run }) {
  const r = useRhythm(),
    { streak, minutes, done, today } = summary(r);
  const [goal, set] = useState(r.goal),
    [amount, log] = useState("");
  const week = Array.from({ length: 7 }, (_, i) => r.days[day(-i)] || 0).reduce(
    (a, b) => a + b,
    0,
  );
  return (
    <div className="goalpanel">
      <div className="highlight">
        <div className="row">
          <b>
            <Flame /> {run ?? streak} day streak
          </b>
          <span>{Math.floor(week / 60)} min in 7 days</span>
        </div>
        <Week days={r.days} />
        <p>
          {done
            ? "You reached your goal. What detail from today’s reading stayed with you?"
            : r.goal
              ? minutes +
                " min today. " +
                Math.ceil((r.goal * 60 - today) / 60) +
                " more to reach your goal."
              : minutes + " minutes today. Read at your own pace."}
        </p>
      </div>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (storeRhythm({ ...r, goal: +goal })) {
            close();
            toast(
              +goal
                ? "Daily goal set to " + goal + " min"
                : "Daily goal turned off",
            );
          }
        }}
      >
        <label>
          <Target /> Daily goal in minutes
          <input
            required
            type="number"
            inputMode="numeric"
            min="0"
            max="240"
            value={goal}
            onChange={(e) => set(e.target.value)}
          />
        </label>
        <small>
          Set 0 to turn off the goal. Reading for at least one minute counts
          toward your streak.
        </small>
        <button className="primary">Save goal</button>
      </form>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (record(+amount * 60)) {
            log("");
            close();
          }
        }}
      >
        <label>
          <Clock3 /> Reading outside Folio
          <input
            required
            min="1"
            max="720"
            inputMode="numeric"
            type="number"
            placeholder="Minutes read today"
            value={amount}
            onChange={(e) => log(e.target.value)}
          />
        </label>
        <small>
          Folio counts time automatically while a book is open and visible. Only
          add time you read elsewhere.
        </small>
        <button className="manual">Log minutes</button>
      </form>
    </div>
  );
}
