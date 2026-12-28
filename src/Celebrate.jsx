import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import { gsap } from "gsap";
import { Award, Gem, Gift, Star, X } from "lucide-react";
import { journal, useJournal, patch } from "./journal";
import { preferences } from "./journeyPlus.mjs";

const reduced = () =>
  matchMedia("(prefers-reduced-motion: reduce)").matches ||
  !!journal().look?.reduced;
let audio;
// Short, non-musical feedback pop. Optional and independent of the audio player.
export function cue(look) {
  if (look.haptic && navigator.vibrate)
    try {
      navigator.vibrate(35);
    } catch {}
  if (!look.sound) return;
  try {
    audio ??= new AudioContext();
    audio.resume().catch(() => {});
    const t = audio.currentTime,
      osc = audio.createOscillator(),
      vol = audio.createGain();
    osc.frequency.setValueAtTime(480, t);
    osc.frequency.exponentialRampToValueAtTime(1030, t + 0.085);
    vol.gain.setValueAtTime(0.0001, t);
    vol.gain.exponentialRampToValueAtTime(0.065, t + 0.012);
    vol.gain.exponentialRampToValueAtTime(0.0001, t + 0.18);
    osc.connect(vol).connect(audio.destination);
    osc.start();
    osc.stop(t + 0.2);
  } catch {}
}
export const updateLook = (values) =>
  patch({ look: { ...journal().look, ...values } });
