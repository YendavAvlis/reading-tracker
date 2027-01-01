import { Explore, Metadata } from "./Explore";
import { Recovery } from "./Craft";
import { twins } from "./insights.mjs";
import { scope } from "./journal";
import { restoreJson } from "./Archive";
import { Door, Studio, PaperSession, Recap, snapshotSession } from "./Worlds";
import { forBook } from "./worlds.mjs";
import { startSounds, pauseSongs } from "./Music";
import { setLayers } from "./sound";
import { Celebrations, FeedbackSettings } from "./Celebrate";
import { preferences } from "./journeyPlus.mjs";
import { Music, MusicButton } from "./Music";
import {
  useEntrance,
  enter,
  Rhythm,
  Goals,
  toast,
  Toasts,
  getRhythm,
  validRhythm,
} from "./Rhythm";
import Install from "./Install";
import Reader from "./Reader";
import { storeFile, removeFile, unit, accept, issue, openBook } from "./books";
import React, { useState, useEffect } from "react";
import { createRoot } from "react-dom/client";
import {
  BookOpen,
  Library,
  NotebookPen,
  Feather,
  Settings,
  Search,
  Plus,
  X,
  Bookmark,
  PenLine,
  Download,
  Upload,
  Trash2,
  Check,
} from "lucide-react";
import "@fontsource/dm-sans/latin-400.css";
import "@fontsource/dm-sans/latin-600.css";
import "@fontsource/lora/latin-500.css";
import { Cover, Panorama } from "./art";
import "./style.css";
import "./extras.css";
import { Craft } from "./Craft";
import "./craft.css";
import { Lab } from "./Study";
import { Journey, useProgress } from "./Journey";
import { Archive } from "./Archive";
import { journal, patch, useJournal, validExtra } from "./journal";
import { day } from "./Rhythm";
import { blankWork, prompts } from "./craft.mjs";
import { Details, coverOf, shelves } from "./Library";

import "./experience.css";
import "./worlds.css";
const key = "folio-v1:" + new URL(".", location.href).pathname;
const genres = ["Fantasy", "Science fiction", "Science fantasy", "Other"];
const tabs = ["All books", "Reading", "Wishlist", "Finished"];
const skills = {
  "Action & combat":
    "Give a character a goal, a physical obstacle and a choice with a cost.",
  Worldbuilding:
    "Show a rule of your world through the price someone pays for breaking it.",
  Dialogue:
    "Write a conversation where both speakers want the same thing but neither can say it.",
  Pacing:
    "Build tension in three sentences. Slow down the instant before the danger arrives.",
  Character: "Reveal a fear through a small choice without naming the feeling.",
  Description:
    "Describe a familiar place through the senses of someone who has never been there.",
  "Science & magic":
    "Show a power failing at the worst moment. Let the failure reveal its limit.",
  Voice:
    "Tell the same discovery first as a scientist and then as a frightened witness.",
  Foreshadowing:
    "Plant an ordinary detail that will change meaning after a later revelation.",
};
const tags = Object.keys(skills);
const demo = {
  books: [
    ["The Hobbit", "J.R.R. Tolkien", 127, 310, 0, 1],
    ["Dune", "Frank Herbert", 92, 688, 1, 1],
    ["Project Hail Mary", "Andy Weir", 0, 496, 2, 2],
    ["Mistborn", "Brandon Sanderson", 0, 541, 3, 2],
    ["A Wizard of Earthsea", "Ursula K. Le Guin", 205, 205, 4, 3],
  ].map(([title, author, page, total, art, status]) => ({
    id: "s" + art,
    title,
    author,
    page,
    total,
    art,
    status,
    genre: genres[+(art === 1 || art === 2)],
    sample: true,
  })),
  notes: [],
};
function valid(d) {
  return (
    d &&
    Array.isArray(d.books) &&
    Array.isArray(d.notes) &&
    d.books.every(
      (b) =>
        b &&
        typeof b.id === "string" &&
        (b.anchor == null ||
          (Number.isInteger(b.anchor.index) &&
            Number.isFinite(b.anchor.ratio))) &&
        (b.offset == null || Number.isFinite(b.offset)) &&
        b.fileId !== "recovery-v4" &&
        b.coverId !== "recovery-v4" &&
        ["series", "isbn"].every(
          (k) => b[k] == null || typeof b[k] === "string",
        ) &&
        ["year", "order"].every(
          (k) => b[k] == null || ["string", "number"].includes(typeof b[k]),
        ) &&
        (!b.fileId ||
          (typeof b.fileId === "string" &&
            ["PDF", "EPUB"].includes(b.format) &&
            typeof b.filename === "string")) &&
        typeof b.title === "string" &&
        b.title.trim() &&
        typeof b.author === "string" &&
        ["coverId", "review", "shelves", "finished"].every(
          (k) => b[k] == null || typeof b[k] === "string",
        ) &&
        (b.rating == null ||
          (Number.isInteger(b.rating) && b.rating >= 0 && b.rating <= 5)) &&
        genres.includes(b.genre) &&
        [1, 2, 3].includes(b.status) &&
        [0, 1, 2, 3, 4].includes(b.art) &&
        Number.isInteger(b.page) &&
        Number.isInteger(b.total) &&
        (b.total > 0 || (b.total === 0 && b.status === 2 && !b.fileId)) &&
        b.page >= 0 &&
        b.page <= b.total,
    ) &&
    new Set(d.books.map((b) => b.id)).size === d.books.length &&
    d.notes.every(
      (n) =>
        n &&
        tags.includes(n.tag) &&
        ["id", "book", "loc", "quote", "idea", "draft"].every(
          (k) => typeof n[k] === "string",
        ) &&
        d.books.some((b) => b.id === n.book),
    )
  );
}
function start() {
  try {
    let d = JSON.parse(localStorage.getItem(key));
    if (!d) return demo;
    if (valid(d)) return d;
  } catch {}
  alert("Could not load your data. Check browser storage before saving.");
  return demo;
}
const pct = (b) =>
  b.format === "EPUB" && b.status === 1
    ? Math.max(
        0,
        Math.min(
          99,
          Math.floor((100 * (b.page - 1 + (b.offset || 0))) / b.total),
        ),
      )
    : Math.floor((b.page / b.total) * 100);
