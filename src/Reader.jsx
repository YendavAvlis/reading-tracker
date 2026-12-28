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
  const dir = useRef(0),
    appearance = useRef(null);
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
      el.scrollWidth <= el.clientWidth + 1
        ? e.touches[0]
        : null;
  }
  function swipeEnd(e) {
    const t = touch.current;
    touch.current = null;
    if (!t || window.getSelection()?.toString() || !doc || busy) return;
    const dx = e.changedTouches[0].clientX - t.clientX;
    const dy = e.changedTouches[0].clientY - t.clientY;
    if (Math.abs(dx) > Math.max(70, Math.abs(dy) * 2))
      jump(Math.min(doc.total, Math.max(1, page + (dx < 0 ? 1 : -1))));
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
  const study = useStudy({ book, page, busy, paper, area, zoom, width, jump });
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
    if (!simple) enter(el, { y: 14, scale: 0.982, rotationY: -5 });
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
    if (!doc) return;
    let stale = false,
      task;
    const frame = area.current,
      out = paper.current;
    loading(true);
    fail("");
    (async () => {
      try {
        if (doc.pdf) {
          const p = await doc.pdf.getPage(page);
          if (stale) return;
          const canvas = document.createElement("canvas");
          const base = p.getViewport({ scale: 1 });
          const width = Math.min(920, frame.clientWidth - 16) * zoom;
          const factor = Math.min(
            (width / base.width) * Math.max(2, devicePixelRatio),
            Math.sqrt(10000000 / (base.width * base.height)),
          );
          const viewport = p.getViewport({ scale: factor });
          canvas.width = viewport.width;
          canvas.height = viewport.height;
          canvas.style.width = width + "px";
          task = p.render({
            canvas,
            canvasContext: canvas.getContext("2d"),
            viewport,
          });
          await task.promise;
          if (stale) return;
          const box = await selectable(doc, p, canvas, width).catch(
            () => canvas,
          );
          if (stale) return;
          out.replaceChildren(box);
        } else {
          out.style.fontSize = zoom * 1.16 + "rem";
          out.replaceChildren(doc.chapter(page));
        }
        if (dir.current) {
          if (!simple && !document.documentElement.classList.contains("quiet"))
            enter(
              out,
              doc.pdf
                ? { x: dir.current * 24, y: 0, rotationY: dir.current * 4 }
                : { y: 18, x: 0 },
            );
          dir.current = 0;
        }
        frame.scrollLeft = 0;
        frame.scrollTop =
          position.current *
          Math.max(0, frame.scrollHeight - frame.clientHeight);
        onPosition(page, position.current);
        requestAnimationFrame(() => {
          if (stale) return;
          if (first.current) {
            study.go(first.current);
            first.current = null;
          } else study.locate();
        });
      } catch (e) {
        if (!stale)
          fail(
            "Unable to display this " +
              unit(book).toLowerCase() +
              ". Try the next one or attach another copy.",
          );
      } finally {
        if (!stale) loading(false);
      }
    })();
    return () => {
      stale = true;
      task?.cancel();
    };
  }, [doc, page, zoom, width]);
  React.useLayoutEffect(() => {
    if (!area.current || !doc) return;
    const frame = area.current;
    frame.scrollTop =
      position.current * Math.max(0, frame.scrollHeight - frame.clientHeight);
  }, [prefs.spacing, prefs.font, prefs.margin, focus, panel]);
  const progress = Math.min(
    100,
    Math.round(
      (100 * (page - 1 + (book.format === "PDF" ? 1 : fraction))) / book.total,
    ),
  );
  function jump(p) {
    if (p !== page) {
      if (cfg.turn) pageRustle();
      dir.current = Math.sign(p - page);
      position.current = 0;
      advance(0);
      turn(p);
    }
  }
  function remember() {
    if (busy || error) return;
    const el = area.current;
    position.current =
      el.scrollTop / Math.max(1, el.scrollHeight - el.clientHeight);
    advance(Math.min(1, Math.max(0, position.current)));
    onPosition(page, position.current);
  }
  return (
    <dialog
      ref={dialog}
      aria-label="Book reader"
      data-effect={mood?.effect || roomFor(cfg.room)?.effect}
      data-scene={scene ? (dark ? "dark" : "light") : undefined}
      data-mode={cfg.mode}
      style={palette(cfg, page, hour)}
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
        } else close();
      }}
    >
      <div className="row readerTop">
        {!!cfg.room && <Landscape room={roomFor(cfg.room)} />}
        <button onClick={close} aria-label="Close reader">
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
        data-motion={scene ? "Still" : prefs.motion}
        ref={area}
        onTouchStart={swipeStart}
        onTouchEnd={swipeEnd}
        onTouchCancel={() => (touch.current = null)}
        onScroll={remember}
        onClick={() => {
          if (!window.getSelection()?.toString()) {
            hide(false);
            settings(false);
          }
        }}
      >
        <div
          ref={paper}
          className={book.format}
          data-font={prefs.font}
          style={{
            paddingInline:
              book.format === "EPUB" ? prefs.margin + "%" : undefined,
            lineHeight: prefs.spacing,
            visibility: error ? "hidden" : "visible",
          }}
        />
      </div>
      {scene && <Weather cfg={cfg} page={page} quiet={look.reduced} />}
      {!!cfg.ruler && (
        <div
          aria-hidden="true"
          className="lineGuide"
          style={{ top: cfg.ruler + "%" }}
        />
      )}
      {session && (
        <div className="sessionBar">
          <TimerStrip enabled={timing} session={session} close={close} />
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
            disabled={page <= 1}
            onClick={() => jump(page - 1)}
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
          </form>
          {page < doc.total ? (
            <button aria-label="Next" onClick={() => jump(page + 1)}>
              <ChevronRight />
            </button>
          ) : (
            <button
              className="primary"
              disabled={busy || !!error}
              onClick={() => {
                onPosition(page, position.current, true);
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
