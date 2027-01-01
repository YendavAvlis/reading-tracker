import React, { useState, useEffect, useRef } from "react";
import {
  Network,
  Dna as Helix,
  LibraryBig,
  X,
  ArrowUp,
  ArrowDown,
} from "lucide-react";
import { Dna } from "./Dna";
import { Atlas } from "./Atlas";
import { scope, useJournal, patch } from "./journal";
import { picks, twins } from "./insights.mjs";
import { thumbnail } from "./Library";
import { openDB } from "idb";
import { enter } from "./Rhythm";
import "./explore.css";

const cover = (id) =>
  "https://covers.openlibrary.org/b/id/" + Number(id) + "-M.jpg?default=false";
export function Metadata({ b, book, books, working, importing }) {
  const [msg, note] = useState(""),
    [docs, show] = useState([]),
    [auto, enable] = useState(false);
  const request = useRef(null);
  const duplicate = books.find((x) => twins(x, b));
  const term = b.isbn?.trim() || b.title.trim();
  useEffect(() => {
    const t = auto && term?.length >= 3 ? setTimeout(search, 1300) : null;
    return () => {
      clearTimeout(t);
      request.current?.abort();
    };
  }, [auto, term]);
  async function search() {
    request.current?.abort();
    const c = (request.current = new AbortController());
    show([]);
    note("Searching…");
    const timeout = setTimeout(() => c.abort("timeout"), 12000);
    try {
      const params = new URLSearchParams({
        q: term,
        limit: 5,
        fields:
          "title,author_name,cover_i,first_publish_year,number_of_pages_median,subject,key",
      });
      const res = await fetch("https://openlibrary.org/search.json?" + params, {
        signal: c.signal,
        referrerPolicy: "no-referrer",
      });
      if (!res.ok) throw Error();
      const results = (await res.json()).docs.filter(
        (d) => typeof d.title === "string",
      );
      if (c.signal.aborted) return;
      show(results);
      note(
        results.length
          ? "Check the edition before saving."
          : "No matches. Try a shorter title.",
      );
    } catch {
      if (!c.signal.aborted || c.signal.reason === "timeout")
        note(
          "Search unavailable. You can still enter the details and upload a cover.",
        );
    } finally {
      clearTimeout(timeout);
    }
  }
  async function apply(d, onlyCover) {
    working(true);
    let preview;
    try {
      if (d.cover_i) {
        const res = await fetch(cover(d.cover_i), {
          signal: AbortSignal.timeout?.(12000),
          referrerPolicy: "no-referrer",
        });
        if (!res.ok) throw Error();
        preview = await thumbnail(await res.blob());
      }
    } catch {
    } finally {
      working(false);
    }
    const genre = d.subject?.find((s) => /science fiction|fantasy/i.test(s));
    book((prev) => ({
      ...prev,
      ...(!onlyCover
        ? {
            title: d.title.slice(0, 180),
            author: d.author_name?.join(", ") || prev.author,
            year: d.first_publish_year || prev.year,
            total: prev.total || d.number_of_pages_median || "",
            genre: genre
              ? /science fiction/i.test(genre)
                ? "Science fiction"
                : "Fantasy"
              : prev.genre,
          }
        : {}),
      ...(preview ? { preview, styled: false, coverId: undefined } : {}),
    }));
    note(
      d.cover_i && !preview
        ? "Could not save this cover. Try another or upload an image."
        : "Selection applied. Save the book to keep it.",
    );
    show([]);
    enable(false);
  }
  return (
    <div className="folioBox">
      {duplicate && (
        <strong>
          Possible duplicate · {duplicate.title} {duplicate.author}
        </strong>
      )}
      <details>
        <summary>Find details & covers</summary>
        <small>
          Online search sends your title or ISBN to Open Library. Files stay on
          this device.
        </small>
        <label>
          ISBN
          <input
            value={b.isbn || ""}
            onChange={(e) => book({ ...b, isbn: e.target.value })}
          />
        </label>
        <button type="button" aria-pressed={auto} onClick={() => enable(!auto)}>
          Automatic lookup · {auto ? "On" : "Off"}
        </button>
        <button type="button" disabled={!term || importing} onClick={search}>
          Search Open Library
        </button>
        <small role="status">{msg}</small>
        {docs.map((d) => (
          <div className="folioCard" key={d.key}>
            {d.cover_i && (
              <img
                src={cover(d.cover_i)}
                width={62}
                loading="lazy"
                referrerPolicy="no-referrer"
                alt=""
                onError={(e) => (e.target.hidden = true)}
              />
            )}
            <b>{d.title}</b>
            <small>
              {d.author_name?.join(", ")} · {d.first_publish_year}
            </small>
            <div className="folioFlex">
              <button
                type="button"
                disabled={importing}
                onClick={() => apply(d, false)}
              >
                Use details
              </button>
              {d.cover_i && (
                <button
                  type="button"
                  disabled={importing}
                  onClick={() => apply(d, true)}
                >
                  Cover only
                </button>
              )}
            </div>
          </div>
        ))}
      </details>
      <div className="folioPair">
        <label>
          Series
          <input
            placeholder="Optional"
            list="seriesList"
            value={b.series || ""}
            onChange={(e) => book({ ...b, series: e.target.value })}
          />
        </label>
        <label>
          Reading order
          <input
            type="number"
            min="0"
            step="any"
            value={b.order ?? ""}
            onChange={(e) => book({ ...b, order: e.target.value })}
          />
        </label>
      </div>
      <datalist id="seriesList">
        {[...new Set(books.map((b) => b.series).filter(Boolean))].map((s) => (
          <option key={s}>{s}</option>
        ))}
      </datalist>
    </div>
  );
}
const size = (n) =>
  n >= 1048576 ? (n / 1048576).toFixed(1) + " MB" : Math.ceil(n / 1024) + " KB";
