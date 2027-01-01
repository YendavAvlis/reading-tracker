import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  X,
  Lock,
  Check,
  ChevronRight,
  Pause,
  Timer,
  Headphones,
  CheckCircle2,
  Trash2,
} from "lucide-react";
import {
  rooms,
  moods,
  modes,
  lighting,
  moodAt,
  roomFor,
  lightingAt,
  forBook,
  palette,
  unlocked,
  mixFor,
} from "./worlds.mjs";
import { categories } from "./craft.mjs";
import { journal, patch, useJournal } from "./journal";
import { useRhythm, getRhythm, enter, toast, useReadingClock } from "./Rhythm";
import {
  useAudioLibrary,
  MusicButton,
  startSounds,
  useMusicOpen,
} from "./Music";
import { Mixer } from "./Atmosphere";
import { currentLayers, setLayers } from "./sound";
import { Landscape, Weather } from "./Scenery";

export function Door({ book, open }) {
  const j = useJournal(),
    r = roomFor(forBook(j, book?.id).room);
  return (
    <button className="door" aria-label="Reading atmosphere" onClick={open}>
      <Landscape room={r || rooms[2]} />
      <span>
        <b>{r?.name || "Reading atmosphere"}</b>
        <small>
          {r
            ? "Change scene or start a session"
            : "Explore scenes, sound and focus"}
        </small>
      </span>
      <ChevronRight />
    </button>
  );
}
function Overlay({ title, close, children, extra = "" }) {
  const ref = useRef();
  useLayoutEffect(() => {
    const d = ref.current,
      prev = document.body.style.overflow;
    d.showModal();
    document.body.style.overflow = "hidden";
    enter(d);
    return () => {
      d.close();
      document.body.style.overflow = prev;
    };
  }, []);
  return createPortal(
    <dialog
      aria-label={title}
      className={"worldSheet " + extra}
      ref={ref}
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
    >
      <div className="worldHead">
        <h2>{title}</h2>
        <button aria-label={"Close " + title.toLowerCase()} onClick={close}>
          <X />
        </button>
      </div>
      {children}
    </dialog>,
    document.body,
  );
}
function Choices({ name, items, selected, pick }) {
  return (
    <div role="group" aria-label={name} className="worldChoices">
      {items.map((t) => (
        <button key={t} aria-pressed={selected === t} onClick={() => pick(t)}>
          {t}
        </button>
      ))}
    </div>
  );
}
function Switch({ title, value, change, disabled = false }) {
  return (
    <label className="worldSwitch">
      {title}
      <input
        type="checkbox"
        disabled={disabled}
        checked={value}
        onChange={(e) => change(e.target.checked)}
      />
    </label>
  );
}
function Preview({ cfg, page }) {
  const j = useJournal(),
    r = roomFor(cfg.room),
    m = moodAt(cfg, page),
    time = new Date().getHours();
  return (
    <div className="worldPreview" style={palette(cfg, page, time)}>
      <Landscape room={r || rooms[2]} />
      <Weather cfg={cfg} page={page} quiet={j.look?.reduced} preview />
      <div>
        <small>
          {m?.name || "Preview"} · {lightingAt(cfg.light, time)}
        </small>
        <strong>{r?.name || "Standard reader"}</strong>
      </div>
      {(r || m) && <p>The clock held its breath for eleven seconds.</p>}
    </div>
  );
}
export function Studio({
  books,
  initial,
  inReader,
  page: loc,
  session,
  progress,
  close,
  apply,
}) {
  const j = useJournal(),
    audio = useAudioLibrary();
  const [book, choose] = useState(initial.book),
    [tab, pick] = useState(initial.tab || "Scenes");
  const [cfg, set] = useState(() => ({
    ...forBook(j, initial.book?.id),
    ...(initial.room ? { room: initial.room } : {}),
  }));
  const [listening, listen] = useState(false),
    [info, say] = useState("");
  const old = useRef(currentLayers()),
    body = useRef();
  const missing = Object.keys(
    cfg.mix === "custom"
      ? cfg.layers || {}
      : j.mixtures?.find((m) => m.id === cfg.mix)?.layers || {},
  ).filter(
    (k) =>
      k.startsWith("file-") && !audio.files.some((f) => "file-" + f.id === k),
  );
  const page = loc || book?.page || 1,
    unit = book?.format === "EPUB" ? "Section" : "Page";
  const world = roomFor(cfg.room),
    current = moodAt(cfg, page),
    pinned = cfg.pins[page];
  const soundKeys = mixFor(cfg, page, j),
    soundOk = !!Object.keys(soundKeys).length;
  const allowed = !world || unlocked(world, j.growth);
  const pair = progress.worlds.find((v) => v.id === cfg.room);
  function modify(p) {
    const next = { ...cfg, ...p };
    set(next);
    say("");
    if (
      listening &&
      ["room", "mood", "pins", "mix"].some((k) => Object.hasOwn(p, k))
    ) {
      if (!next.room || unlocked(roomFor(next.room), j.growth))
        setLayers(mixFor(next, page, j));
      else {
        setLayers(old.current);
        listen(false);
      }
    }
  }
  function selectTab(t) {
    if (t === "Mix" && allowed && listening) {
      setLayers(mixFor({ ...cfg, mood: "", pins: {} }, page, j));
      listen(true);
    } else if (tab === "Mix" && listening && allowed) setLayers(soundKeys);
    pick(t);
    body.current.scrollTop = 0;
    say("");
  }
  function dismiss() {
    if (currentLayers() !== old.current) setLayers(old.current);
    close();
  }
  function save(start) {
    if (!book || !allowed) return;
    if (!patch({ environments: { ...journal().environments, [book.id]: cfg } }))
      return say("Could not save. Check storage on this device.");
    if (!cfg.room && !cfg.mix && !cfg.mood && !pinned) {
      const previous = forBook(j, book.id);
      setLayers(
        previous.room || previous.mood || previous.mix ? {} : old.current,
      );
    }
    startSounds(
      cfg,
      page,
      start || (!!session && cfg.playlist !== forBook(j, book.id).playlist),
    );
    apply(book, cfg, start);
  }
  function pin(value) {
    const pins = { ...cfg.pins };
    if (value) pins[page] = value;
    else delete pins[page];
    modify({ pins });
  }
  const pinnedPages = Object.keys(cfg.pins);
  const changeMood = (value) => (pinned ? pin(value) : modify({ mood: value }));
  return (
    <Overlay title="Reading atmosphere" close={dismiss}>
      <div className="worldTop">
        {!inReader && books.length > 0 ? (
          <select
            aria-label="Reading book"
            value={book?.id || ""}
            onChange={(e) => {
              const x = books.find((b) => b.id === e.target.value);
              choose(x);
              set(forBook(j, x.id));
              setLayers(old.current);
              listen(false);
              pick("Scenes");
              say("");
              body.current.scrollTop = 0;
            }}
          >
            {books.map((b) => (
              <option key={b.id} value={b.id}>
                {b.title}
              </option>
            ))}
          </select>
        ) : (
          <small>
            {book
              ? book.title + " · " + unit + " " + page
              : "Add a book to save an environment"}
          </small>
        )}
        <Choices
          name="Atmosphere options"
          items={["Scenes", "Mood", "Mix", "Focus"]}
          selected={tab}
          pick={selectTab}
        />
      </div>
      <div className="worldBody" ref={body}>
        {["Scenes", "Mood"].includes(tab) && (
          <>
            <Preview cfg={cfg} page={page} />
            <div className="worldListen">
              <button
                disabled={!allowed || (!soundOk && !listening)}
                onClick={() => {
                  setLayers(listening ? old.current : soundKeys);
                  listen(!listening);
                }}
              >
                {listening ? <Pause /> : <Headphones />}
                {listening ? "Stop preview" : "Listen"}
              </button>
              <small>
                {!allowed
                  ? pair.task
                  : cfg.mix === "silent"
                    ? "Silent"
                    : Object.keys(soundKeys)
                        .map((k) =>
                          k.startsWith("file-")
                            ? audio.files.find((f) => "file-" + f.id === k)
                                ?.title || "Missing recording"
                            : k,
                        )
                        .join(" · ") || "Choose an environment"}
              </small>
            </div>
          </>
        )}
        {tab === "Scenes" && (
          <>
            <Choices
              name="Lighting"
              items={lighting}
              selected={cfg.light}
              pick={(light) => modify({ light })}
            />
            <label className="worldLevel">
              Intensity
              <input
                type="range"
                aria-label="Visual intensity"
                min="0"
                max="100"
                value={cfg.intensity}
                onChange={(e) => modify({ intensity: +e.target.value })}
              />
              {cfg.intensity}%
            </label>
            <div className="mixHead">
              <h3>Environments</h3>
              <button
                aria-pressed={!cfg.room}
                onClick={() => {
                  const pins = { ...cfg.pins };
                  delete pins[page];
                  modify({
                    room: "",
                    mood: "",
                    mix: cfg.keepSound || cfg.mix === "silent" ? cfg.mix : "",
                    pins,
                  });
                }}
              >
                Use standard
              </button>
            </div>
            <button
              aria-pressed={!!cfg.keepSound}
              onClick={() =>
                modify(
                  cfg.keepSound
                    ? { keepSound: false }
                    : {
                        keepSound: true,
                        mix: cfg.mix || "custom",
                        layers: cfg.mix
                          ? cfg.layers
                          : mixFor({ ...cfg, mood: "", pins: {} }, page, j),
                      },
                )
              }
            >
              {cfg.keepSound
                ? "Keep current mix · On"
                : "Keep current mix · Off"}
            </button>
            <div className="places">
              {rooms.map((r) => {
                const lock = !unlocked(r, j.growth),
                  goal = progress.worlds.find((x) => x.id === r.id);
                return (
                  <button
                    key={r.id}
                    aria-label={r.name}
                    aria-pressed={cfg.room === r.id}
                    onClick={() => {
                      modify({
                        room: r.id,
                        mix:
                          cfg.room === r.id ||
                          cfg.keepSound ||
                          cfg.mix === "silent"
                            ? cfg.mix
                            : "",
                      });
                      body.current.scrollTop = 0;
                    }}
                  >
                    <Landscape room={r} />
                    <span>{r.name}</span>
                    {lock ? (
                      <>
                        <Lock />
                        <small>
                          {r.task} · {Math.min(goal.amount, r.goal)} / {r.goal}
                        </small>
                      </>
                    ) : (
                      cfg.room === r.id && <Check />
                    )}
                  </button>
                );
              })}
            </div>
          </>
        )}
        {tab === "Mood" && (
          <>
            <h3>
              {pinned
                ? "Mood for " + unit.toLowerCase() + " " + page
                : "Mood for this book"}
            </h3>
            <small>
              A mood changes the lighting, movement and mix. A pin takes
              priority when you return to that {unit.toLowerCase()}.
            </small>
            <div className="moodGrid">
              {moods.map((m) => (
                <button
                  key={m.name}
                  aria-pressed={current === m}
                  onClick={() => changeMood(m.name)}
                >
                  <i style={{ background: m.tint }} />
                  {m.name}
                </button>
              ))}
            </div>
            <div className="mixHead">
              <button onClick={() => changeMood("")}>
                {pinned ? "Unpin" : "Clear mood"}
              </button>
              {!pinned && (
                <button
                  className="primary"
                  disabled={!cfg.mood || !book}
                  onClick={() => {
                    const before = forBook(j, book.id).mood;
                    modify({
                      mood: before === cfg.mood ? "" : before,
                      pins: { ...cfg.pins, [page]: cfg.mood },
                    });
                  }}
                >
                  Pin to {unit.toLowerCase()} {page}
                </button>
              )}
            </div>
            {pinnedPages.length > 0 && (
              <>
                <h3>Saved moods</h3>
                {pinnedPages.map((n) => (
                  <div className="mixHead" key={n}>
                    <span>
                      {unit} {n} · {cfg.pins[n]}
                    </span>
                    <button
                      aria-label={"Remove pin " + n}
                      onClick={() => {
                        const pins = { ...cfg.pins };
                        delete pins[n];
                        modify({ pins });
                      }}
                    >
                      <Trash2 />
                    </button>
                  </div>
                ))}
              </>
            )}
          </>
        )}
        {tab === "Mix" && (
          <>
            <label>
              Mix for this book
              <select
                disabled={!allowed}
                value={cfg.mix}
                onChange={(e) => {
                  modify({ mix: e.target.value });
                  if (allowed) {
                    setLayers(
                      mixFor(
                        { ...cfg, mix: e.target.value, mood: "", pins: {} },
                        page,
                        j,
                      ),
                    );
                    listen(true);
                  }
                }}
              >
                <option value="">Environment sounds</option>
                {cfg.layers && <option value="custom">Custom book mix</option>}
                <option value="silent">Silent ambience</option>
                {j.mixtures?.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name}
                  </option>
                ))}
              </select>
            </label>
            <small>
              Adjust the base mix for this book. Save a name to reuse it
              elsewhere. Mood sounds blend in when you read.
            </small>
            <Mixer
              {...audio}
              onEdit={(layers) => {
                set({
                  ...cfg,
                  layers,
                  mix: Object.keys(layers).length ? "custom" : "silent",
                });
                listen(true);
                say("");
              }}
              onSave={(mix, deleted) => {
                if (deleted && cfg.mix !== deleted) return;
                set({ ...cfg, mix });
                listen(true);
                say(deleted ? "Mix deleted" : "Mix selected for this book");
              }}
            />
            {missing.length > 0 && (
              <small role="alert">
                A recording is missing. Add it again and update the mix.
              </small>
            )}
            {audio.info && <small>{audio.info}</small>}
          </>
        )}
        {tab === "Focus" && (
          <>
            <h3>Reading ritual</h3>
            <div className="pair">
              <label>
                Duration
                <select
                  value={cfg.duration}
                  onChange={(e) => modify({ duration: +e.target.value })}
                >
                  {[0, 1, 5, 10, 15, 20, 25, 30, 45, 60, 90, 120].map((n) => (
                    <option key={n} value={n}>
                      {n ? n + " min" : "Open ended"}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Playlist
                <select
                  value={cfg.playlist}
                  onChange={(e) => modify({ playlist: e.target.value })}
                >
                  <option value="">Keep current</option>
                  <option value="all">All songs</option>
                  {j.lists.map((l) => (
                    <option key={l.id} value={l.id}>
                      {l.name}
                    </option>
                  ))}
                </select>
              </label>
            </div>
            <label>
              Reading objective
              <input
                placeholder="Notice how tension builds"
                maxLength={140}
                value={cfg.objective}
                onChange={(e) => modify({ objective: e.target.value })}
              />
            </label>
            <label>
              Technique to observe
              <select
                value={cfg.technique}
                onChange={(e) => modify({ technique: e.target.value })}
              >
                <option value="">Read freely</option>
                {categories.map((k) => (
                  <option key={k}>{k}</option>
                ))}
              </select>
            </label>
            <small>
              The timer counts visible reading time. A quiet check mark shows
              when you reach the target. Finish whenever you’re ready.
            </small>
            <h3>Reading controls</h3>
            <Switch
              title="Auto-hide controls during focus"
              value={cfg.autoHide}
              change={(autoHide) => modify({ autoHide })}
            />
            <Switch
              title="Keep screen awake"
              value={cfg.wake}
              disabled={!navigator.wakeLock}
              change={(wake) => modify({ wake })}
            />
            {!navigator.wakeLock && (
              <small>Screen wake lock is unavailable in this browser.</small>
            )}
            <Switch
              title="Page-turn sound"
              value={cfg.turn}
              change={(turn) => modify({ turn })}
            />
            <Switch
              title="Reading ruler"
              value={!!cfg.ruler}
              change={(on) => modify({ ruler: on ? 48 : 0 })}
            />
            {!!cfg.ruler && (
              <label className="worldLevel">
                Position
                <input
                  type="range"
                  min="10"
                  max="90"
                  value={cfg.ruler}
                  onChange={(e) => modify({ ruler: +e.target.value })}
                />
                {cfg.ruler}%
              </label>
            )}
            <label>
              Performance
              <select
                value={cfg.mode}
                onChange={(e) => modify({ mode: e.target.value })}
              >
                {modes.map((m) => (
                  <option key={m}>{m}</option>
                ))}
              </select>
            </label>
            <small>
              Balanced targets 30 fps. Cinematic targets 60 fps. Battery saver
              uses a still background. Reduced motion also turns off page
              transitions.
            </small>
          </>
        )}
      </div>
      {info && <small role="status">{info}</small>}
      {!allowed && tab !== "Scenes" && (
        <small>Choose an unlocked scene to continue.</small>
      )}
      <div className="worldFoot">
        <button disabled={!book || !allowed} onClick={() => save(false)}>
          Apply to book
        </button>
        {!session && (
          <button
            className="primary"
            disabled={!allowed || !book?.total}
            onClick={() => save(true)}
          >
            <Timer />
            Start focus
          </button>
        )}
      </div>
    </Overlay>
  );
}
export function useAwake(enabled) {
  useEffect(() => {
    if (!enabled || !navigator.wakeLock) return;
    let lock,
      cancel = false;
    async function acquire() {
      if (cancel || document.hidden || (lock && !lock.released)) return;
      try {
        const l = await navigator.wakeLock.request("screen");
        if (cancel) l.release();
        else lock = l;
      } catch {
        if (!cancel) toast("Screen wake lock unavailable");
      }
    }
    acquire();
    document.addEventListener("visibilitychange", acquire);
    return () => {
      cancel = true;
      document.removeEventListener("visibilitychange", acquire);
      lock?.release().catch(() => {});
    };
  }, [enabled]);
}
const seconds = (r) => Object.values(r.days).reduce((a, b) => a + b, 0);
const time = (s) =>
  Math.floor(s / 60) + ":" + String(Math.floor(s % 60)).padStart(2, "0");
export function snapshotSession(book, cfg, xp, page) {
  return {
    book,
    cfg,
    xp,
    start: seconds(getRhythm()),
    seen: new Set([page || book.page || 1]),
    old: journal().marks.map((m) => m.id),
  };
}
export function TimerStrip({ session, close, enabled }) {
  const rhythm = useRhythm();
  const [extra, setExtra] = useState(0);
  useEffect(() => {
    let start = Date.now();
    function reset() {
      start = Date.now();
      setExtra(0);
    }
    reset();
    if (!enabled) return;
    const t = setInterval(() => {
      if (!document.hidden)
        setExtra(Math.min(4, Math.floor((Date.now() - start) / 1000)));
    }, 500);
    document.addEventListener("visibilitychange", reset);
    return () => {
      clearInterval(t);
      document.removeEventListener("visibilitychange", reset);
    };
  }, [rhythm, enabled]);
  const elapsed = Math.max(0, seconds(rhythm) - session.start) + extra;
  const total = session.cfg.duration * 60,
    done = !!total && elapsed >= total;
  return (
    <div className="timerStrip">
      <button onClick={close} aria-label="End session">
        {done ? <CheckCircle2 /> : <Timer />}
        {time(total && !done ? total - elapsed : elapsed)} · End
      </button>
    </div>
  );
}
export function PaperSession({ session, close }) {
  const { book, cfg } = session;
  const [page, change] = useState(book.page || 0);
  const [pause, hold] = useState(false);
  const timing = !useMusicOpen() && !pause;
  useReadingClock(timing);
  useAwake(cfg.wake);
  return (
    <Overlay title="Focus session" close={() => close()}>
      <div className="worldBody">
        <Preview cfg={cfg} page={book.page || 1} />
        <h3>{book.title}</h3>
        <p>{cfg.objective || cfg.technique || "Read at your own pace."}</p>
        <TimerStrip
          session={session}
          enabled={timing}
          close={() => close(+page)}
        />
        <div className="mixHead">
          <button onClick={() => hold(!pause)}>
            {pause ? "Resume timer" : "Pause timer"}
          </button>
          <MusicButton book={book} />
        </div>
        <label>
          Last page read
          <input
            type="number"
            min={0}
            max={book.total}
            value={page}
            onChange={(e) => change(e.target.value)}
          />
        </label>
        <small>Keep Folio visible while you read your own copy.</small>
      </div>
      <div className="worldFoot">
        <button
          className="primary"
          disabled={!Number.isInteger(+page) || +page < 0 || +page > book.total}
          onClick={() => close(+page)}
        >
          Save and finish
        </button>
      </div>
    </Overlay>
  );
}
export function Recap({ session, progress, close }) {
  const { book, cfg } = session,
    j = useJournal(),
    r = useRhythm(),
    elapsed = Math.max(0, seconds(r) - session.start);
  const fresh = j.marks.filter(
    (m) =>
      m.book === book.id && m.kind === "Study" && !session.old.includes(m.id),
  );
  const tags = new Set(fresh.map((m) => m.color));
  const pageLabel =
    book.format === "EPUB"
      ? "Sections visited"
      : book.fileId
        ? "Pages visited"
        : "Pages advanced";
  const count = book.fileId ? session.seen.size : session.advanced || 0;
  return (
    <Overlay title="Session complete" close={close} extra="focusSummary">
      <div className="worldBody">
        <Preview cfg={cfg} page={book.page || 1} />
        <h3>{book.title}</h3>
        <div className="summaryTiles">
          {[
            [time(elapsed), "Time · min:sec"],
            [count, pageLabel],
            [fresh.length, "Studies"],
            [tags.size, "Techniques"],
            ["+" + Math.max(0, progress.xp - session.xp), "XP earned"],
            [progress.reading.current, "Day streak"],
          ].map(([n, t]) => (
            <div key={t}>
              <b>{n}</b>
              <small>{t}</small>
            </div>
          ))}
        </div>
        {cfg.duration > 0 && (
          <small>
            {elapsed >= cfg.duration * 60
              ? "Reading target reached"
              : Math.floor(elapsed / 60) + " of " + cfg.duration + " minutes"}
          </small>
        )}
        {cfg.objective && <p>{cfg.objective}</p>}
        <p>
          {cfg.technique
            ? "How did the author use " +
              cfg.technique.toLowerCase() +
              " in this session?"
            : "Which detail would you carry into your own writing?"}
        </p>
      </div>
      <div className="worldFoot">
        <button className="primary" onClick={close}>
          Back to library
        </button>
      </div>
    </Overlay>
  );
}
