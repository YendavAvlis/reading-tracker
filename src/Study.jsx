import { senses, questions } from "./worlds.mjs";
import { FromStudy } from "./Craft";
import React, { useState, useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import {
  Bookmark,
  BookOpen,
  Highlighter,
  List,
  Search,
  X,
  Languages,
  Feather,
  Trash2,
} from "lucide-react";
import { enter, toast } from "./Rhythm";
import { unit } from "./books";
import { colors, techniques, useJournal, patch, kinds } from "./journal";

export async function selectable(doc, p, canvas, width) {
  const box = document.createElement("div"),
    layer = document.createElement("div");
  box.className = "facsimile";
  box.style.width = width + "px";
  layer.className = "textLayer";
  box.append(canvas, layer);
  const scale = width / p.getViewport({ scale: 1 }).width;
  layer.style.setProperty("--total-scale-factor", scale * p.userUnit);
  const textContentSource = await p.getTextContent();
  await new doc.TextLayer({
    container: layer,
    viewport: p.getViewport({ scale }),
    textContentSource,
  }).render();
  return box;
}
function passage(root, m) {
  if (!root || !m?.text || !Number.isInteger(m.start)) return;
  const end = m.start + m.text.length;
  if (root.textContent.slice(m.start, end) !== m.text) return;
  const r = new Range(),
    w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  let n,
    pos = 0,
    found = false;
  while ((n = w.nextNode())) {
    const next = pos + n.length;
    if (!found && next > m.start) {
      r.setStart(n, m.start - pos);
      found = true;
    }
    if (found && next >= end) {
      r.setEnd(n, end - pos);
      return r;
    }
    pos = next;
  }
}
export function useStudy({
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
}) {
  const { marks } = useJournal(),
    [pick, setPick] = useState(null),
    [tool, setTool] = useState(""),
    [hit, setHit] = useState(null);
  const pending = useRef(null);
  useEffect(() => {
    function selection() {
      const s = getSelection(),
        root = paper.current;
      if (tool) return;
      if (
        busy ||
        !root ||
        !s.rangeCount ||
        s.isCollapsed ||
        !root.contains(s.anchorNode) ||
        !root.contains(s.focusNode)
      ) {
        setPick(null);
        return;
      }
      const r = s.getRangeAt(0),
        before = new Range();
      before.selectNodeContents(root);
      before.setEnd(r.startContainer, r.startOffset);
      const text = r.toString();
      setPick(text.trim() ? { text, start: before.toString().length } : null);
    }
    document.addEventListener("selectionchange", selection);
    return () => document.removeEventListener("selectionchange", selection);
  }, [tool, busy, page]);
  useEffect(() => {
    if (busy || !paper.current) return;
    const root = paper.current;
    const here = marks.filter(
      (m) => m.book === book.id && m.kind === "Study" && m.page === page,
    );
    if (CSS.highlights) {
      colors.forEach((_, i) =>
        CSS.highlights.set(
          "study" + i,
          new Highlight(
            ...here
              .filter((m) => m.color === i)
              .map((m) => passage(root, m))
              .filter(Boolean),
          ),
        ),
      );
      const r = hit?.page === page && !hit.id && passage(root, hit);
      if (r) CSS.highlights.set("found", new Highlight(r));
    }
    return () => {
      colors.forEach((_, i) => CSS.highlights?.delete("study" + i));
      CSS.highlights?.delete("found");
    };
  }, [page, busy, marks, hit, zoom, width, mounted]);
  function locate() {
    const m = pending.current;
    if (!m || m.page !== page) return;
    pending.current = null;
    const frame = area.current,
      r = passage(paper.current, m);
    const rect = r?.getBoundingClientRect(),
      bounds = frame.getBoundingClientRect();
    if (horizontal) {
      frame.scrollLeft =
        frame.clientWidth *
        (rect
          ? Math.floor(
              (frame.scrollLeft + rect.left - bounds.left + 1) /
                frame.clientWidth,
            )
          : Math.round(
              (m.offset || 0) *
                (Math.round(frame.scrollWidth / frame.clientWidth) - 1),
            ));
    } else if (rect) {
      frame.scrollTop += rect.top - bounds.top - frame.clientHeight * 0.32;
      frame.scrollLeft += rect.left - bounds.left - 30;
    } else
      frame.scrollTop =
        paper.current.offsetTop +
        (m.offset || 0) *
          Math.max(0, paper.current.offsetHeight - frame.clientHeight);
  }
  function go(m) {
    protect();
    pending.current = m;
    setHit(m);
    setTool("");
    setPick(null);
    if (m.page === page) requestAnimationFrame(locate);
    else jump(m.page);
  }
  return {
    pick,
    tool,
    locate,
    go,
    open: (t) => setTool(t),
    close: () => {
      setTool("");
      setPick(null);
      setHit(null);
      getSelection()?.removeAllRanges();
    },
  };
}

async function contents(doc) {
  let result = [];
  if (doc.pdf) {
    async function walk(items) {
      for (const item of items || []) {
        try {
          const d =
            typeof item.dest === "string"
              ? await doc.pdf.getDestination(item.dest)
              : item.dest;
          if (d)
            result.push({
              label: item.title,
              page:
                1 +
                (Number.isInteger(d[0])
                  ? d[0]
                  : await doc.pdf.getPageIndex(d[0])),
            });
        } catch {}
        await walk(item.items);
      }
    }
    await walk(await doc.pdf.getOutline().catch(() => []));
  } else
    try {
      result = doc.contents();
    } catch {}
  if (result.length) return result;
  for (let page = 1; page <= doc.total; page++) {
    let label = doc.pdf ? "Page " + page : "Section " + page;
    if (!doc.pdf)
      try {
        label =
          doc
            .chapter(page, true)
            .querySelector("h1,h2,h3,h4")
            ?.textContent.trim() || label;
      } catch {}
    result.push({ page, label });
  }
  return result;
}
function Explore({ doc, go, mode }) {
  const [term, setTerm] = useState(""),
    [rows, list] = useState([]),
    [status, say] = useState(""),
    [needle, find] = useState("");
  useEffect(() => {
    let stop = false;
    async function run() {
      if (mode === "Contents") {
        say("Opening contents…");
        let result = await contents(doc);
        if (!stop) {
          list(result);
          say("");
        }
        return;
      }
      if (!needle) return;
      list([]);
      let out = [],
        skipped = 0;
      const pattern = new RegExp(
        needle
          .split(/\s+/)
          .map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"))
          .join("\\s*"),
        "giu",
      );
      for (let page = 1; page <= doc.total && !stop; page++) {
        if (page % 5 === 1) {
          say("Searching " + page + " of " + doc.total + "…");
          await new Promise((r) => setTimeout(r, 0));
        }
        try {
          const text = doc.pdf
            ? (await (await doc.pdf.getPage(page)).getTextContent()).items
                .map((i) => i.str || "")
                .join("")
            : doc.chapter(page, true).textContent;
          for (const m of text.matchAll(pattern)) {
            out.push({
              page,
              start: m.index,
              text: m[0],
              label: text.slice(
                Math.max(0, m.index - 34),
                m.index + m[0].length + 52,
              ),
            });
            if (out.length >= 200) break;
          }
        } catch {
          skipped++;
        }
        if (out.length >= 200) break;
      }
      if (!stop) {
        list(out);
        say(
          (out.length === 200 ? "First 200 results" : out.length + " matches") +
            (skipped ? " · " + skipped + " unreadable" : ""),
        );
      }
    }
    run().catch(() => say("Could not read this book’s contents."));
    return () => {
      stop = true;
    };
  }, [needle, mode]);
  return (
    <>
      {mode === "Find" && (
        <form
          className="lookup"
          onSubmit={(e) => {
            e.preventDefault();
            find(term.trim());
          }}
        >
          <input
            value={term}
            onChange={(e) => setTerm(e.target.value)}
            placeholder="Word or phrase"
            maxLength={100}
            required
          />
          <button className="primary">Search</button>
        </form>
      )}
      <small role="status">{status}</small>
      {doc.pdf && mode === "Find" && (
        <small>
          Scanned pages without text cannot be searched or highlighted.
        </small>
      )}
      {rows.map((r, i) => (
        <button className="jumpRow" key={i} onClick={() => go(r)}>
          <b>{r.page}</b>
          <span>{r.label}</span>
        </button>
      ))}
    </>
  );
}
function Dictionary({ value, accept }) {
  const [result, show] = useState("");
  useEffect(() => show(""), [value]);
  return (
    <>
      <button
        type="button"
        className="subtle"
        disabled={!value.trim()}
        onClick={async () => {
          show("Looking up…");
          try {
            const response = await fetch(
              "https://api.dictionaryapi.dev/api/v2/entries/en/" +
                encodeURIComponent(value.trim()),
              { signal: AbortSignal.timeout(7000) },
            );
            const data = await response.json();
            show(
              data[0]?.meanings?.[0]?.definitions?.[0]?.definition ||
                "No entry found. Add your own meaning below.",
            );
          } catch {
            show(
              "Dictionary unavailable. You can still save your own meaning.",
            );
          }
        }}
      >
        Look up in English dictionary
      </button>
      <small>Online lookup sends this word to dictionaryapi.dev.</small>
      {result && (
        <p>
          {result}{" "}
          {!/^(Looking|No entry|Dictionary unavailable)/.test(result) && (
            <button type="button" onClick={() => accept(result)}>
              Use definition
            </button>
          )}
        </p>
      )}
    </>
  );
}
function Editor({ initial, back, done }) {
  const [m, write] = useState(initial),
    [error, fail] = useState("");
  const { marks } = useJournal();
  const update = (fields) => write({ ...m, ...fields });
  function commit(remove = false) {
    const rest = marks.filter((x) => x.id !== m.id);
    if (
      !remove &&
      m.kind === "Word" &&
      (!m.text.trim() ||
        rest.some(
          (x) =>
            x.kind === "Word" &&
            x.book === m.book &&
            x.text.trim().toLowerCase() === m.text.trim().toLowerCase(),
        ))
    )
      return fail("Enter a word you haven’t saved for this book.");
    if (
      !remove &&
      m.kind === "Study" &&
      m.start != null &&
      rest.some(
        (x) =>
          x.kind === "Study" &&
          x.book === m.book &&
          x.page === m.page &&
          x.start === m.start &&
          x.text === m.text &&
          x.color === m.color,
      )
    )
      return fail("Already highlighted. Edit the original study in Saved.");
    if (!remove) rest.unshift({ ...m, id: m.id || crypto.randomUUID() });
    if (patch({ marks: rest }))
      done(
        remove
          ? "Entry removed"
          : m.kind === "Bookmark"
            ? "Bookmark saved"
            : m.kind === "Word"
              ? "Word saved"
              : m.start != null
                ? "Passage saved"
                : "Note saved",
      );
    else fail("Could not save. Check available space.");
  }
  const word = m.kind === "Word",
    study = m.kind === "Study";
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        commit();
      }}
    >
      {word ? (
        <>
          <label>
            Vocabulary word
            <input
              value={m.text}
              required
              maxLength={100}
              onChange={(e) => update({ text: e.target.value })}
            />
          </label>
          <Dictionary
            value={m.text}
            key={m.text}
            accept={(observation) => update({ observation })}
          />
        </>
      ) : (
        study && (
          <>
            {m.start != null ? (
              <blockquote>{m.text}</blockquote>
            ) : (
              <label>
                Passage (optional)
                <textarea
                  value={m.text}
                  onChange={(e) => update({ text: e.target.value })}
                />
              </label>
            )}
            <div className="swatches">
              {techniques.map((tech, i) => (
                <button
                  key={i}
                  type="button"
                  aria-pressed={m.color === i}
                  onClick={() => update({ color: i })}
                >
                  <i style={{ background: colors[i] }} />
                  {tech}
                </button>
              ))}
            </div>
          </>
        )
      )}
      {[
        [
          word ? "Meaning" : study ? "Observation" : "Bookmark name",
          "observation",
          study ? "What did the author do?" : "Optional",
        ],
        ...(study
          ? [
              ["Analysis", "analysis", "Why did it work?"],
              [
                "Application",
                "application",
                "How could I use this in my own story?",
              ],
            ]
          : []),
      ].map(([label, k, p]) => (
        <label key={k}>
          {label}
          <textarea
            rows={2}
            value={m[k]}
            required={k === "observation" && study && !m.text.trim()}
            placeholder={p}
            onChange={(e) => update({ [k]: e.target.value })}
          />
        </label>
      ))}
      {study && (
        <details className="sensory">
          <summary>Immersion lab</summary>
          <small>
            Choose the senses this passage engages, then explore how the author
            uses them.
          </small>
          <div className="senseChips">
            {senses.map((s) => {
              const selected = m.senses?.includes(s) || false;
              return (
                <button
                  type="button"
                  key={s}
                  aria-pressed={selected}
                  onClick={() =>
                    update({
                      senses: selected
                        ? m.senses.filter((x) => x !== s)
                        : [...(m.senses || []), s],
                    })
                  }
                >
                  {s}
                </button>
              );
            })}
          </div>
          {questions.map((q, i) => (
            <label key={q}>
              {q}
              <textarea
                rows={2}
                maxLength={3000}
                value={m.responses?.[i] || ""}
                onChange={(e) => {
                  const responses = m.responses?.slice() || Array(5).fill("");
                  responses[i] = e.target.value;
                  update({ responses });
                }}
              />
            </label>
          ))}
          <small>
            Save your study, then open it in Saved to write a 200-word scene.
          </small>
        </details>
      )}
      {error && <small>{error}</small>}
      <button className="primary">
        {word
          ? "Save word"
          : study
            ? m.start != null
              ? "Save highlight"
              : "Save note"
            : "Save bookmark"}
      </button>
      <div className="row">
        <button type="button" onClick={back}>
          Cancel
        </button>
        {m.id && (
          <button
            type="button"
            className="danger"
            onClick={() => confirm("Delete this entry?") && commit(true)}
          >
            <Trash2 /> Delete
          </button>
        )}
      </div>
    </form>
  );
}
export function Lab({
  books,
  book,
  page,
  offset,
  doc,
  study,
  onClose,
  launch,
  technique,
}) {
  const { marks } = useJournal();
  const dialog = useRef(),
    [mode, set] = useState(study?.tool || "Saved"),
    [filter, select] = useState("All"),
    [query, search] = useState("");
  const make = (kind) => ({
    book: book.id,
    kind,
    page,
    offset,
    color: Math.max(0, techniques.indexOf(technique)),
    text: "",
    observation: "",
    analysis: "",
    application: "",
    ...(kind !== "Bookmark" && study.pick),
    ...(kind === "Word"
      ? { text: study.pick?.text.trim().slice(0, 100) || "" }
      : {}),
  });
  const [editing, edit] = useState(() =>
    kinds.includes(mode) ? make(mode) : null,
  );
  useEffect(() => {
    const d = dialog.current;
    d.showModal();
    enter(d);
    return () => d.close();
  }, []);
  function open(k) {
    if (editing && k === mode) return;
    set(k);
    edit(kinds.includes(k) ? make(k) : null);
    dialog.current.scrollTop = 0;
  }
  const get = (id) => books.find((b) => b.id === id);
  const items = marks.filter(
    (m) =>
      get(m.book) &&
      (filter === "All" ||
        filter === m.kind ||
        (m.kind === "Study" && filter === techniques[m.color])) &&
      [
        get(m.book).title,
        m.text,
        m.observation,
        m.analysis,
        m.application,
        ...(m.senses || []),
        ...(m.responses || []),
      ]
        .join(" ")
        .toLowerCase()
        .includes(query.toLowerCase()),
  );
  return createPortal(
    <dialog
      className="laboratory"
      ref={dialog}
      onCancel={onClose}
      aria-label="Writer’s laboratory"
    >
      <section>
        <div className="row">
          <h2>{doc ? "Reading tools" : "Writer’s laboratory"}</h2>
          <button aria-label="Close tools" onClick={onClose}>
            <X />
          </button>
        </div>
        {doc && (
          <>
            <small>
              {book.title} · {unit(book)} {page}
            </small>
            <div className="toolgrid">
              {[
                ["Contents", List],
                ["Find", Search],
                ["Saved", BookOpen],
                ["Study", Highlighter],
                ["Bookmark", Bookmark],
                ["Word", Languages],
              ].map(([k, Icon]) => (
                <button
                  key={k}
                  aria-pressed={k === mode}
                  onClick={() => open(k)}
                >
                  <Icon />
                  {k === "Study"
                    ? study.pick
                      ? "Highlight"
                      : "Note"
                    : k === "Word"
                      ? "Dictionary"
                      : k}
                </button>
              ))}
            </div>
          </>
        )}
        {editing ? (
          <Editor
            key={editing.id || editing.kind}
            initial={editing}
            back={() => open("Saved")}
            done={(msg) => {
              onClose();
              toast(msg);
            }}
          />
        ) : mode === "Saved" ? (
          <>
            <div className="lookup">
              <input
                aria-label="Search laboratory"
                type="search"
                placeholder="Search entries"
                value={query}
                onChange={(e) => search(e.target.value)}
              />
              <select
                aria-label="Filter entries"
                value={filter}
                onChange={(e) => select(e.target.value)}
              >
                {["All", ...kinds, ...techniques].map((k) => (
                  <option key={k} value={k}>
                    {k === "Study"
                      ? "Studies"
                      : k === "Word"
                        ? "Vocabulary"
                        : k === "Bookmark"
                          ? "Bookmarks"
                          : k}
                  </option>
                ))}
              </select>
            </div>
            {!items.length && (
              <p>
                {query || filter !== "All"
                  ? "No matching entries."
                  : "Select text in a book to highlight it or look up a word. Use the pen to add notes and bookmarks as you read."}
              </p>
            )}
            {items.map((m) => {
              const b = get(m.book);
              return (
                <div
                  className="labCard"
                  key={m.id}
                  style={{
                    borderLeftColor:
                      m.kind === "Study" ? colors[m.color] : "var(--accent)",
                  }}
                >
                  <small>
                    {m.kind === "Study" ? techniques[m.color] : m.kind} ·{" "}
                    {b.title} · {unit(b)} {m.page}
                  </small>
                  <b>{m.text}</b>
                  {[m.observation, m.analysis, m.application].map(
                    (t, i) =>
                      t && (
                        <p key={i}>
                          {m.kind === "Study" && (
                            <strong>
                              {["Observation", "Analysis", "Application"][i]}{" "}
                              ·{" "}
                            </strong>
                          )}
                          {t}
                        </p>
                      ),
                  )}
                  {!!m.senses?.length && <small>{m.senses.join(" · ")}</small>}
                  {m.responses?.map(
                    (t, i) =>
                      t && (
                        <p key={i}>
                          <strong>{questions[i]}</strong> {t}
                        </p>
                      ),
                  )}
                  {m.kind === "Study" && <FromStudy book={b} mark={m} />}
                  <div className="row">
                    <button
                      onClick={() => {
                        edit(m);
                        dialog.current.scrollTop = 0;
                      }}
                    >
                      Edit
                    </button>
                    {b.fileId && m.page <= b.total && (
                      <button
                        onClick={() => (doc ? study.go(m) : launch(b, m))}
                      >
                        Go to passage
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </>
        ) : (
          <Explore key={mode} mode={mode} doc={doc} go={study.go} />
        )}
      </section>
    </dialog>,
    document.body,
  );
}
