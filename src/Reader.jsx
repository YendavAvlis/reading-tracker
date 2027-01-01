import { FlowOptions, useVoice, flip, anchorAt, seek, pages } from "./Flow";
import { Orbit } from "lucide-react";
import { palette, roomFor, forBook, moodAt, lightingAt } from "./worlds.mjs";
import { Landscape, Weather } from "./Scenery";
import { TimerStrip, useAwake } from "./Worlds";
import { startSounds } from "./Music";
import { pageRustle } from "./sound";
import { preferences, available } from "./journeyPlus.mjs";
import { useJournal } from "./journal";
import { updateLook } from "./Celebrate";
import "@fontsource/atkinson-hyperlegible/latin-400.css";
import "@fontsource/literata/latin-400.css";
import { useStudy, Lab, selectable } from "./Study";
import { MusicButton, useMusicOpen } from "./Music";
import { enter, useReadingClock, toast } from "./Rhythm";
import { Maximize2, Minimize2, SlidersHorizontal } from "lucide-react";
const prefKey = "folio-view:" + new URL(".", location.href).pathname;
const themes = ["Paper", "Sepia", "Dusk", "Night"];
const fonts = ["Classic", "Lora", "Sans", "Literata", "Atkinson", "Mono"];
function getPrefs() {
  let p = {};
  try {
    p = JSON.parse(localStorage.getItem(prefKey)) || {};
  } catch {}
  return {
    layout: p.layout || "Page",
    swipe: p.swipe || "Normal",
    edges: p.edges || "Off",
    hand: p.hand || "Both",
    turnStyle: p.turnStyle || "Curl",
    black: !!p.black,
    tint: /^#[0-9a-f]{6}$/i.test(p.tint) ? p.tint : "",
    guide: p.guide ?? null,
    band: p.band || 34,
    speed: p.speed || 1,
    auto: !!p.auto,
    margin: [3, 6, 10].includes(p.margin) ? p.margin : 6,
    motion: ["Still", "Aurora", "Embers", "Rain"].includes(p.motion)
      ? p.motion
      : "Still",
    theme: themes.includes(p.theme) ? p.theme : "Paper",
    font: fonts.includes(p.font) ? p.font : "Classic",
    spacing: [1.45, 1.72, 2].includes(p.spacing) ? p.spacing : 1.72,
    EPUB: p.EPUB >= 0.8 && p.EPUB <= 3 ? +p.EPUB : 1,
    PDF: p.PDF >= 0.8 && p.PDF <= 3 ? +p.PDF : 1,
  };
}
import React, { useState, useEffect, useRef } from "react";
import {
  ChevronLeft,
  ChevronRight,
  X,
  PenLine,
  Minus,
  Plus,
} from "lucide-react";
import { loadFile, openBook, issue, unit } from "./books";
import "./reader.css";
export default function Reader({
  book,
  onPosition,
  close,
  edit,
  session,
  choosing,
  setup,
}) {
  const [doc, setDoc] = useState(null),
    [error, fail] = useState(""),
    [page, turn] = useState(book.page || 1),
    [basePrefs, setPrefs] = useState(getPrefs),
    [panel, settings] = useState(false),
    [focus, hide] = useState(false),
    [width, resize] = useState(window.innerWidth),
    [fraction, advance] = useState(book.offset || 0),
    [busy, loading] = useState(true);
  const extra = useJournal(),
    look = preferences(extra);
  const cfg = forBook(extra, book.id),
    mood = moodAt(cfg, page),
    scene = !!cfg.room || !!mood;
  const simple = cfg.mode === "Reduced motion" || look.reduced;
  const dark = ["Night", "Dark"].includes(
    lightingAt(cfg.light, new Date().getHours()),
  );
  const [pulse, refresh] = useState(0);
  useAwake(cfg.wake);
  const prefs = {
    ...basePrefs,
    auto: look.theme ? false : basePrefs.auto,
    theme: look.theme || basePrefs.theme,
    motion: look.motion || basePrefs.motion,
  };
  const zoom = prefs[book.format];
  const horizontal = prefs.layout === "Horizontal" && book.format === "EPUB",
    continuous = prefs.layout === "Continuous";
  const [columns, count] = useState(1),
    [column, setColumn] = useState(0),
    [rate, setRate] = useState(20),
    [scroll, setScroll] = useState(false);
  const [origin, setOrigin] = useState(book.origin),
    back = useRef(book.origin);
  const anchor = useRef(book.origin ? null : book.anchor),
    carried = useRef(null),
    skipTap = useRef(0);
  const custom = prefs.black ? "#000000" : prefs.tint;
  const night =
    custom &&
    [0.299, 0.587, 0.114].reduce(
      (s, w, i) => s + w * parseInt(custom.slice(1 + i * 2, 3 + i * 2), 16),
      0,
    ) < 145;
  const guide = prefs.guide ?? cfg.ruler;
  function protect() {
    if (back.current) return;
    if (pending.current) {
      pending.current();
      pending.current = null;
    }
    back.current = { page, offset: position.current, anchor: anchor.current };
    setOrigin(back.current);
  }
  function returnTo() {
    const x = back.current;
    back.current = null;
    setOrigin(null);
    setScroll(false);
    if (page !== x.page) {
      jump(x.page);
      position.current = x.offset;
      anchor.current = x.anchor;
    } else {
      seek(area.current, paper.current, horizontal, x.offset, x.anchor);
      remember();
    }
  }
  function persist() {
    pending.current = null;
    if (!back.current)
      onPosition(page, position.current, false, anchor.current);
  }
  function step(sign) {
    if (busy || !doc) return;
    const frame = area.current;
    if (horizontal && column + sign >= 0 && column + sign < pages(frame)) {
      flip(frame, sign, simple || prefs.turnStyle === "Still");
      frame.scrollLeft = (column + sign) * frame.clientWidth;
      remember();
      if (cfg.turn) pageRustle();
      return;
    }
    if (page + sign > doc.total || page + sign < 1) {
      setScroll(false);
      return;
    }
    jump(page + sign);
    if (sign < 0 && horizontal) position.current = 1;
  }

  const appearance = useRef(null);
  const [hour, setHour] = useState(new Date().getHours());
  useEffect(() => {
    const t = setInterval(() => setHour(new Date().getHours()), 30000);
    return () => clearInterval(t);
  }, []);
  const theme = prefs.auto
    ? hour >= 19 || hour < 7
      ? "night"
      : "paper"
    : prefs.theme.toLowerCase();
  const touch = useRef(null);
  function swipeStart(e) {
    const el = e.currentTarget;
    touch.current =
      !panel &&
      !busy &&
      doc &&
      e.touches.length === 1 &&
      prefs.swipe !== "Off" &&
      (horizontal || el.scrollWidth <= el.clientWidth + 1)
        ? e.touches[0]
        : null;
  }
  function swipeEnd(e) {
    const t = touch.current;
    touch.current = null;
    if (!t || window.getSelection()?.toString() || !doc || busy) return;
    const dx = e.changedTouches[0].clientX - t.clientX;
    const dy = e.changedTouches[0].clientY - t.clientY;
    if (Math.abs(dx) > Math.max(70, Math.abs(dy) * 2)) {
      skipTap.current = Date.now() + 400;
      step((dx < 0 ? 1 : -1) * (prefs.swipe === "Reverse" ? -1 : 1));
    }
  }

  const musicOpen = useMusicOpen();
  const pinned = useRef(page);
  useEffect(() => {
    if (pinned.current !== page && (cfg.pins[page] || cfg.pins[pinned.current]))
      startSounds(cfg, page, false, true);
    pinned.current = page;
  }, [page]);

  function change(patch) {
    const next = { ...basePrefs, ...patch },
      chosen = {};
    for (const kind of ["theme", "motion"]) {
      if (patch[kind] || (kind === "theme" && patch.auto)) {
        chosen[kind] = available(extra.growth, kind).includes(patch[kind])
          ? patch[kind]
          : "";
        if (chosen[kind]) next[kind] = basePrefs[kind];
      }
    }
    if (Object.keys(chosen).length && !updateLook(chosen)) return;
    setPrefs(next);
    try {
      localStorage.setItem(prefKey, JSON.stringify(next));
    } catch {
      toast("Could not save appearance", "error");
    }
  }
  function scale(fn) {
    change({ [book.format]: fn(zoom) });
  }
  useEffect(() => {
    let timer;
    const measure = () => {
      clearTimeout(timer);
      timer = setTimeout(() => resize(window.innerWidth), 150);
    };
    window.addEventListener("resize", measure);
    return () => {
      window.removeEventListener("resize", measure);
      clearTimeout(timer);
    };
  }, []);
  React.useLayoutEffect(() => {
    if (panel) return enter(appearance.current);
  }, [panel]);
  const area = useRef(),
    paper = useRef(),
    dialog = useRef(),
    position = useRef(book.offset || 0);
  const [mounted, rendered] = useState(0);
  const study = useStudy({
    book,
    page,
    busy,
    paper,
    area,
    zoom,
    width,
    jump,
    protect,
    horizontal,
    mounted,
  });
  const speech = useVoice(
    paper,
    page,
    busy,
    prefs.speed,
    doc,
    jump,
    area,
    mounted,
  );
  const flow = useRef(new Map());
  const maxCol = horizontal && column < columns - 1;
  function align() {
    const frame = area.current,
      root = paper.current;
    if (!root || !frame || !root.isConnected || +root.dataset.part !== page)
      return;
    if (horizontal)
      frame.style.setProperty(
        "--margin",
        Math.round((frame.clientWidth * prefs.margin) / 100) + "px",
      );
    seek(frame, root, horizontal, position.current, anchor.current);
    count(horizontal ? pages(frame) : 1);
    setColumn(
      horizontal ? Math.round(frame.scrollLeft / frame.clientWidth) : 0,
    );
  }

  useEffect(() => {
    if (
      !session ||
      focus ||
      !cfg.autoHide ||
      choosing ||
      busy ||
      study.tool ||
      study.pick ||
      panel ||
      musicOpen ||
      error
    )
      return;
    const wait = setTimeout(() => {
      if (
        !window.getSelection()?.toString() &&
        !dialog.current?.querySelector("input:focus")
      )
        hide(true);
    }, 4500);
    return () => clearTimeout(wait);
  }, [
    session,
    focus,
    cfg.autoHide,
    choosing,
    busy,
    study.tool,
    study.pick,
    panel,
    musicOpen,
    pulse,
    error,
  ]);
  const timing =
    !choosing &&
    !study.tool &&
    !musicOpen &&
    !!doc &&
    !busy &&
    !error &&
    !panel;
  useReadingClock(timing);
  const first = useRef(book.destination);
  useEffect(() => {
    const el = dialog.current;
    el.showModal();
    if (!simple && !matchMedia("(prefers-reduced-motion: reduce)").matches)
      el.animate?.([{ opacity: 0 }, { opacity: 1 }], { duration: 180 });
    document.body.style.overflow = "hidden";
    let stale = false,
      opened;
    (async () => {
      try {
        const file = await loadFile(book.fileId);
        if (stale) return;
        if (!file) {
          fail(
            "This copy is missing from your device. Edit the book and attach the original file again.",
          );
          return;
        }
        opened = await openBook(file);
        if (stale) opened.close?.();
        else setDoc(opened);
      } catch (e) {
        if (!stale) fail(issue(e));
      }
    })();
    return () => {
      stale = true;
      opened?.close?.();
      document.body.style.overflow = "";
    };
  }, []);
  useEffect(() => {
    if (!scroll || !timing || (focus && panel)) return;
    const frame = area.current;
    let remaining = 0;
    const id = setInterval(() => {
      if (document.hidden || getSelection()?.toString()) return;
      if (horizontal) {
        remaining += 0.05;
        if (remaining >= rate) {
          remaining = 0;
          step(1);
        }
      } else {
        remaining += rate / 20;
        if (remaining >= 1) {
          const before = frame.scrollTop;
          frame.scrollTop += Math.floor(remaining);
          remaining %= 1;
          if (
            frame.scrollTop === before &&
            before >= frame.scrollHeight - frame.clientHeight - 1
          )
            step(1);
        }
      }
    }, 50);
    return () => clearInterval(id);
  }, [scroll, timing, rate, horizontal, page, column, focus, origin]);
  useEffect(() => {
    if (!doc) return;
    const frame = area.current;
    let stale = false,
      task;
    const signature = [width, zoom, prefs.layout].join();
    if (flow.current.signature !== signature) {
      flow.current = new Map();
      flow.current.signature = signature;
    }
    const cache = flow.current;
    async function render(n) {
      if (cache.has(n)) return cache.get(n);
      const out = document.createElement("div");
      out.className = book.format;
      out.dataset.part = n;
      if (doc.pdf) {
        const p = await doc.pdf.getPage(n);
        if (stale) return;
        const canvas = document.createElement("canvas"),
          base = p.getViewport({ scale: 1 });
        const w = Math.min(920, frame.clientWidth - 16) * zoom;
        const factor = Math.min(
          (w / base.width) * Math.max(2, devicePixelRatio),
          Math.sqrt(
            (continuous ? 4500000 : 10000000) / (base.width * base.height),
          ),
        );
        const viewport = p.getViewport({ scale: factor });
        canvas.width = viewport.width;
        canvas.height = viewport.height;
        canvas.style.width = w + "px";
        task = p.render({
          canvas,
          canvasContext: canvas.getContext("2d"),
          viewport,
        });
        await task.promise;
        if (stale) return;
        out.append(await selectable(doc, p, canvas, w).catch(() => canvas));
      } else {
        out.style.fontSize = zoom * 1.16 + "rem";
        out.append(doc.chapter(n));
        await Promise.allSettled(
          [...out.querySelectorAll("img")].map((img) => img.decode()),
        );
      }
      if (!stale) cache.set(n, out);
      return out;
    }
    fail("");
    if (!cache.has(page)) loading(true);
    (async () => {
      try {
        const root = await render(page);
        if (stale) return;
        const range = continuous
          ? [page - 1, page, page + 1].filter((n) => n > 0 && n <= doc.total)
          : [page];
        for (const n of cache.keys()) if (!range.includes(n)) cache.delete(n);
        function mount() {
          const carry = carried.current;

          frame.replaceChildren(
            ...range.map((n) => cache.get(n)).filter(Boolean),
          );
          paper.current = root;
          frame.scrollLeft = 0;
          if (carry !== null) {
            frame.scrollTop = root.offsetTop + carry;
            carried.current = null;
          } else align();
          capture();
          persist();
        }
        mount();
        rendered((n) => n + 1);
        // On phone browsers a newly opened dialog can lose scroll when focus settles.
        const restoreY = frame.scrollTop - root.offsetTop,
          restoreX = frame.scrollLeft;
        if (!first.current && !carried.current && !back.current) {
          const start = performance.now();
          const settle = () => {
            if (
              stale ||
              !root.isConnected ||
              back.current ||
              frame.dataset.interacted
            )
              return;
            if (frame.scrollTop === 0 && restoreY + root.offsetTop > 0)
              frame.scrollTop = root.offsetTop + restoreY;
            if (horizontal && frame.scrollLeft === 0 && restoreX > 0)
              frame.scrollLeft = restoreX;
            if (performance.now() - start < 350) requestAnimationFrame(settle);
          };
          requestAnimationFrame(settle);
        }
        loading(false);
        requestAnimationFrame(() => {
          if (stale) return;
          if (first.current) {
            study.go(first.current);
            first.current = null;
          } else study.locate();
        });
        if (continuous)
          for (const n of [page + 1, page - 1]) {
            if (!range.includes(n) || cache.has(n)) continue;
            try {
              await render(n);
            } catch {
              continue;
            }
            if (stale) return;
            const old = frame.scrollTop - root.offsetTop;
            const node = cache.get(n);
            if (n < page) frame.prepend(node);
            else frame.append(node);
            frame.scrollTop = root.offsetTop + old;
          }
      } catch (e) {
        if (!stale) {
          fail(
            "Unable to display this " +
              unit(book).toLowerCase() +
              ". Try the next one or attach another copy.",
          );
          loading(false);
        }
      }
    })();
    return () => {
      stale = true;
      task?.cancel();
    };
  }, [doc, page, zoom, width, prefs.layout]);
  React.useLayoutEffect(() => {
    if (!doc || !paper.current) return;
    align();
  }, [
    prefs.spacing,
    prefs.font,
    prefs.margin,
    focus,
    panel,
    prefs.hand,
    origin,
    width,
  ]);
  useEffect(() => {
    if (!doc) return;
    const size = new ResizeObserver(() => {
      if (!busy && carried.current === null) align();
    });
    size.observe(area.current);
    return () => size.disconnect();
  }, [doc, busy, horizontal, page]);
  const progress = Math.min(
    100,
    Math.round(
      (100 * (page - 1 + (book.format === "PDF" ? 1 : fraction))) / book.total,
    ),
  );
  function jump(p) {
    if (p !== page) {
      pending.current = null;
      if (prefs.layout !== "Continuous")
        flip(
          area.current,
          Math.sign(p - page),
          simple || prefs.turnStyle === "Still",
        );
      anchor.current = undefined;
      carried.current = null;
      if (cfg.turn) pageRustle();

      position.current = 0;
      advance(0);
      turn(p);
    }
  }
  function capture() {
    const el = area.current,
      root = paper.current;
    if (!root || !el) return;
    const last = horizontal ? pages(el) - 1 : 0;
    const i = last ? Math.round(el.scrollLeft / el.clientWidth) : 0;
    count(last + 1);
    setColumn(i);
    const v = horizontal
      ? i / Math.max(1, last)
      : (el.scrollTop - root.offsetTop) /
        Math.max(1, root.offsetHeight - el.clientHeight);
    position.current = Math.max(0, Math.min(1, v));
    advance(position.current);
    anchor.current = anchorAt(el, root, horizontal);
  }
  const pending = useRef(null);
  function remember() {
    const el = area.current,
      root = paper.current;
    if (
      busy ||
      error ||
      !root ||
      +root.dataset.part !== page ||
      carried.current !== null
    )
      return;
    if (continuous) {
      const to =
        el.scrollTop < root.offsetTop - 1
          ? root.previousElementSibling
          : el.scrollTop >= root.offsetTop + root.offsetHeight - 1
            ? root.nextElementSibling
            : null;
      if (to) {
        pending.current = null;
        carried.current = el.scrollTop - to.offsetTop;
        anchor.current = null;
        turn(+to.dataset.part);
        return;
      }
    }
    capture();
    if (!back.current) {
      pending.current = () =>
        onPosition(page, position.current, false, anchor.current);
    }
  }
  useEffect(() => {
    const flush = () => {
      if (pending.current) {
        pending.current();
        pending.current = null;
      }
    };
    const t = setInterval(flush, 320);
    window.addEventListener("pagehide", flush);
    document.addEventListener("visibilitychange", flush);
    return () => {
      clearInterval(t);
      window.removeEventListener("pagehide", flush);
      document.removeEventListener("visibilitychange", flush);
    };
  }, []);
  function exit() {
    if (!back.current && paper.current && !busy && !error) persist();
    pending.current = null;
    close();
  }
  return (
    <dialog
      ref={dialog}
      aria-label="Book reader"
      data-effect={mood?.effect || roomFor(cfg.room)?.effect}
      data-scene={scene ? (dark ? "dark" : "light") : undefined}
      data-mode={cfg.mode}
      data-hand={prefs.hand}
      data-black={prefs.black}
      style={{
        ...palette(cfg, page, hour),
        ...(custom
          ? {
              "--sheet": custom,
              "--type": night ? "#eeeae0" : "#191822",
              "--mark": night ? "#f1bd87" : "#793513",
              "--tint": night ? "#19191a" : "#f1ece2",
              "--edge": night ? "#333" : "#cec8c5",
            }
          : {}),
      }}
      onPointerDown={() => {
        if (session && !focus) refresh((i) => i + 1);
      }}
      className={
        "reader view-" +
        (scene ? (dark ? "night" : "paper") : theme) +
        (focus ? " focused" : "")
      }
      onCancel={(e) => {
        if (panel || focus) {
          e.preventDefault();
          settings(false);
          hide(false);
        } else exit();
      }}
    >
      <div className="row readerTop">
        {!!cfg.room && <Landscape room={roomFor(cfg.room)} />}
        <button onClick={exit} aria-label="Close reader">
          <X />
        </button>
        <strong>{book.title}</strong>
        <button
          aria-label="Reading atmosphere"
          onClick={() => {
            settings(false);
            setup(page);
          }}
        >
          <Orbit />
        </button>
        <MusicButton book={book} />
        <button
          aria-label="Reading appearance"
          aria-expanded={panel}
          onClick={() => settings(!panel)}
        >
          <SlidersHorizontal />
        </button>
        <button
          aria-label="Focus mode"
          onClick={() => {
            settings(false);
            hide(true);
            toast("Tap the page to show controls");
          }}
        >
          <Maximize2 />
        </button>
        <button
          aria-label="Reading tools"
          disabled={!doc || busy || !!error}
          onClick={() => {
            settings(false);
            study.open(study.pick ? "Study" : "Saved");
          }}
        >
          <PenLine />
        </button>
      </div>
      {panel && (
        <div ref={appearance} className="appearance">
          <div className="row">
            <b>Reading appearance</b>
            <button onClick={() => settings(false)}>Done</button>
          </div>
          <FlowOptions
            prefs={prefs}
            change={change}
            {...{ rate, setRate, scroll, setScroll, ...speech }}
            pdf={!!doc?.pdf}
            done={() => settings(false)}
          />
          {scene && (
            <button
              className="activeRoom"
              onClick={() => {
                settings(false);
                setup(page);
              }}
            >
              {roomFor(cfg.room)?.name || mood?.name} · Change atmosphere
            </button>
          )}
          {!scene && (
            <>
              <div className="themes">
                {themes.concat(available(extra.growth, "theme")).map((t) => (
                  <button
                    key={t}
                    aria-pressed={!prefs.auto && prefs.theme === t}
                    onClick={() => change({ theme: t, auto: false })}
                  >
                    <span
                      aria-hidden="true"
                      className={"view-" + t.toLowerCase()}
                    >
                      Aa
                    </span>
                    {t}
                  </button>
                ))}
              </div>
              <div className="options">
                <button
                  aria-pressed={prefs.auto}
                  onClick={() => change({ auto: !prefs.auto })}
                >
                  Auto · Paper by day, Night from 19:00
                </button>
              </div>
              <small>Animated background</small>
              <div className="options">
                {[
                  "Still",
                  "Aurora",
                  "Embers",
                  "Rain",
                  ...available(extra.growth, "motion"),
                ].map((t) => (
                  <button
                    key={t}
                    aria-pressed={prefs.motion === t}
                    onClick={() => change({ motion: t })}
                  >
                    {t}
                  </button>
                ))}
              </div>
            </>
          )}
          <div className="row zoom">
            <button
              aria-label="Smaller"
              disabled={zoom <= 0.8}
              onClick={() => scale((z) => +(z - 0.2).toFixed(1))}
            >
              <Minus />
            </button>
            {doc?.pdf ? "Zoom" : "Text size"} · {Math.round(zoom * 100)}%
            <button
              aria-label="Larger"
              disabled={zoom >= 3}
              onClick={() => scale((z) => +(z + 0.2).toFixed(1))}
            >
              <Plus />
            </button>
          </div>
          {book.format === "EPUB" ? (
            <>
              <div className="options">
                {fonts.map((f) => (
                  <button
                    key={f}
                    data-font={f}
                    aria-pressed={prefs.font === f}
                    onClick={() => change({ font: f })}
                  >
                    {f}
                  </button>
                ))}
              </div>
              <div className="options">
                {[3, 6, 10].map((margin, i) => (
                  <button
                    key={i}
                    aria-pressed={prefs.margin === margin}
                    onClick={() => change({ margin })}
                  >
                    {["Narrow", "Medium", "Wide"][i]}
                  </button>
                ))}
              </div>
              <div className="options">
                {[1.45, 1.72, 2].map((v, i) => (
                  <button
                    key={v}
                    aria-pressed={prefs.spacing === v}
                    onClick={() => change({ spacing: v })}
                  >
                    {["Compact", "Normal", "Airy"][i]}
                  </button>
                ))}
              </div>
            </>
          ) : (
            <small>
              PDF colours change with the theme. Paper shows original colours.
            </small>
          )}
        </div>
      )}
      <div className="readerTrack">
        <div style={{ width: progress + "%" }} />
      </div>
      {error && (
        <div role="alert">
          {error}
          <button onClick={edit}>Edit book</button>
        </div>
      )}
      {busy && !error && (
        <div className="opening" role="status">
          Opening {book.format}…
        </div>
      )}
      <div
        className="scroll"
        aria-busy={busy}
        aria-label="Book content"
        data-layout={horizontal ? "columns" : continuous ? "stream" : "page"}
        data-font={prefs.font}
        style={{
          "--margin": horizontal
            ? Math.round((width * prefs.margin) / 100) + "px"
            : prefs.margin + "%",
          "--leading": prefs.spacing,
        }}
        data-motion={scene ? "Still" : prefs.motion}
        ref={area}
        onPointerDown={(e) => (e.currentTarget.dataset.interacted = "yes")}
        onWheel={(e) => (e.currentTarget.dataset.interacted = "yes")}
        onTouchStart={swipeStart}
        onTouchEnd={swipeEnd}
        onTouchCancel={() => (touch.current = null)}
        onScroll={remember}
        onClick={(e) => {
          if (getSelection()?.toString() || Date.now() < skipTap.current)
            return;
          const ratio = e.clientX / window.innerWidth;
          if (!panel && prefs.edges !== "Off" && (ratio < 0.24 || ratio > 0.76))
            step(
              (ratio < 0.24 ? -1 : 1) * (prefs.edges === "Reverse" ? -1 : 1),
            );
          else {
            hide(false);
            settings(false);
          }
        }}
      />
      {(origin || scroll || speech.voice) && (
        <div className="readerActions">
          {origin && (
            <>
              <button onClick={returnTo}>
                Return to {unit(book).toLowerCase()} {origin.page}
              </button>
              <button
                disabled={busy || !!error}
                onClick={() => {
                  back.current = null;
                  setOrigin(null);
                  persist();
                }}
              >
                Stay here
              </button>
            </>
          )}
          {scroll && (
            <button onClick={() => setScroll(false)}>Pause scroll</button>
          )}
          {speech.voice && <button onClick={speech.stop}>Stop voice</button>}
        </div>
      )}
      {scene && !prefs.black && (
        <Weather cfg={cfg} page={page} quiet={look.reduced} />
      )}
      {!!guide && (
        <div
          aria-hidden="true"
          className="lineGuide"
          style={{ top: guide + "%", height: prefs.band }}
        />
      )}
      {session && (
        <div className="sessionBar">
          <TimerStrip enabled={timing} session={session} close={exit} />
          <span>
            {session.cfg.technique || session.cfg.objective || "Focus"}
          </span>
          <button
            aria-label="Quick note"
            onClick={() => {
              settings(false);
              study.open("Study");
            }}
            disabled={busy || !!error}
          >
            <PenLine />
          </button>
          {focus && (
            <button aria-label="Show controls" onClick={() => hide(false)}>
              <Minimize2 />
            </button>
          )}
        </div>
      )}
      {study.pick && !study.tool && (
        <button
          className="primary capture"
          onPointerDown={(e) => e.preventDefault()}
          onClick={() => study.open("Study")}
        >
          <PenLine /> Highlight or look up
        </button>
      )}
      {study.tool && (
        <Lab
          books={[book]}
          book={book}
          page={page}
          offset={position.current}
          doc={doc}
          study={study}
          technique={session?.cfg.technique}
          onClose={study.close}
        />
      )}
      {focus && !session && (
        <button
          className="unfocus"
          aria-label="Show controls"
          onClick={() => hide(false)}
        >
          <Minimize2 />
        </button>
      )}
      {doc && (
        <div className="row readerBottom">
          <button
            aria-label="Previous"
            disabled={busy || (page <= 1 && !column)}
            onClick={() => step(-1)}
          >
            <ChevronLeft />
          </button>
          <form
            key={page}
            onSubmit={(e) => {
              e.preventDefault();
              jump(+e.target.elements.num.value);
              document.activeElement.blur();
            }}
          >
            {unit(book)}{" "}
            <input
              aria-label="Go to"
              name="num"
              required
              type="number"
              inputMode="numeric"
              min={1}
              max={doc.total}
              defaultValue={page}
              onFocus={(e) => e.target.select()}
            />{" "}
            of {doc.total}
            {horizontal && (
              <small>
                {column + 1}/{columns}
              </small>
            )}
          </form>
          {page < doc.total || maxCol ? (
            <button aria-label="Next" disabled={busy} onClick={() => step(1)}>
              <ChevronRight />
            </button>
          ) : (
            <button
              className="primary"
              disabled={busy || !!error}
              onClick={() => {
                pending.current = null;
                onPosition(page, position.current, true, anchor.current);
                close();
              }}
            >
              Finish
            </button>
          )}
        </div>
      )}
    </dialog>
  );
}
