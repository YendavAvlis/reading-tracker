import React, { useEffect, useState, useRef } from "react";
import { toast } from "./Rhythm";
export const blocks = "p,h1,h2,h3,h4,h5,h6,li,pre,figure";
export function anchorAt(el, root, horiz) {
  if (!root || !el || !root.matches(".EPUB")) return;
  const box = el.getBoundingClientRect(),
    nodes = root.querySelectorAll(blocks);
  let lo = 0,
    hi = nodes.length;
  while (lo < hi) {
    const mid = (lo + hi) >> 1,
      rect = nodes[mid].getBoundingClientRect();
    if (horiz ? rect.right <= box.left + 1 : rect.bottom <= box.top + 1)
      lo = mid + 1;
    else hi = mid;
  }
  const node = nodes[lo];
  if (!node) return;
  const rect = node.getBoundingClientRect();
  return {
    index: lo,
    ratio: horiz ? 0 : (box.top - rect.top) / Math.max(1, rect.height),
  };
}
export const pages = (el) =>
  el ? Math.max(1, Math.round(el.scrollWidth / el.clientWidth) || 1) : 1;
export function seek(el, root, horiz, fraction, anchor) {
  const box = el.getBoundingClientRect();
  const rect = Number.isInteger(anchor?.index)
    ? root.querySelectorAll(blocks)[anchor.index]?.getBoundingClientRect()
    : null;
  if (horiz) {
    el.scrollTop = 0;
    el.scrollLeft =
      el.clientWidth *
      (rect
        ? Math.floor(
            (rect.left - box.left + el.scrollLeft + 1) / el.clientWidth,
          )
        : Math.round(fraction * (pages(el) - 1)));
  } else {
    el.scrollTop = rect
      ? el.scrollTop + rect.top - box.top + rect.height * (anchor.ratio || 0)
      : root.offsetTop +
        fraction * Math.max(0, root.offsetHeight - el.clientHeight);
  }
}
export function flip(el, sign, simple) {
  if (
    simple ||
    document.documentElement.classList.contains("quiet") ||
    matchMedia("(prefers-reduced-motion: reduce)").matches ||
    !el.animate
  )
    return;
  const layer = document.createElement("div"),
    r = el.getBoundingClientRect();
  layer.className = "folioLeaf";
  Object.assign(layer.style, {
    top: r.top + "px",
    height: r.height + "px",
    transformOrigin: sign > 0 ? "left center" : "right center",
  });
  const clone = el.cloneNode(true);
  const originals = el.querySelectorAll("canvas");
  clone
    .querySelectorAll("canvas")
    .forEach((c, i) => c.getContext("2d").drawImage(originals[i], 0, 0));
  layer.append(clone);
  el.parentNode.append(layer);
  clone.scrollTop = el.scrollTop;
  clone.scrollLeft = el.scrollLeft;
  layer
    .animate(
      [
        { transform: "perspective(1200px) rotateY(0deg)" },
        {
          transform: "perspective(1200px) rotateY(" + -sign * 52 + "deg)",
          filter: "brightness(.87)",
          opacity: 0.98,
          offset: 0.63,
        },
        {
          transform: "perspective(1200px) rotateY(" + -sign * 92 + "deg)",
          opacity: 0,
        },
      ],
      { duration: 390, easing: "ease-in-out" },
    )
    .finished.finally(() => layer.remove());
}
export function FlowOptions({
  prefs: p,
  change,
  rate,
  setRate,
  scroll,
  setScroll,
  voice,
  read,
  stop,
  pdf,
  done,
}) {
  function options(key, choices) {
    return (
      <div className="options">
        {choices.map((s) => (
          <button
            key={s}
            aria-pressed={p[key] === s}
            onClick={() => change({ [key]: s })}
          >
            {s}
          </button>
        ))}
      </div>
    );
  }
  return (
    <details className="readerFlow" open>
      <summary>Reading controls</summary>
      <small>Page layout</small>
      {options("layout", ["Page", "Continuous", "Horizontal"])}
      <small>One-handed controls</small>
      {options("hand", ["Both", "Left", "Right"])}
      <small>Swipe direction</small>
      {options("swipe", ["Normal", "Reverse", "Off"])}
      <small>Tap edges</small>
      {options("edges", ["Off", "Turn", "Reverse"])}
      <small>Page turn</small>
      {options("turnStyle", ["Curl", "Still"])}
      <label>
        Reading ruler · {p.guide ?? "Scene"}
        {p.guide > 0 ? "%" : ""}
        <input
          aria-label="Reading ruler"
          type="range"
          min="0"
          max="90"
          step="5"
          value={p.guide ?? 0}
          onChange={(e) => change({ guide: +e.target.value })}
        />
      </label>
      <div className="options">
        <button onClick={() => change({ guide: 0 })}>Off</button>
        <button onClick={() => change({ guide: null })}>Follow scene</button>
      </div>
      <label>
        Ruler height · {p.band}px
        <input
          type="range"
          min="15"
          max="100"
          value={p.band}
          onChange={(e) => change({ band: +e.target.value })}
        />
      </label>
      <small>Page background</small>
      <div className="options">
        <button
          aria-pressed={p.black}
          onClick={() => change({ black: !p.black })}
        >
          OLED black
        </button>
        <input
          type="color"
          aria-label="Custom background"
          value={p.tint || "#fffdf8"}
          onChange={(e) => change({ tint: e.target.value, black: false })}
        />
        <button onClick={() => change({ black: false, tint: "" })}>
          Reset
        </button>
      </div>
      {pdf && (
        <small>
          PDF colours apply to the surround. Black mode also inverts page
          colours.
        </small>
      )}
      <label>
        {p.layout === "Horizontal"
          ? "Seconds per page"
          : "Auto-scroll · pixels per second"}{" "}
        · {rate}
        <input
          type="range"
          min="4"
          max="90"
          value={rate}
          onChange={(e) => setRate(+e.target.value)}
        />
      </label>
      <div className="options">
        <button
          onClick={() => {
            setScroll(!scroll);
            done();
          }}
        >
          {scroll ? "Pause scrolling" : "Start auto-scroll"}
        </button>
      </div>
      {"speechSynthesis" in window ? (
        <>
          <label>
            Read aloud · {p.speed}×
            <input
              aria-label="Voice speed"
              type="range"
              min="0.5"
              max="2"
              step=".1"
              value={p.speed}
              onChange={(e) => change({ speed: +e.target.value })}
            />
          </label>
          <div className="options">
            <button
              onClick={() => {
                if (voice) stop();
                else {
                  read();
                  done();
                }
              }}
            >
              {voice ? "Stop voice" : "Read aloud"}
            </button>
          </div>
          <small>
            Uses the device voice. Some voices need an internet connection.
          </small>
        </>
      ) : (
        <small>No speech engine in this browser.</small>
      )}
    </details>
  );
}
export function useVoice(root, page, busy, speed, doc, jump, area, mounted) {
  const [voice, set] = useState(false);
  const current = useRef(null),
    next = useRef(false),
    pace = useRef(speed);
  pace.current = speed;
  function stop() {
    next.current = false;
    current.current = null;
    window.speechSynthesis?.cancel();
    set(false);
  }
  function read() {
    if (!window.speechSynthesis || !root.current || !doc || busy) return;
    const box = area.current.getBoundingClientRect();
    const nodes = [
      ...root.current.querySelectorAll(doc.pdf ? ".textLayer span" : blocks),
    ].filter((n) => !n.querySelector(doc.pdf ? "span" : blocks));
    const first = nodes.findIndex((n) => {
      const r = n.getBoundingClientRect();
      return r.bottom > box.top && r.right > box.left && r.left < box.right;
    });
    const text = nodes.length
      ? nodes
          .slice(Math.max(0, first))
          .map((n) => n.textContent)
          .join(" ")
      : root.current.textContent;
    const chunks = text
      .replace(/\s+/g, " ")
      .trim()
      .match(/.{1,180}(?:\s|$)|.{1,180}/gu);
    if (!chunks) {
      toast("This page has no readable text.", "error");
      stop();
      return;
    }
    set(true);
    function speak(i) {
      if (i >= chunks.length) {
        if (page < doc.total) {
          next.current = true;
          jump(page + 1);
        } else stop();
        return;
      }
      const u = (current.current = new SpeechSynthesisUtterance(chunks[i]));
      u.rate = pace.current;
      u.onend = () => {
        if (current.current === u) speak(i + 1);
      };
      u.onerror = () => {
        if (current.current === u) {
          stop();
          toast(
            "Voice unavailable. Check your device speech settings.",
            "error",
          );
        }
      };
      speechSynthesis.speak(u);
    }
    speak(0);
  }
  useEffect(() => {
    if (!next.current && current.current) stop();
  }, [page]);
  useEffect(() => {
    if (!busy && next.current) {
      next.current = false;
      read();
    }
  }, [busy, mounted]);
  useEffect(
    () => () => {
      if (current.current) {
        current.current = null;
        window.speechSynthesis?.cancel();
      }
    },
    [],
  );
  return { voice, read, stop };
}