export function Count({ n, from = n }) {
  const ref = useRef(),
    last = useRef(from);
  const { look } = useJournal();
  useLayoutEffect(() => {
    const node = ref.current;
    const display = (x) => {
      node.textContent = Math.round(x).toLocaleString("en");
    };
    const start = last.current;
    last.current = n;
    if (start === n || reduced() || n < start) {
      display(n);
      return;
    }
    const temp = { v: start };
    display(start);
    const anim = gsap.to(temp, {
      v: n,
      duration: 0.72,
      ease: "power2.out",
      onUpdate: () => display(temp.v),
      onComplete: () => display(n),
    });
    return () => anim.kill();
  }, [n, look?.reduced]);
  return <span ref={ref}>{n.toLocaleString("en")}</span>;
}
export function FeedbackSettings() {
  const look = preferences(useJournal());
  const [name, setName] = useState(look.name);
  return (
    <div className="feedbackPrefs">
      <label>
        Display name (optional)
        <input
          value={name}
          placeholder="Your name"
          maxLength={40}
          onChange={(e) => setName(e.target.value)}
          onBlur={() => updateLook({ name: name.trim() })}
        />
      </label>
      {name !== look.name && (
        <button
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => {
            if (updateLook({ name: name.trim() })) setName(name.trim());
          }}
        >
          Save name
        </button>
      )}
      {[
        ["personal", "Personal tips"],
        ["celebrations", "Milestone celebrations"],
        ["sound", "Sound effects"],
        ["haptic", "Vibration"],
        ["reduced", "Reduce motion"],
      ].map(([k, title]) => (
        <label key={k} className="fxCheck">
          <span>{title}</span>
          <input
            type="checkbox"
            checked={look[k]}
            disabled={
              (["sound", "haptic"].includes(k) && !look.celebrations) ||
              (k === "haptic" && !navigator.vibrate)
            }
            onChange={(e) => {
              const on = e.target.checked;
              if (
                updateLook({ [k]: on }) &&
                on &&
                ["sound", "haptic"].includes(k)
              )
                cue({ [k]: true });
            }}
          />
        </label>
      ))}
      <small>
        Tips use this browser’s reading and writing history. Celebrations wait
        until you leave the reader. Device motion preferences take priority.
        {!navigator.vibrate && " This browser does not support vibration."}
      </small>
    </div>
  );
}
export function Celebrations() {
  const extra = useJournal(),
    look = preferences(extra);
  const [event, show] = useState(null),
    ref = useRef();
  useLayoutEffect(() => {
    document.documentElement.classList.toggle("quiet", look.reduced);
  }, [look.reduced]);
  useEffect(() => {
    if (!look.celebrations) {
      show(null);
      return;
    }
    let queue = null,
      timer,
      hide;
    function blocked() {
      return document.hidden || !!document.querySelector("dialog[open]");
    }
    function launch() {
      if (!queue || blocked()) return;
      const next = queue;
      queue = null;
      show(next);
      cue(preferences(journal()));
      clearTimeout(hide);
      hide = setTimeout(() => show(null), 5600);
    }
    function schedule() {
      if (blocked()) {
        show(null);
        return;
      }
      if (queue) {
        clearTimeout(timer);
        timer = setTimeout(launch, 450);
      }
    }
    function collect({ detail: e }) {
      if (!queue) queue = { badges: [], rewards: [] };
      queue = {
        ...queue,
        from: queue.from ?? e.from,
        xp: e.xp ?? queue.xp,
        level: e.level || queue.level,
        rank: e.rank || queue.rank,
        quest: e.quest || queue.quest,
        goal: e.goal || queue.goal,
        badges: [...queue.badges, ...(e.badges || [])],
        rewards: [...queue.rewards, ...(e.rewards || [])],
      };
      schedule();
    }
    const observer = new MutationObserver((changes) => {
      if (
        changes.some(
          (c) =>
            c.target.tagName === "DIALOG" ||
            [...c.addedNodes, ...c.removedNodes].some(
              (n) => n.tagName === "DIALOG",
            ),
        )
      )
        schedule();
    });
    observer.observe(document.body, {
      subtree: true,
      childList: true,
      attributeFilter: ["open"],
    });
    document.addEventListener("visibilitychange", schedule);
    window.addEventListener("folio-win", collect);
    return () => {
      observer.disconnect();
      clearTimeout(timer);
      clearTimeout(hide);
      document.removeEventListener("visibilitychange", schedule);
      window.removeEventListener("folio-win", collect);
    };
  }, [look.celebrations]);
  useLayoutEffect(() => {
    if (!event || !ref.current || reduced()) return;
    const root = ref.current;
    const ctx = gsap.context(() => {
      gsap.fromTo(
        root,
        { opacity: 0, y: 18 },
        { opacity: 1, y: 0, duration: 0.35, ease: "power3.out" },
      );
      gsap.from(".prizeIcon", {
        scale: 0.3,
        rotation: -32,
        duration: 0.62,
        ease: "back.out(2)",
      });
      gsap.utils.toArray(".spark").forEach((el, i) => {
        const a = i * 2.4,
          r = 36 + (i % 5) * 9;
        gsap.fromTo(
          el,
          { x: 0, y: 0, scale: 0.4, opacity: 1 },
          {
            x: Math.sin(a) * r,
            y: Math.cos(a) * r,
            scale: 1.15,
            opacity: 0,
            duration: 0.85 + (i % 3) * 0.15,
            delay: 0.12,
            rotation: 160,
            ease: "power2.out",
          },
        );
      });
    }, root);
    return () => ctx.revert();
  }, [event, look.reduced]);
  if (!event) return null;
  const { level, badges, rewards, rank, quest, goal, xp, from } = event;
  const Icon = level ? Gem : badges.length ? Award : Star;
  const title = level
    ? "Level " + level + " · " + rank
    : badges[0]?.title || quest || goal;
  return (
    <aside className="prize" ref={ref} role="status">
      <div className="prizeIcon">
        <Icon />
        {Array.from({ length: 16 }, (_, i) => (
          <i className="spark" key={i} />
        ))}
      </div>
      <div>
        <small>
          {level
            ? "Level up"
            : badges.length
              ? "Achievement unlocked"
              : "Milestone reached"}
          {xp > from && (
            <>
              {" "}
              · +<Count n={xp - from} from={0} /> XP
            </>
          )}
        </small>
        <strong>{title}</strong>
        {level && badges.length > 0 && <span>{badges[0].title}</span>}
        {badges.length > 1 && (
          <span>
            {" "}
            and {badges.length - 1} more{" "}
            {badges.length === 2 ? "badge" : "badges"}
          </span>
        )}
        {goal && title !== goal && <div>{goal}</div>}
        {rewards.length > 0 && (
          <div className="newGift">
            <Gift />
            {rewards[0].name}
            {rewards.length > 1 ? " + " + (rewards.length - 1) : ""}
          </div>
        )}
      </div>
      <button aria-label="Dismiss celebration" onClick={() => show(null)}>
        <X />
      </button>
    </aside>
  );
}