function Storage() {
  const [items, set] = useState(null);
  useEffect(() => {
    (async () => {
      const numbers = {};
      for (const [name, store] of [
        ["books", "files"],
        ["music", "songs"],
      ]) {
        const db = await openDB("folio-" + name + ":" + scope, 1, {
          upgrade(db) {
            db.createObjectStore(
              store,
              store === "songs" ? { keyPath: "id" } : undefined,
            );
          },
        });
        let c = await db.transaction(store).store.openCursor();
        while (c) {
          const k =
            store === "songs"
              ? "Audio"
              : c.key === "recovery-v4"
                ? "Recovery copy"
                : "Books & covers";
          numbers[k] = (numbers[k] || 0) + (c.value.blob || c.value).size;
          c = await c.continue();
        }
        db.close();
      }
      numbers["Local records"] = Object.keys(localStorage)
        .filter((k) => k.startsWith("folio-") && k.endsWith(":" + scope))
        .reduce((sum, k) => sum + new Blob([localStorage[k]]).size, 0);
      const estimate = await navigator.storage?.estimate?.();
      set({ numbers, estimate });
    })().catch(() => set({ error: true }));
  }, []);
  return (
    <div className="folioCard">
      <b>Storage on this device</b>
      {!items ? (
        "Checking…"
      ) : items.error ? (
        "Unavailable"
      ) : (
        <>
          {Object.entries(items.numbers).map(([k, v]) => (
            <div className="row" key={k}>
              {k}
              <b>{size(v)}</b>
            </div>
          ))}
          {items.estimate?.quota && (
            <>
              <progress
                max={items.estimate.quota}
                value={items.estimate.usage}
              />
              <small>
                Entire site · {size(items.estimate.usage)} used of{" "}
                {size(items.estimate.quota)} estimated
              </small>
            </>
          )}
        </>
      )}
    </div>
  );
}
function Shelves({ books, open }) {
  const [tab, select] = useState("For you"),
    [series, choose] = useState("");
  const j = useJournal();
  const suggestions = picks(books);
  const rank = (b) => {
    const n = j.queue?.indexOf(b.id);
    return n >= 0 ? n : Infinity;
  };
  const queue = suggestions.map((s) => s.b).sort((a, b) => rank(a) - rank(b));
  function move(i, by) {
    const next = queue.map((b) => b.id);
    next.splice(i + by, 0, ...next.splice(i, 1));
    patch({ queue: next });
  }
  const seriesNames = [...new Set(books.map((b) => b.series).filter(Boolean))];
  const lists = {
    "For you": suggestions.map((s) => s.b),
    Backlog: queue,
    Series: books
      .filter((b) => b.series === (series || seriesNames[0]) && b.series)
      .sort((a, b) => +a.order - +b.order),
    "With studies": books.filter((b) =>
      j.marks.some((m) => m.book === b.id && m.kind === "Study"),
    ),
    "Highly rated": books.filter((b) => b.rating >= 4),
    "On device": books.filter((b) => b.fileId),
    Unfinished: books.filter((b) => b.status === 1 && b.page > 0),
    Duplicates: books.filter((b) => books.some((x) => twins(b, x))),
  };
  return (
    <>
      <label>
        Smart collection
        <select value={tab} onChange={(e) => select(e.target.value)}>
          {Object.keys(lists).map((k) => (
            <option key={k}>{k}</option>
          ))}
        </select>
      </label>
      {tab === "Series" && seriesNames.length > 0 && (
        <select
          aria-label="Series"
          value={series || seriesNames[0]}
          onChange={(e) => choose(e.target.value)}
        >
          {seriesNames.map((k) => (
            <option key={k}>{k}</option>
          ))}
        </select>
      )}
      <small>
        {{
          "For you":
            "Your wishlist ranked by series, authors, genres and ratings.",
          Backlog: "Use the arrows to set your wishlist reading order.",
          Series: "Set series and order in Edit book.",
          Duplicates:
            "Matches by ISBN or similar title and author. Inspect editions before removing copies.",
        }[tab] || "Updates as your library changes."}
      </small>
      {!lists[tab].length && <p>No matching books yet.</p>}
      {lists[tab].map((b, i) => (
        <div className="folioCard" key={b.id}>
          <button className="shelfLink" onClick={() => open(b)}>
            {tab === "Backlog"
              ? i + 1 + ". "
              : tab === "Series" && b.order
                ? "#" + b.order + " · "
                : ""}
            {b.title}
          </button>
          <small>
            {b.author} · {b.genre} {b.sample ? " · Sample" : ""}
          </small>
          {tab === "For you" && suggestions[i].why}
          {tab === "Backlog" && (
            <div className="folioFlex">
              {[-1, 1].map((by) => (
                <button
                  key={by}
                  aria-label={by < 0 ? "Move up" : "Move down"}
                  disabled={!queue[i + by]}
                  onClick={() => move(i, by)}
                >
                  {by < 0 ? <ArrowUp /> : <ArrowDown />}
                </button>
              ))}
            </div>
          )}
        </div>
      ))}
      <Storage />
    </>
  );
}
const options = [
  ["Smart shelves", LibraryBig],
  ["Author’s DNA", Helix],
  ["Book universe", Network],
];
export function Explore({ books, selected, open }) {
  const [mode, set] = useState(null),
    [id, pick] = useState("");
  const ref = useRef();
  const book = books.find((b) => b.id === id) || selected || books[0];
  useEffect(() => {
    if (mode === null) return;
    const d = ref.current;
    d.showModal();
    enter(d);
    const old = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      d.close();
      document.body.style.overflow = old;
    };
  }, [mode]);
  return (
    <>
      <div className="folioLaunch">
        {options.map(([name, Icon], i) => (
          <button
            key={name}
            disabled={i === 2 && !books.length}
            onClick={() => {
              pick(selected?.id || "");
              set(i);
            }}
          >
            <Icon />
            {name}
          </button>
        ))}
      </div>
      {mode !== null && (
        <dialog
          aria-label={options[mode][0]}
          ref={ref}
          className="folioBox explorer"
          onCancel={() => set(null)}
        >
          <div className="row">
            <h2>{options[mode][0]}</h2>
            <button aria-label="Close panel" onClick={() => set(null)}>
              <X />
            </button>
          </div>
          {mode === 0 ? (
            <Shelves
              books={books}
              open={(b) => {
                set(null);
                open(b);
              }}
            />
          ) : mode === 1 ? (
            <Dna books={books} selected={book} />
          ) : (
            <>
              <select
                aria-label="Book universe title"
                value={book.id}
                onChange={(e) => pick(e.target.value)}
              >
                {books.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.title}
                  </option>
                ))}
              </select>
              <Atlas key={book.id} book={book} />
            </>
          )}
        </dialog>
      )}
    </>
  );
}