function Progress({ b }) {
  if (!b.total) return <small>Page count unknown</small>;
  return (
    <>
      <div className="row stat">
        <span>
          {unit(b)} {b.page} of {b.total}
        </span>
        <strong>{pct(b)}%</strong>
      </div>
      <div className="bar">
        <div style={{ width: pct(b) + "%" }} />
      </div>
    </>
  );
}
function Sheet({ children, title, close }) {
  useEffect(() => {
    let d = document.querySelector("dialog");
    d.showModal();
    enter(d);
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = "";
    };
  }, []);
  return (
    <dialog
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
      onClick={(e) => e.target === e.currentTarget && close()}
    >
      <section>
        <div className="row">
          <h2>{title}</h2>
          <button aria-label="Close" onClick={close}>
            <X />
          </button>
        </div>
        {children}
      </section>
    </dialog>
  );
}
function Select({ label, value, set, list }) {
  return (
    <label>
      {label}
      <select value={value} onChange={(e) => set(e.target.value)}>
        {list.map((x) => (
          <option key={x}>{x}</option>
        ))}
      </select>
    </label>
  );
}
function App() {
  const [collection, pickShelf] = useState(""),
    [lab, showLab] = useState(false),
    [locked, lock] = useState(false);
  const extra = useJournal(),
    { marks } = extra,
    look = preferences(extra);
  const [data, update] = useState(start),
    { books, notes } = data,
    [screen, go] = useState(0),
    [tab, filter] = useState(0),
    [q, query] = useState(""),
    [modal, show] = useState(""),
    [b, book] = useState({}),
    [n, note] = useState({}),
    [tag, choose] = useState(tags[0]),
    [by, sort] = useState("All techniques"),
    [offline, ready] = useState(false);
  useEffect(() => {
    if (!("serviceWorker" in navigator)) return;
    const existing = !!navigator.serviceWorker.controller;
    const refresh = () => {
      if (existing && !document.querySelector("dialog, .musicButton.sounding"))
        location.reload();
    };
    navigator.serviceWorker.addEventListener("controllerchange", refresh);
    navigator.serviceWorker
      .register("./sw.js")
      .then(() => navigator.serviceWorker.ready)
      .then(() => ready(true))
      .catch(() => {});
    return () =>
      navigator.serviceWorker.removeEventListener("controllerchange", refresh);
  }, []);
  const revision = 0;
  const progress = useProgress(books, notes, revision);
  const [starter, begin] = useState(null);
  const [pending, attach] = useState(null),
    [importing, working] = useState(false),
    [problem, warn] = useState("");
  const session = React.useRef(0);
  function dismiss() {
    session.current++;
    working(false);
    attach(null);
    warn("");
    show("");
  }
  async function inspect(file) {
    if (!file) return;
    const token = ++session.current;
    working(true);
    warn("");
    let doc;
    try {
      doc = await openBook(file);
      if (session.current !== token) return;
      const preview = await coverOf(doc).catch(() => undefined);
      if (session.current !== token) return;
      const fallback = file.name.replace(/\.(pdf|epub)$/i, "");
      const author = String(doc.author || "").trim(),
        title = String(doc.title || "").trim();
      book({
        ...b,
        title:
          (pending && !b.id ? "" : b.title) || title.slice(0, 180) || fallback,
        author: (pending && !b.id ? "" : b.author) || author,
        format: doc.format,
        preview,
        coverId: undefined,
        styled: false,
        filename: file.name,
        total: doc.total,
        page: b.status === 3 ? doc.total : Math.min(+b.page, doc.total),
        offset: 0,
      });
      attach(file);
    } catch (e) {
      if (session.current === token) warn(issue(e));
    } finally {
      doc?.close?.();
      if (session.current === token) working(false);
    }
  }
  const [reading, read] = useState(null);
  const [picker, configure] = useState(null),
    [ritual, focusOn] = useState(null),
    [recap, report] = useState(null);
  const allSeconds = () =>
    Object.values(getRhythm().days).reduce((a, b) => a + b, 0);
  const resumeKey = "folio-session:" + scope;
  const [previous, setPrevious] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem(resumeKey));
    } catch {
      return null;
    }
  });
  const prior = books.find((x) => x.id === previous?.id);
  function clearSession() {
    localStorage.removeItem(resumeKey);
    setPrevious(null);
  }
  function checkpoint(r) {
    if (!r) return;
    try {
      localStorage.setItem(
        resumeKey,
        JSON.stringify({
          ...r,
          elapsed: Math.max(0, allSeconds() - r.start),
          book: undefined,
          id: r.book.id,
          seen: [...r.seen],
        }),
      );
    } catch {
      toast("Could not save the focus timer", "error");
    }
  }
  useEffect(() => {
    if (ritual) checkpoint(ritual);
  }, [ritual, getRhythm()]);
  function resume() {
    if (!prior) return;
    const r = {
      ...previous,
      start: allSeconds() - (previous.elapsed || 0),
      book: prior,
      seen: new Set(previous.seen),
    };
    focusOn(r);
    setPrevious(null);
    if (prior.fileId) launch(prior);
    else startSounds(r.cfg, prior.page || 1);
  }
  function setup(x, room, page, tab) {
    show("");
    configure({ book: x, room, page, tab });
  }
  function applyWorld(x, cfg, start) {
    const page = picker.page || x.page || 1;
    configure(null);
    if (start) {
      if (prior && !confirm("Replace the unfinished focus session?")) return;
      clearSession();
      focusOn(snapshotSession(x, cfg, progress.xp, page));
      if (x.fileId && !reading) read(x);
    } else {
      if (ritual) focusOn({ ...ritual, cfg });
      toast("Atmosphere saved for " + x.title);
    }
  }
  function endRitual(last) {
    if (!ritual) return;
    const { book: x, cfg } = ritual;
    if (!x.fileId && Number.isInteger(last) && last >= 0 && last <= x.total) {
      ritual.advanced = Math.max(0, last - x.page);
      if (last !== x.page)
        put({ ...x, page: last, status: last === x.total ? 3 : 1 });
    }
    if (cfg.playlist) pauseSongs();
    if (cfg.room || cfg.mix || cfg.mood || Object.keys(cfg.pins).length)
      setLayers({});
    clearSession();
    report(ritual);
    focusOn(null);
  }

  const [target, portal] = useState(null);
  React.useLayoutEffect(() => {
    portal(document.querySelector("dialog"));
  }, [modal, reading]);
  const main = React.useRef(null);
  useEntrance(main, [screen]);

  function launch(x, destination) {
    showLab(false);
    show("");
    startSounds(forBook(journal(), x.id), destination?.page || x.page || 1);
    read(
      destination
        ? {
            ...x,
            page: destination.page,
            destination,
            origin: {
              page: x.page || 1,
              offset: x.offset || 0,
              anchor: x.anchor,
            },
          }
        : x,
    );
  }
  const active = React.useRef(null);
  function remember(page, offset, finished = false, anchor) {
    if (ritual && !ritual.seen.has(page)) {
      ritual.seen.add(page);
      checkpoint(ritual);
    }
    const original = active.current || reading;
    const moveOnly =
      active.current && active.current.page === page && !finished;
    if (!original) return;
    const x = {
      ...original,
      destination: undefined,
      anchor,
      finished: finished && !original.finished ? day() : original.finished,
      page,
      offset,
      status: finished ? 3 : original.status === 3 ? 3 : 1,
    };
    active.current = x;
    const d = { ...data, books: [x, ...books.filter((z) => z.id !== x.id)] };
    try {
      localStorage.setItem(key, JSON.stringify(d));
      if (!moveOnly) update(d);
    } catch {
      if (!original.warned) {
        active.current.warned = true;
        toast("Could not save your place. Check browser storage.", "error");
      }
    }
  }
  function leave() {
    if (!ritual) {
      const cfg = forBook(journal(), reading.id);
      if (cfg.room || cfg.mood || cfg.mix || Object.keys(cfg.pins).length)
        setLayers({});
    }
    endRitual();
    const latest = active.current;
    if (!ritual && latest && !latest.warned)
      toast(
        latest.status === 3 && reading.status !== 3
          ? "Book finished!"
          : "Place saved · " + unit(latest) + " " + latest.page,
        latest.status === 3 ? "win" : "ok",
      );
    if (latest && !latest.warned)
      update((prev) => ({
        ...prev,
        books: [latest, ...prev.books.filter((x) => x.id !== latest.id)],
      }));
    read(null);
    active.current = null;
  }
  function savedMessage(d) {
    if (modal === "settings") return "Backup restored";
    if (d.books.length > books.length) return "Book added";
    if (d.books.length < books.length)
      return modal === "detail" ? "Book removed" : "Sample books removed";
    if (d.notes.length < notes.length) return "Note deleted";
    if (modal === "practice") return "Practice saved";
    if (modal === "note") return "Note saved";
    if (modal === "book") return "Book updated";
    return d.books[0]?.status === 3 ? "Book finished!" : "Progress saved";
  }
  function save(d) {
    try {
      if (modal !== "settings")
        d.books = d.books.map((x) =>
          x.status === 3
            ? {
                ...x,
                finished:
                  x.finished ||
                  (books.find((z) => z.id === x.id)?.status !== 3
                    ? day()
                    : undefined),
              }
            : { ...x, finished: undefined },
        );
      if (!valid(d)) throw Error();

      localStorage.setItem(key, JSON.stringify(d));
      update(d);
      for (const old of books)
        if (old.fileId && !d.books.some((x) => x.fileId === old.fileId))
          removeFile(old.fileId).catch(() =>
            toast("Unable to clear a saved copy.", "error"),
          );
      for (const old of books) {
        if (old.coverId && !d.books.some((b) => b.coverId === old.coverId))
          removeFile(old.coverId).catch(() => {});
        if (old.fileId && !d.books.some((b) => b.fileId === old.fileId))
          removeFile("thumb-" + old.fileId).catch(() => {});
      }
      const ids = new Set(d.books.map((b) => b.id));
      if (books.some((x) => !ids.has(x.id)))
        patch({
          atlas: (journal().atlas || []).filter((c) => ids.has(c.book)),
          marks: journal().marks.filter((m) => ids.has(m.book)),
          links: Object.fromEntries(
            Object.entries(journal().links).filter(([id]) => ids.has(id)),
          ),
        });
      const msg = savedMessage(d);
      dismiss();
      toast(msg, msg === "Book finished!" ? "win" : "ok");
      return true;
    } catch {
      alert(
        "Storage is full or blocked. Export a backup and free space before saving.",
      );
      return false;
    }
  }
  function nav(i) {
    begin(null);
    go(i);
    pickShelf("");
    filter(0);
    query("");
    sort("All techniques");
    window.scrollTo(0, 0);
  }
  function put(x) {
    if (save({ ...data, books: [x, ...books.filter((t) => t.id !== x.id)] }))
      nav(0);
  }
  function edit(x) {
    dismiss();
    book(
      x || {
        id: "",
        title: "",
        author: "",
        art: 0,
        total: "",
        page: 0,
        status: 1,
        genre: genres[0],
      },
    );
    show("book");
  }
  const current = books.find((x) => x.status === 1);
  function act(action, skill) {
    dismiss();
    const x = current || books[0];
    if (action === "world") {
      setup(x, skill);
      return;
    }
    if (action === "review") {
      nav(2);
      const saved = (journal().work || []).filter(
        (w) => w.kind === "Exercise" && w.body.trim(),
      );
      const date = (w) =>
        progress.growth.awards["exercise:e" + w.id]?.[0] || "";
      saved.sort(
        (a, b) => date(a).localeCompare(date(b)) || a.updated - b.updated,
      );
      if (saved.length) begin(saved[0]);
      return;
    }
    if (action === "card") {
      const item = blankWork("Exercise");
      item.title = skill.name;
      item.prompt = skill.prompt;
      nav(2);
      begin(item);
      return;
    }
    if (action === "read") {
      if (x?.fileId) launch(x);
      else show("goals");
      return;
    }
    if (action === "word") {
      if (!x) return edit();
      book(x);
      show("word");
      return;
    }
    if (action === "note" || action === "analyse") {
      if (!x) return edit();
      write(
        x,
        null,
        false,
        skill === "Character development" ? "Character" : skill,
      );
      return;
    }
    const application = action === "apply" || action === "revise";
    const w =
      application &&
      action === "revise" &&
      (journal().work || []).find(
        (w) =>
          w.kind === "Application" &&
          w.tag === skill &&
          ["Applied", "Revised"].includes(w.stage),
      );
    const item = w
      ? { ...w }
      : blankWork(application ? "Application" : "Exercise");
    if (!w) {
      item.tag = skill;
      item.title = skill + (application ? "" : " practice");
      if (!application) item.prompt = prompts[skill];
    }
    if (application) item.stage = action === "revise" ? "Revised" : "Applied";
    nav(2);
    begin(item);
  }
  function write(x, z, practice = false, initialTag = tags[0]) {
    if (!x && !z) {
      edit();
      return;
    }
    note(
      z || {
        id: "",
        book: x.id,
        loc: x.page ? (x.format === "EPUB" ? "Section " : "p. ") + x.page : "",
        tag: practice ? tag : initialTag,
        quote: "",
        idea: "",
        draft: "",
      },
    );
    show(practice ? "practice" : "note");
  }
  const sample = books.some((x) => x.sample);
  function clean() {
    if (
      !confirm(
        "Remove sample books and any notes you added to them? Your own books will stay.",
      )
    )
      return;
    let keep = books.filter((x) => !x.sample);
    save({
      books: keep,
      notes: notes.filter((z) => keep.some((x) => x.id === z.book)),
    });
    nav(0);
  }
  const matches = (s) => s.toLowerCase().includes(q.trim().toLowerCase());
  const collections = [...new Set(books.flatMap(shelves))].sort();
  const shelf = books.filter(
    (x) =>
      (!tab || tab === x.status) &&
      (!collections.includes(collection) || shelves(x).includes(collection)) &&
      matches(
        x.title + " " + x.author + " " + x.genre + " " + (x.shelves || ""),
      ),
  );
  const annotations = notes.filter(
    (z) =>
      (by === "All techniques" || by === z.tag) &&
      matches(
        [
          books.find((x) => x.id === z.book)?.title,
          z.tag,
          z.loc,
          z.idea,
          z.quote,
          z.draft,
        ].join(" "),
      ),
  );
  const search = (
    <label className="search">
      <Search />
      <input
        type="search"
        aria-label="Search"
        placeholder={screen ? "Search notes" : "Search books"}
        value={q}
        onChange={(e) => query(e.target.value)}
      />
    </label>
  );
  function field(
    o,
    set,
    k,
    label,
    placeholder = "",
    type = "text",
    props = {},
  ) {
    let Input = type === "area" ? "textarea" : "input";
    return (
      <label>
        {label}
        <Input
          type={type}
          placeholder={placeholder}
          value={o[k]}
          onChange={(e) => set({ ...o, [k]: e.target.value })}
          {...props}
        />
      </label>
    );
  }
  function draft() {
    return (
      <>
        {field(
          n,
          note,
          "draft",
          "My writing practice",
          "Try the technique in your own scene…",
          "area",
          { rows: 6 },
        )}
      </>
    );
  }
  function noteList(list) {
    return list.map((z) => (
      <button className="entry" key={z.id} onClick={() => write(null, z)}>
        <small>
          {z.tag} · {books.find((x) => x.id === z.book).title} {z.loc}
        </small>
        {z.quote && <blockquote>“{z.quote}”</blockquote>}
        {z.idea && <p>{z.idea}</p>}
        {z.draft && (
          <p>
            <b>My practice</b>
            <br />
            {z.draft}
          </p>
        )}
      </button>
    ));
  }
  return (
    <>
      <header>
        <div className="wrap row">
          <button className="brand" onClick={() => nav(0)}>
            <BookOpen />
            Folio
          </button>
          <nav>
            {[Library, NotebookPen, Feather].map((Icon, i) => (
              <button
                key={i}
                className={i === screen ? "active" : ""}
                onClick={() => nav(i)}
              >
                <Icon />
                {["Library", "Notebook", "Practice"][i]}
              </button>
            ))}
          </nav>
          <div className="actions">
            <MusicButton />
            <button aria-label="Settings" onClick={() => show("settings")}>
              <Settings />
            </button>
            <button className="primary" onClick={() => edit()}>
              <Plus />
              Add book
            </button>
          </div>
        </div>
      </header>
      <main className="wrap" ref={main}>
        {screen === 0 ? (
          <>
            <Recovery books={books} notes={notes} />
            {prior && !ritual && (
              <div className="folioCard">
                <b>Unfinished focus · {prior.title}</b>
                <small>
                  {Math.floor(previous.elapsed / 60)} min recorded ·{" "}
                  {previous.cfg.objective ||
                    previous.cfg.technique ||
                    prior.title}
                </small>
                <div className="folioFlex">
                  <button onClick={resume}>Resume focus</button>
                  <button onClick={clearSession}>Dismiss</button>
                </div>
              </div>
            )}
            <Install openSettings={() => show("settings")} />
            {current ? (
              <article>
                <Panorama />
                <div className="hero">
                  <div className="eyebrow">
                    <Bookmark fill="currentColor" />
                    Currently reading
                  </div>
                  <h1>{current.title}</h1>
                  <div className="by">{current.author}</div>
                  <Progress b={current} />
                  <div className="actions">
                    <button
                      className="paper"
                      onClick={() => {
                        if (current.fileId) return launch(current);
                        book(current);
                        show("progress");
                      }}
                    >
                      <BookOpen />
                      {current.fileId ? "Read book" : "Update progress"}
                    </button>
                    <button className="glass" onClick={() => write(current)}>
                      <PenLine />
                      Add note
                    </button>
                  </div>
                </div>
              </article>
            ) : (
              <article>
                <Panorama />
                <div className="hero">
                  <h1>
                    {books.length ? "Your next chapter" : "Start your shelf"}
                  </h1>
                  <p>
                    {books.length
                      ? "Choose a book below to start reading."
                      : "Track your reading and collect ideas for your own story."}
                  </p>
                  <button className="paper" onClick={() => edit()}>
                    <Plus />
                    Add a book
                  </button>
                </div>
              </article>
            )}
            <Door
              book={current || books[0]}
              open={() => setup(current || books[0])}
            />
            <Explore
              books={books}
              selected={current}
              open={(x) => {
                book(x);
                show("detail");
              }}
            />
            <Rhythm run={progress.reading.current} open={() => show("goals")} />
            <Journey
              key={revision}
              current={current}
              p={progress}
              open={() => show("journey")}
            />

            <div className="row heading">
              <h2>My bookshelf</h2>
              {search}
            </div>
            <div className="tabs">
              {tabs.map((t, i) => (
                <button
                  key={i}
                  className={tab === i ? "selected" : ""}
                  onClick={() => filter(i)}
                >
                  {t}{" "}
                  <span>
                    {i
                      ? books.filter((x) => x.status === i).length
                      : books.length}
                  </span>
                </button>
              ))}
            </div>
            {!!collections.length && (
              <div className="collections">
                <button
                  aria-pressed={!collections.includes(collection)}
                  onClick={() => pickShelf("")}
                >
                  All shelves
                </button>
                {collections.map((c) => (
                  <button
                    key={c}
                    aria-pressed={collection === c}
                    onClick={() => pickShelf(c)}
                  >
                    {c}
                  </button>
                ))}
              </div>
            )}
            {sample && (
              <div className="demo">
                Sample books included{" "}
                <button onClick={clean}>Remove samples</button>
              </div>
            )}
            <div className="shelf" data-shelf={look.shelf}>
              {shelf.map((x) => (
                <button
                  className="tile"
                  key={x.id}
                  onClick={() => {
                    book(x);
                    show("detail");
                  }}
                >
                  <Cover b={x} />
                  <b>{x.title}</b>
                  <small>{x.author}</small>
                  {!!x.rating && (
                    <small className="rating">{"★".repeat(x.rating)}</small>
                  )}
                  <small className="status">
                    {x.format && x.format + " · "}
                    {tabs[x.status]}
                    {x.status === 1 ? " · " + pct(x) + "%" : ""}
                  </small>
                </button>
              ))}
            </div>
            {!shelf.length && (
              <p>
                {q
                  ? "No books match your search."
                  : "No books on this shelf yet."}
              </p>
            )}
          </>
        ) : screen === 1 ? (
          <>
            <div className="row heading">
              <h2>Notebook</h2>
              <button
                className="primary"
                onClick={() => write(current || books[0])}
              >
                <Plus />
                {books.length ? "Add note" : "Add book"}
              </button>
            </div>
            <button className="labLink" onClick={() => showLab(true)}>
              <Feather /> Writer’s laboratory <span>{marks.length} saved</span>
            </button>
            <div className="row filters">
              {search}
              <Select
                label=""
                list={["All techniques", ...tags]}
                value={by}
                set={sort}
              />
            </div>
            {noteList(annotations)}
            {!annotations.length && (
              <p>
                {notes.length
                  ? "No matching notes."
                  : "Save a passage, what makes it work, and how you could use it."}
              </p>
            )}
          </>
        ) : (
          <>
            <Craft starter={starter} books={books} notes={notes}>
              <p>Choose a technique and try it in a scene of your own.</p>
              <div className="tabs topics">
                {tags.map((t) => (
                  <button
                    key={t}
                    className={tag === t ? "selected" : ""}
                    onClick={() => choose(t)}
                  >
                    {t}
                  </button>
                ))}
              </div>
              <article>
                <Panorama />
                <div className="hero">
                  <div className="eyebrow">
                    <Feather />
                    {tag}
                  </div>
                  <h2>{skills[tag]}</h2>
                  <button
                    className="paper"
                    onClick={() => write(current || books[0], null, true)}
                  >
                    {books.length ? "Write a scene" : "Add a book to begin"}
                  </button>
                </div>
              </article>
              <h2>Related notes</h2>
              {noteList(notes.filter((z) => z.tag === tag))}
              {!notes.some((z) => z.tag === tag) && (
                <p>
                  Your notes and drafts for this technique will appear here.
                </p>
              )}
            </Craft>
          </>
        )}
      </main>
      <Music />
      {picker && (
        <Studio
          books={books}
          initial={picker}
          inReader={!!reading}
          page={picker.page}
          session={ritual}
          progress={progress}
          close={() => configure(null)}
          apply={applyWorld}
        />
      )}
      {ritual && !ritual.book.fileId && (
        <PaperSession session={ritual} close={endRitual} />
      )}
      {recap && (
        <Recap
          session={recap}
          progress={progress}
          close={() => {
            report(null);
            nav(0);
          }}
        />
      )}
      <Toasts target={target} />
      <Celebrations key={revision} />
      {lab && (
        <Lab books={books} launch={launch} onClose={() => showLab(false)} />
      )}
      {reading && (
        <Reader
          book={reading}
          session={ritual}
          choosing={!!picker}
          setup={(page, tab) => setup(reading, undefined, page, tab)}
          onPosition={remember}
          close={leave}
          edit={() => {
            edit(active.current || reading);
            leave();
          }}
        />
      )}
      {modal && (
        <Sheet
          key={modal}
          close={() => {
            if (!locked) dismiss();
          }}
          title={
            {
              book: b.id ? "Edit book" : "Add book",
              detail: "Book details",
              settings: "Settings",
              goals: "Reading rhythm",
              journey: "Reading journey",
              word: "Save vocabulary",
              progress: "Update progress",
              note: n.id ? "Edit note" : "Add note",
              practice: "Write a scene",
            }[modal]
          }
        >
          {modal === "journey" && (
            <Journey current={current} p={progress} act={act} />
          )}
          {modal === "word" && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const f = new FormData(e.target),
                  text = f.get("word").trim();
                if (!text) return toast("Enter a word.", "error");
                const source = books.find((x) => x.id === f.get("book"));
                const page = +f.get("page") || source.page || 1;
                if (page > source.total && source.total)
                  return toast("Check the page number.", "error");
                if (
                  journal().marks.some(
                    (m) =>
                      m.kind === "Word" &&
                      m.book === source.id &&
                      m.text.trim().toLowerCase() === text.toLowerCase(),
                  )
                )
                  return toast("Already saved for this book.", "error");
                if (
                  patch({
                    marks: [
                      {
                        id: crypto.randomUUID(),
                        kind: "Word",
                        book: source.id,
                        page,
                        offset: 0,
                        text,
                        color: 0,
                        observation: f.get("meaning"),
                        analysis: "",
                        application: "",
                      },
                      ...journal().marks,
                    ],
                  })
                ) {
                  dismiss();
                  toast("Word saved");
                }
              }}
            >
              <label>
                Book
                <select name="book" defaultValue={b.id}>
                  {books.map((x) => (
                    <option key={x.id} value={x.id}>
                      {x.title}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Vocabulary word
                <input required name="word" maxLength={100} />
              </label>
              <label>
                Meaning
                <textarea name="meaning" placeholder="Use your own words" />
              </label>
              <label>
                Page or section
                <input
                  type="number"
                  min="1"
                  name="page"
                  placeholder="Current position"
                />
              </label>
              <button className="primary">Save word</button>
            </form>
          )}
          {modal === "goals" && (
            <Goals run={progress.reading.current} close={dismiss} />
          )}
          {modal === "book" && (
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (importing) return;
                if (!b.title.trim()) return toast("Enter a title.", "error");
                const page =
                  b.status === 3 ? +b.total : b.status === 2 ? 0 : +b.page;
                let x = {
                  ...b,
                  title: b.title.trim(),
                  id: b.id || crypto.randomUUID(),
                  total: +b.total,
                  page,
                  offset:
                    books.find((z) => z.id === b.id)?.page === page
                      ? b.offset
                      : 0,
                  status:
                    b.status === 1 && page > 0 && page === +b.total && !b.format
                      ? 3
                      : b.status,
                };
                if (
                  books.some((z) => twins(z, x)) &&
                  !confirm("Possible duplicate. Keep both copies?")
                )
                  return;
                if (
                  pending ||
                  x.page !== books.find((z) => z.id === x.id)?.page
                )
                  delete x.anchor;
                if (!pending && !b.preview) return put(x);
                delete x.preview;
                const token = ++session.current;
                working(true);
                const staged = [];
                try {
                  if (pending) {
                    x.fileId = crypto.randomUUID();
                    await storeFile(x.fileId, pending);
                    staged.push(x.fileId);
                  }
                  if (b.preview) {
                    x.coverId = crypto.randomUUID();
                    await storeFile(x.coverId, b.preview);
                    staged.push(x.coverId);
                  }
                  if (
                    token !== session.current ||
                    !save({
                      ...data,
                      books: [x, ...books.filter((z) => z.id !== x.id)],
                    })
                  ) {
                    await Promise.allSettled(staged.map(removeFile));
                    return;
                  }
                  nav(0);
                } catch (e) {
                  await Promise.allSettled(staged.map(removeFile));
                  if (token === session.current)
                    warn(
                      "Could not save this book on your device. Check available storage and try again.",
                    );
                } finally {
                  if (token === session.current) working(false);
                }
              }}
            >
              {!b.sample && (
                <div className="filebox">
                  <input
                    hidden
                    type="file"
                    id="bookFile"
                    accept={accept}
                    onChange={(e) => {
                      const f = e.target.files[0];
                      e.target.value = "";
                      inspect(f);
                    }}
                  />
                  <button
                    type="button"
                    disabled={importing}
                    onClick={() => document.querySelector("#bookFile").click()}
                  >
                    <Upload />
                    {importing
                      ? "Opening file…"
                      : b.filename
                        ? "Change file"
                        : "Import PDF or EPUB"}
                  </button>
                  <small>
                    {b.filename ||
                      "Choose a book from this device or enter details below."}
                  </small>
                  {problem && <p role="alert">{problem}</p>}
                </div>
              )}
              {field(b, book, "title", "Book title", "Title", "text", {
                required: true,
                maxLength: 180,
              })}
              {field(b, book, "author", "Author", "Author name")}
              <Metadata {...{ b, book, books, importing, working }} />
              <div className="pair">
                <Select
                  label="Genre"
                  value={b.genre}
                  set={(genre) => book({ ...b, genre })}
                  list={genres}
                />
                <Select
                  label="Status"
                  value={tabs[b.status]}
                  set={(t) =>
                    book({
                      ...b,
                      total: b.total || "",
                      status: tabs.indexOf(t),
                    })
                  }
                  list={tabs.slice(1)}
                />
              </div>
              <div className="pair">
                {field(
                  b,
                  book,
                  "total",
                  b.format === "EPUB"
                    ? "Total sections"
                    : b.status === 2
                      ? "Total pages (optional)"
                      : "Total pages",
                  "e.g. 320",
                  "number",
                  {
                    readOnly: !!b.format,
                    min: 1,
                    max: 999999,
                    required: b.status !== 2,
                  },
                )}
                {b.status === 1 &&
                  field(
                    b,
                    book,
                    "page",
                    b.format === "EPUB" ? "Current section" : "Current page",
                    "",
                    "number",
                    {
                      min: 0,
                      max: b.total || 999999,
                      required: true,
                    },
                  )}
              </div>
              {b.status === 3 && !b.sample && (
                <label>
                  Finished on
                  <input
                    type="date"
                    max={day()}
                    value={b.finished || ""}
                    onChange={(e) => book({ ...b, finished: e.target.value })}
                  />
                  <small>New completions default to today.</small>
                </label>
              )}
              <Details
                b={b}
                book={book}
                importing={importing}
                working={working}
              />
              <label>Illustrated covers</label>
              <div className="covers">
                {[0, 1, 2, 3, 4].map((art) => (
                  <button
                    type="button"
                    aria-label={"Cover " + (art + 1)}
                    aria-pressed={
                      !b.preview &&
                      !b.coverId &&
                      (!b.fileId || b.styled) &&
                      b.art === art
                    }
                    key={art}
                    onClick={() =>
                      book({
                        ...b,
                        art,
                        preview: undefined,
                        coverId: undefined,
                        styled: true,
                      })
                    }
                  >
                    <Cover
                      b={{
                        ...b,
                        art,
                        preview: undefined,
                        coverId: undefined,
                        styled: true,
                      }}
                    />
                  </button>
                ))}
              </div>
              <button disabled={importing} className="primary">
                Save book
              </button>
            </form>
          )}
          {modal === "detail" && (
            <>
              <div className="summary">
                <Cover b={b} />
                <div>
                  <h2>{b.title}</h2>
                  {b.author}
                  <p>
                    {b.genre} · {tabs[b.status]}
                  </p>
                  <Progress b={b} />
                </div>
              </div>
              {!!b.rating && <p className="rating">{"★".repeat(b.rating)}</p>}
              {b.finished && <small>Finished {b.finished}</small>}
              {b.shelves && <p>{shelves(b).join(" · ")}</p>}
              {b.review && <blockquote>{b.review}</blockquote>}
              {b.sample && <p>Sample book</p>}
              {b.series && (
                <small>
                  {b.series} · {b.order}
                </small>
              )}
              {b.year && <small>First published {b.year}</small>}
              <Explore books={books} selected={b} open={(x) => book(x)} />
              <Door book={b} open={() => setup(b)} />
              {b.fileId && (
                <div className="filebox">
                  <small>
                    {b.format} · {b.filename}
                  </small>
                  <button onClick={() => launch(b)}>
                    <BookOpen />
                    Read book
                  </button>
                </div>
              )}
              <div className="actions">
                <button
                  className="primary"
                  onClick={() =>
                    b.status === 2
                      ? b.total
                        ? put({ ...b, status: 1 })
                        : edit({ ...b, status: 1, total: "" })
                      : show("progress")
                  }
                >
                  {b.status === 2 ? "Start reading" : "Update progress"}
                </button>
                <button onClick={() => write(b)}>
                  <PenLine />
                  Add note
                </button>
              </div>
              <div className="row">
                <button onClick={() => edit(b)}>Edit book</button>
                <button
                  className="danger"
                  onClick={() => {
                    if (
                      confirm(
                        "Delete this book, its saved copy and all its notes?",
                      )
                    )
                      save({
                        books: books.filter((x) => x.id !== b.id),
                        notes: notes.filter((x) => x.book !== b.id),
                      });
                  }}
                >
                  <Trash2 />
                  Delete
                </button>
              </div>
              {noteList(notes.filter((x) => x.book === b.id))}
            </>
          )}
          {modal === "progress" && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                put({
                  ...b,
                  page: +b.page,
                  offset: 0,
                  status: +b.page === b.total ? 3 : 1,
                });
              }}
            >
              <b>{b.title}</b>
              <Progress b={b} />
              {field(
                b,
                book,
                "page",
                b.format === "EPUB" ? "Last section read" : "Last page read",
                "",
                "number",
                {
                  required: true,
                  min: 0,
                  max: b.total,
                  onFocus: (e) => e.target.select(),
                },
              )}
              <input
                type="range"
                aria-label="Page"
                min="0"
                max={b.total}
                value={b.page}
                onChange={(e) => book({ ...b, page: +e.target.value })}
              />
              <button className="primary">Save progress</button>
              <button
                type="button"
                onClick={() => put({ ...b, page: b.total, status: 3 })}
              >
                <Check />
                Mark as finished
              </button>
            </form>
          )}
          {["note", "practice"].includes(modal) && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (![n.idea, n.quote, n.draft].some((s) => s.trim()))
                  return toast("Add a passage, observation or draft.", "error");
                save({
                  ...data,
                  notes: [
                    { ...n, id: n.id || crypto.randomUUID() },
                    ...notes.filter((x) => x.id !== n.id),
                  ],
                });
              }}
            >
              <label>
                Book
                <select
                  value={n.book}
                  onChange={(e) =>
                    note({ ...n, book: e.target.value, loc: "" })
                  }
                >
                  {books.map((x) => (
                    <option key={x.id} value={x.id}>
                      {x.title}
                      {x.sample ? " (sample)" : ""}
                    </option>
                  ))}
                </select>
              </label>
              <div className="pair">
                {field(n, note, "loc", "Page or chapter", "Chapter 1")}
                <Select
                  label="Technique"
                  list={tags}
                  value={n.tag}
                  set={(t) => note({ ...n, tag: t })}
                />
              </div>
              {modal === "practice" ? (
                <>
                  <blockquote>{skills[n.tag]}</blockquote>
                  {draft()}
                </>
              ) : (
                <>
                  <small>
                    For analysis credit, include both the passage and what makes
                    it work.
                  </small>
                  {field(
                    n,
                    note,
                    "quote",
                    "Passage (optional)",
                    "A line that caught your attention…",
                    "area",
                  )}
                  {field(
                    n,
                    note,
                    "idea",
                    "What works and why?",
                    "How did the author create that effect?",
                    "area",
                  )}
                  <details open={!!n.draft}>
                    <summary>Try it in my book</summary>
                    <p>{skills[n.tag]}</p>
                    {draft()}
                  </details>
                </>
              )}
              <button className="primary">
                {modal === "practice" ? "Save to notebook" : "Save note"}
              </button>
              {n.id && (
                <button
                  type="button"
                  className="danger"
                  onClick={() =>
                    confirm("Delete this note and its draft?") &&
                    save({ ...data, notes: notes.filter((z) => z.id !== n.id) })
                  }
                >
                  Delete note
                </button>
              )}
            </form>
          )}
          {modal === "settings" && (
            <div className="settings">
              <b>Folio · 4.3</b>
              <button disabled={locked} onClick={() => show("goals")}>
                Reading goals
              </button>
              <b>
                {offline ? "Ready for offline use" : "Offline cache not ready"}
              </b>
              <Install />
              {!locked && (
                <details className="guildDetails">
                  <summary>Tips and celebrations</summary>
                  <FeedbackSettings />
                </details>
              )}
              <Archive data={data} valid={valid} lock={lock} />
              {!locked && (
                <>
                  <small>
                    Lightweight JSON backups omit books, cover images and audio.
                    Keep the originals to reattach on a new device.
                  </small>
                  <button
                    onClick={() => {
                      let a = document.createElement("a");
                      a.href = URL.createObjectURL(
                        new Blob(
                          [
                            JSON.stringify({
                              ...data,
                              journal: journal(),
                              rhythm: getRhythm(),
                            }),
                          ],
                          {
                            type: "application/json",
                          },
                        ),
                      );
                      a.download =
                        "Folio-" +
                        new Date().toISOString().slice(0, 10) +
                        ".json";
                      a.click();
                      toast("Backup download started");
                      setTimeout(() => URL.revokeObjectURL(a.href), 5000);
                    }}
                  >
                    <Download />
                    Export JSON
                  </button>
                  <button
                    onClick={() => document.getElementById("restore").click()}
                  >
                    <Upload />
                    Restore JSON
                  </button>
                  <input
                    hidden
                    id="restore"
                    type="file"
                    accept=".json"
                    onChange={async (e) => {
                      let f = e.target.files[0];
                      if (!f) return;
                      e.target.value = "";
                      try {
                        let d = JSON.parse(await f.text());
                        if (
                          !valid(d) ||
                          (d.journal && !validExtra(d.journal)) ||
                          (d.rhythm !== undefined && !validRhythm(d.rhythm))
                        )
                          throw Error();
                        lock(true);
                        try {
                          await restoreJson(d, data);
                        } catch {
                          toast(
                            "Restore failed. Check available storage. Library kept.",
                            "error",
                          );
                        } finally {
                          lock(false);
                        }
                      } catch {
                        toast(
                          "Invalid Folio backup. Nothing changed.",
                          "error",
                        );
                      }
                    }}
                  />
                  {sample && <button onClick={clean}>Remove samples</button>}
                </>
              )}
            </div>
          )}
        </Sheet>
      )}
    </>
  );
}
createRoot(document.getElementById("root")).render(<App />);
