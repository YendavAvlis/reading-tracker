import { PromptMaker, Revisions } from "./Revisions";
import { scope } from "./journal";
import {
  challenge,
  profile,
  palette,
  roomFor,
  rooms,
  unlocked,
} from "./worlds.mjs";
import { Landscape } from "./Scenery";
import { currentLayers, setLayers } from "./sound";
import React, { useState, useRef, useEffect } from "react";
import { createPortal } from "react-dom";
import {
  PenLine,
  BookOpen,
  Columns2,
  LibraryBig,
  NotebookPen,
  ArrowRight,
  Plus,
  X,
  BookmarkPlus,
  Feather,
  Trash2,
  Check,
  ChevronRight,
  Link2,
} from "lucide-react";
import { enter } from "./Rhythm";
import { useJournal, journal, techniques, patch } from "./journal";
import {
  prompts,
  normalTag,
  sources,
  types,
  stages,
  categories,
  blankWork,
  different,
  words,
} from "./craft.mjs";

const tabs = ["Exercises", "Compare", "Techniques", "Manuscript"];
const icons = [PenLine, Columns2, LibraryBig, NotebookPen];
const actions = [
  "New exercise",
  "Compare authors",
  "Save a technique",
  "Log a technique",
];
const hints = [
  "Turn a passage into a scene of your own. Start with a saved highlight or choose a technique.",
  "Choose two authors who use the same technique. Compare how their choices shape the reader’s experience.",
  "Build a personal reference library. Capture a technique, explain why it works and add an example.",
  "Record where you tried a technique in your book and how it changed the scene.",
];
const getTitle = (i) =>
  i.kind === "Application" ? i.project + " · " + i.location : i.title;
const describe = (s) =>
  [s.author || "Unknown author", s.title, s.loc].filter(Boolean).join(" · ");
const findSource = (pool, id) => pool.find((s) => s.id === id);
function Quote({ s, side }) {
  if (!s) return <small>Source no longer in the library.</small>;
  return (
    <div className="cw-quote">
      <small>
        {side && <b>{side} · </b>}
        {describe(s)}
      </small>
      {s.quote && <blockquote>{s.quote}</blockquote>}
      {s.draft && (
        <p>
          <b>Earlier practice · </b>
          {s.draft}
        </p>
      )}
      {s.observation && <p>{s.observation}</p>}
      {s.analysis && (
        <p>
          <b>Effect · </b>
          {s.analysis}
        </p>
      )}
      {s.idea && (
        <p>
          <b>Try · </b>
          {s.idea}
        </p>
      )}
    </div>
  );
}
function SourceSelect({ pool, chosen, label, change, required }) {
  return (
    <label>
      {label}
      <select
        value={chosen || ""}
        required={required}
        onChange={(e) => change(e.target.value)}
      >
        <option value="">
          {required ? "Choose a passage" : "No linked passage"}
        </option>
        {chosen && !findSource(pool, chosen) && (
          <option disabled value={chosen}>
            Source unavailable
          </option>
        )}
        {pool.map((s) => (
          <option key={s.id} value={s.id}>
            {describe(s)} ·{" "}
            {(s.quote || s.observation || s.idea || "Note").slice(0, 55)}
          </option>
        ))}
      </select>
    </label>
  );
}
function Edit({ item, pool, save, change }) {
  const { kind, tag, sourceIds } = item;
  const compare = kind === "Comparison",
    application = kind === "Application",
    exercise = kind === "Exercise";
  const eligible = pool.filter((s) => s.tag === tag && (!compare || s.author));
  const a = findSource(eligible, sourceIds[0]),
    b = findSource(eligible, sourceIds[1]);
  const second = eligible.filter((s) => different(a, s));
  function field(key, title, placeholder = "", area = true, required = false) {
    const Component = area ? "textarea" : "input";
    return (
      <label>
        {title}
        <Component
          placeholder={placeholder}
          value={item[key]}
          required={required}
          rows={key === "body" && exercise ? 8 : 3}
          maxLength={area ? 100000 : 160}
          onChange={(e) => change({ [key]: e.target.value })}
        />
      </label>
    );
  }
  function pick(id) {
    const s = findSource(eligible, id);
    const data = { sourceIds: id ? [id] : [] };
    if (
      exercise &&
      (!item.prompt ||
        item.prompt === prompts[tag] ||
        item.prompt === [prompts[tag], a?.idea].filter(Boolean).join("\n\n"))
    )
      data.prompt = [prompts[tag], s?.idea].filter(Boolean).join("\n\n");
    change(data);
  }
  function switchTag(next) {
    const update = { tag: next, sourceIds: [] };
    if (exercise) {
      if (item.title === tag + " practice") update.title = next + " practice";
      if (item.prompt.startsWith(prompts[tag])) update.prompt = prompts[next];
    }
    change(update);
  }
  return (
    <form
      className="cw-form"
      onSubmit={(e) => {
        e.preventDefault();
        save();
      }}
    >
      <label>
        Technique
        <select value={tag} onChange={(e) => switchTag(e.target.value)}>
          {categories.map((t) => (
            <option key={t}>{t}</option>
          ))}
        </select>
      </label>
      {compare ? (
        <>
          <SourceSelect
            required
            label="First author"
            chosen={sourceIds[0]}
            pool={eligible}
            change={pick}
          />
          <SourceSelect
            required
            label="Second author"
            chosen={sourceIds[1]}
            pool={second}
            change={(id) =>
              change({
                sourceIds: id ? [sourceIds[0], id] : sourceIds.slice(0, 1),
              })
            }
          />
          {(!eligible.length ||
            !eligible.some((s) => different(eligible[0], s))) && (
            <div className="cw-help">
              Add a study or notebook note for each of two different authors
              under {tag}. Check both books have an author in Edit book.
            </div>
          )}
          <div className="cw-pair">
            {a && <Quote s={a} side="A" />}
            {b && <Quote s={b} side="B" />}
          </div>
        </>
      ) : (
        <>
          {!!eligible.length && (
            <SourceSelect
              label="Saved passage (optional)"
              chosen={sourceIds[0]}
              pool={eligible}
              change={pick}
            />
          )}
          {!eligible.length && !sourceIds.length && exercise && (
            <small>
              No saved passages for this technique yet. You can still practise
              with the prompt below.
            </small>
          )}
          {!!sourceIds.length && (
            <div className="cw-pair">
              {sourceIds.map((id) => (
                <Quote key={id} s={findSource(pool, id)} />
              ))}
            </div>
          )}
        </>
      )}
      {field(
        "title",
        application
          ? "Technique used"
          : exercise
            ? "Exercise title"
            : compare
              ? "Comparison title"
              : "Name this technique",
        application
          ? "e.g. An unanswered question"
          : compare
            ? "e.g. Two ways to reveal a secret"
            : exercise
              ? "Name this scene"
              : "e.g. Revealing a rule through its cost",
        false,
        true,
      )}
      {exercise &&
        field(
          "prompt",
          "Writing prompt",
          "Set yourself a constraint",
          true,
          true,
        )}
      {application && (
        <>
          {field("project", "Manuscript", "Your book title", false, true)}
          {field(
            "location",
            "Chapter or scene",
            "Chapter 1 · The experiment",
            false,
            true,
          )}
          <label>
            Progress
            <select
              value={item.stage}
              onChange={(e) => change({ stage: e.target.value })}
            >
              {stages.map((t) => (
                <option key={t}>{t}</option>
              ))}
            </select>
          </label>
        </>
      )}
      {field(
        "body",
        exercise
          ? "Your scene"
          : compare
            ? "How do the authors differ?"
            : application
              ? "How does it work here?"
              : "How it works",
        exercise
          ? "Write in your own voice. Keep the technique, change the details."
          : compare
            ? "Compare the language, pacing or information each author holds back."
            : application
              ? "Describe the change or paste your own lines."
              : "Describe the choice a writer makes and the effect it creates.",
        true,
        !exercise,
      )}
      {exercise && <small className="cw-count">{words(item.body)} words</small>}
      {field(
        "reflection",
        exercise
          ? "Reflection"
          : compare
            ? "What will you try?"
            : application
              ? "Revision notes"
              : "Example or reminder",
        exercise
          ? "What changed in the rewrite?"
          : compare
            ? "Which approach fits your story, and why?"
            : application
              ? "What still needs work?"
              : "Write an example in your own voice.",
      )}
      <button className="primary" disabled={compare && !different(a, b)}>
        <Check />
        Save {kind.toLowerCase()}
      </button>
    </form>
  );
}
const recoveryKey = (id) => "folio-draft-" + id + ":" + scope;
export function Recovery({ books, notes }) {
  const j = useJournal(),
    [item, set] = useState(null),
    [, refresh] = useState(0);
  const drafts = Object.keys(localStorage)
    .filter((k) => k.startsWith("folio-draft-") && k.endsWith(":" + scope))
    .flatMap((k) => {
      try {
        const d = JSON.parse(localStorage[k]);
        return d.id && types.includes(d.kind) && typeof d.body === "string"
          ? [d]
          : [];
      } catch {
        return [];
      }
    });
  return (
    <>
      {drafts.map((d) => (
        <div className="folioCard" key={d.id}>
          <b>Unfinished · {d.title || d.kind}</b>
          <div className="folioFlex">
            <button onClick={() => set(d)}>Resume draft</button>
            <button
              onClick={() => {
                if (confirm("Discard this unsaved draft?")) {
                  localStorage.removeItem(recoveryKey(d.id));
                  refresh((n) => n + 1);
                }
              }}
            >
              Discard
            </button>
          </div>
        </div>
      ))}
      {item && (
        <Workshop
          initial={item}
          recovered
          pool={sources(books, notes, j.marks, techniques)}
          onClose={() => set(null)}
        />
      )}
    </>
  );
}
function Workshop({
  initial,
  pool,
  onClose,
  recovered = false,
  startEditing = true,
}) {
  const { work = [] } = useJournal(),
    [item, set] = useState(initial),
    [editing, edit] = useState(startEditing),
    [dirty, mark] = useState(recovered),
    [error, fail] = useState(""),
    [notice, tell] = useState("");
  function revise(next) {
    mark(true);
    set(next);
    fail("");
    try {
      const { history, ...copy } = next;
      localStorage.setItem(recoveryKey(next.id), JSON.stringify(copy));
    } catch {
      fail("Draft recovery unavailable. Save your work before leaving.");
    }
  }
  const [room, selectRoom] = useState("");
  const env = useJournal(),
    original = useRef(null);
  useEffect(
    () => () => {
      if (original.current) setLayers(original.current);
    },
    [],
  );
  const ref = useRef();
  const saved = work.find((w) => w.id === item.id),
    parent = work.find((w) => w.id === item.parent);
  const type = types.indexOf(item.kind),
    exercise = type === 0,
    application = type === 3;
  useEffect(() => {
    const d = ref.current,
      old = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    d.showModal();
    enter(d);
    return () => {
      d.close();
      document.body.style.overflow = old;
    };
  }, []);
  function close() {
    if (!dirty || confirm("Discard your unsaved changes?")) {
      if (dirty) localStorage.removeItem(recoveryKey(item.id));
      onClose();
    }
  }
  function top() {
    ref.current.scrollTop = 0;
  }
  function load(next, writing = false) {
    set(next);
    edit(writing);
    mark(false);
    fail("");
    tell("");
    top();
  }
  function save() {
    if (
      !item.title.trim() ||
      (!exercise && !item.body.trim()) ||
      (application && (!item.project.trim() || !item.location.trim())) ||
      (exercise && !item.prompt.trim())
    )
      return fail("Complete the required fields before saving.");
    if (
      saved &&
      [
        "title",
        "body",
        "reflection",
        "tag",
        "project",
        "location",
        "stage",
        "prompt",
        "parent",
      ].every((k) => saved[k] === item[k]) &&
      JSON.stringify(saved.sourceIds) === JSON.stringify(item.sourceIds)
    ) {
      localStorage.removeItem(recoveryKey(item.id));
      load(saved);
      return;
    }
    const history = [...(saved?.history || [])];
    if (saved) {
      const { history: unused, ...before } = saved;
      history.unshift({ ...before, version: saved.version || 1 });
    }
    const next = {
      ...item,
      history,
      version: saved ? (saved.version || 1) + 1 : 1,
      title: item.title.trim(),
      updated: Date.now(),
    };
    if (
      !patch({
        work: [next, ...(journal().work || []).filter((w) => w.id !== next.id)],
      })
    )
      return fail("Could not save. Check storage and keep this window open.");
    localStorage.removeItem(recoveryKey(next.id));
    load(next);
    tell(item.kind + " saved");
  }
  function derive(kind) {
    const next = blankWork(kind, null, item);
    if (kind === "Technique") {
      next.title = item.title;
      next.body = item.reflection || (!exercise ? item.body : "");
    }
    load(next, true);
  }
  function remove() {
    if (
      !confirm(
        "Delete this " +
          item.kind.toLowerCase() +
          "? Linked writing will stay.",
      )
    )
      return;
    if (
      patch({
        work: work
          .filter((w) => w.id !== item.id)
          .map((w) => (w.parent === item.id ? { ...w, parent: "" } : w)),
      })
    )
      onClose();
    else fail("Could not delete the entry.");
  }
  return createPortal(
    <dialog
      className={"workshop " + (room ? "writingRoom" : "")}
      style={
        room ? palette({ ...profile, room, light: "Light" }, 1, 12) : undefined
      }
      ref={ref}
      aria-label={item.kind}
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
    >
      <section>
        <div className="cw-header">
          <div className="cw-kicker">
            <Feather />
            {application ? "Manuscript" : item.kind}
          </div>
          <button aria-label="Close workshop" onClick={close}>
            <X />
          </button>
        </div>
        {editing ? (
          <>
            <h2>{saved ? "Edit " + item.kind.toLowerCase() : actions[type]}</h2>
            {parent && <small className="cw-parent">From {parent.title}</small>}
            {exercise && (
              <div className="sceneWrite">
                <label>
                  Writing environment
                  <select
                    value={room}
                    onChange={(e) => {
                      const id = e.target.value;
                      selectRoom(id);
                      if (!original.current) original.current = currentLayers();
                      setLayers(id ? roomFor(id).sounds : original.current);
                    }}
                  >
                    <option value="">Keep current</option>
                    {rooms
                      .filter((r) => unlocked(r, env.growth))
                      .map((r) => (
                        <option key={r.id} value={r.id}>
                          {r.name}
                        </option>
                      ))}
                  </select>
                </label>
                {room && <Landscape room={roomFor(room)} />}
              </div>
            )}
            {exercise && (
              <PromptMaker
                item={item}
                idea={findSource(pool, item.sourceIds[0])?.idea}
                change={(delta) => revise({ ...item, ...delta })}
              />
            )}
            <Edit
              key={item.id}
              item={item}
              pool={pool}
              save={save}
              change={(delta) => {
                revise({ ...item, ...delta });
              }}
            />
            {saved && (
              <button
                className="cw-wide"
                onClick={() => {
                  if (!dirty || confirm("Discard your changes?")) {
                    if (dirty) localStorage.removeItem(recoveryKey(item.id));
                    load(saved);
                  }
                }}
              >
                Cancel editing
              </button>
            )}
          </>
        ) : (
          <>
            {notice && (
              <div role="status" className="cw-saved">
                <Check />
                {notice}
              </div>
            )}
            <h2>{item.title}</h2>
            <div className="cw-meta">
              {item.tag}
              {exercise && " · " + words(item.body) + " words"}
              {application && " · " + item.stage}
            </div>
            {application && (
              <p>
                <b>{getTitle(item)}</b>
              </p>
            )}
            {parent && (
              <button className="cw-back" onClick={() => load(parent)}>
                <Link2 />
                {parent.title}
              </button>
            )}
            {!!item.sourceIds.length && (
              <div className="cw-pair">
                {item.sourceIds.map((id, i) => (
                  <Quote
                    key={id}
                    s={findSource(pool, id)}
                    side={item.sourceIds.length > 1 ? "AB"[i] : null}
                  />
                ))}
              </div>
            )}
            {exercise && <div className="cw-prompt">{item.prompt}</div>}
            <p className="cw-prose">
              {item.body || "Your scene is ready to write."}
            </p>
            {item.reflection && (
              <p className="cw-reflection">{item.reflection}</p>
            )}
            <div className="cw-follow">
              <button className="primary" onClick={() => load(item, true)}>
                <PenLine />
                {exercise ? "Edit scene" : "Edit"}
              </button>
              {!exercise && (
                <button onClick={() => derive("Exercise")}>
                  <Feather />
                  Create exercise
                </button>
              )}
              {type !== 2 && (
                <button onClick={() => derive("Technique")}>
                  <BookmarkPlus />
                  Save as technique
                </button>
              )}
              {!application && (
                <button onClick={() => derive("Application")}>
                  <NotebookPen />
                  Log in manuscript
                </button>
              )}
            </div>
            {work
              .filter((w) => w.parent === item.id)
              .map((w) => (
                <button className="cw-back" key={w.id} onClick={() => load(w)}>
                  <Link2 />
                  {w.kind} · {getTitle(w)}
                </button>
              ))}
            <Revisions
              key={item.id + item.updated}
              item={item}
              restore={(next) => {
                revise(next);
                edit(true);
                top();
              }}
            />
            <button className="danger cw-delete" onClick={remove}>
              <Trash2 />
              Delete {item.kind.toLowerCase()}
            </button>
          </>
        )}
        {error && <p role="alert">{error}</p>}
      </section>
    </dialog>,
    document.body,
  );
}
export function FromStudy({ book, mark }) {
  const [active, set] = useState(false);
  const pool = sources([book], [], [mark], techniques);
  return (
    <>
      <button className="cw-create" onClick={() => set(true)}>
        <Feather />
        Create exercise
      </button>
      <button className="cw-create" onClick={() => set("senses")}>
        <Feather />
        Sensory challenge
      </button>
      {active && (
        <Workshop
          initial={
            active === "senses"
              ? {
                  ...blankWork("Exercise", pool[0]),
                  title: "Eleven seconds",
                  prompt: challenge(mark),
                }
              : blankWork("Exercise", pool[0])
          }
          pool={pool}
          onClose={() => set(false)}
        />
      )}
    </>
  );
}
export function Craft({ books, notes, children, starter }) {
  const { marks, work = [] } = useJournal();
  const pool = sources(books, notes, marks, techniques);
  const [mode, choose] = useState(starter?.kind === "Application" ? 3 : 0),
    [search, query] = useState(""),
    [tag, filter] = useState(""),
    [stage, status] = useState(""),
    [current, open] = useState(
      starter
        ? {
            item: starter,
            editing: starter.kind !== "Exercise" || !work.includes(starter),
          }
        : null,
    );
  const Icon = icons[mode],
    kind = types[mode];
  const items = work.filter((w) => w.kind === kind);
  const matching = items.filter(
    (w) =>
      (!tag || w.tag === tag) &&
      (!stage || w.stage === stage) &&
      [
        w.title,
        w.tag,
        w.body,
        w.prompt,
        w.reflection,
        w.kind === "Application" ? w.project : "",
        w.location,
        ...w.sourceIds.map((id) => {
          const s = findSource(pool, id);
          return s ? describe(s) : "";
        }),
      ]
        .join(" ")
        .toLowerCase()
        .includes(search.trim().toLowerCase()),
  );
  function visit(i) {
    choose(i);
    query("");
    filter("");
    status("");
  }
  function create(source) {
    const next = blankWork(kind, source);
    if (kind === "Comparison" && !tag) {
      const first = pool.find((s) => pool.some((t) => different(s, t)));
      if (first) next.tag = first.tag;
    }
    if (tag && !source) {
      next.tag = tag;
      if (mode === 0) {
        next.title = tag + " practice";
        next.prompt = prompts[tag];
      }
    }
    open({ item: next, editing: true });
  }
  const applied = items.filter((w) =>
    ["Applied", "Revised"].includes(w.stage),
  ).length;
  return (
    <div className="craft">
      <div className="cw-title">
        <h2>Writing practice</h2>
        <span>Folio 4.3</span>
      </div>
      <div className="cw-tabs">
        {tabs.map((t, i) => {
          const Symbol = icons[i];
          return (
            <button key={t} aria-pressed={i === mode} onClick={() => visit(i)}>
              <Symbol />
              {t}
            </button>
          );
        })}
      </div>
      <div className="cw-hero">
        <div className="cw-orbit" aria-hidden="true">
          <Feather />
        </div>
        <div className="cw-kicker">
          <Icon />
          {mode === 3
            ? applied + " of " + items.length + " applied"
            : items.length + " saved"}
        </div>
        <h2>
          {
            [
              "From page to scene",
              "Read two voices",
              "Your craft library",
              "In your manuscript",
            ][mode]
          }
        </h2>
        <p>{hints[mode]}</p>
        <button onClick={() => create()}>
          <Plus />
          {actions[mode]}
        </button>
      </div>
      {items.length > 0 && (
        <>
          <div className="cw-filter">
            <input
              type="search"
              placeholder="Search"
              aria-label="Search writing"
              value={search}
              onChange={(e) => query(e.target.value)}
            />
            <select
              aria-label="Filter technique"
              value={tag}
              onChange={(e) => filter(e.target.value)}
            >
              <option value="">All techniques</option>
              {categories.map((t) => (
                <option key={t}>{t}</option>
              ))}
            </select>
            {mode === 3 && (
              <select
                aria-label="Filter progress"
                value={stage}
                onChange={(e) => status(e.target.value)}
              >
                <option value="">All stages</option>
                {stages.map((t) => (
                  <option key={t}>{t}</option>
                ))}
              </select>
            )}
          </div>
          <div className="cw-cards">
            {matching.map((w) => (
              <button
                key={w.id}
                onClick={() => open({ item: w, editing: false })}
              >
                <span className="cw-meta">
                  {w.tag} ·{" "}
                  {mode === 3
                    ? w.stage
                    : mode === 0
                      ? words(w.body) + " words"
                      : new Date(w.updated).toLocaleDateString("en-GB")}
                </span>
                <strong>{w.title}</strong>
                <span>
                  {mode === 3
                    ? getTitle(w)
                    : mode === 1
                      ? w.sourceIds
                          .map(
                            (id) =>
                              findSource(pool, id)?.author || "Unavailable",
                          )
                          .join(" / ")
                      : w.body || w.prompt}
                </span>
                <ChevronRight />
              </button>
            ))}
          </div>
          {!matching.length && <p>No matches. Try a different filter.</p>}
        </>
      )}
      {mode === 0 && (
        <>
          {!!pool.length && (
            <div className="cw-start">
              <h3>From your reading</h3>
              {pool.slice(0, 3).map((s) => (
                <button key={s.id} onClick={() => create(s)}>
                  <BookOpen />
                  <span>
                    <b>
                      {s.tag} · {s.title}
                    </b>
                    <small>
                      {s.quote || s.observation || s.idea || s.draft || s.loc}
                    </small>
                  </span>
                  <ArrowRight />
                </button>
              ))}
            </div>
          )}
          <div className="cw-quick">
            <h3>Quick practice</h3>
            {children}
          </div>
        </>
      )}
      {current && (
        <Workshop
          initial={current.item}
          pool={pool}
          startEditing={current.editing}
          onClose={() => {
            open(null);
            query("");
            filter("");
            status("");
          }}
        />
      )}
    </div>
  );
}
