import React, { useState } from "react";
import { thumbnail } from "./Library";
import { useJournal, patch, journal } from "./journal";
import { types, visibleCards } from "./insights.mjs";
import { unit } from "./books";
function MapView({ nodes, links, focus, choose }) {
  const [page, move] = useState(0);
  const near = focus ? links.filter((l) => [l.from, l.to].includes(focus)) : [];
  const all = focus
    ? [
        nodes.find((n) => n.id === focus),
        ...nodes.filter(
          (n) =>
            n.id !== focus && near.some((l) => [l.from, l.to].includes(n.id)),
        ),
      ].filter(Boolean)
    : nodes;
  const slice = focus
    ? [all[0], ...all.slice(1 + 7 * page, 8 + 7 * page)].filter(Boolean)
    : all.slice(page * 8, 8 + 8 * page);
  const shown = slice.map((n, i) => {
    if (slice.length === 2) return { ...n, x: i ? 252 : 78, y: 99 };
    const a =
      (Math.PI * 2 * (i - 1)) / Math.max(1, slice.length - 1) - Math.PI / 2;
    return {
      ...n,
      x: i ? 165 + 119 * Math.cos(a) : 165,
      y: i ? 163 + 120 * Math.sin(a) : 163,
    };
  });
  return (
    <div className="folioCard">
      <div
        className="atlasMap"
        style={{ aspectRatio: slice.length === 2 ? "330/198" : "330/326" }}
      >
        <svg
          viewBox={slice.length === 2 ? "0 0 330 198" : "0 0 330 326"}
          aria-hidden="true"
        >
          {links.map((l) => {
            const a = shown.find((n) => n.id === l.from),
              b = shown.find((n) => n.id === l.to);
            return (
              a &&
              b && (
                <line
                  key={l.id}
                  x1={a.x}
                  x2={b.x}
                  y1={a.y}
                  y2={b.y}
                  stroke="#cc9062"
                  strokeWidth="2"
                  strokeDasharray={focus ? "" : "4 3"}
                />
              )
            );
          })}
        </svg>
        {shown.map((n) => (
          <button
            key={n.id}
            title={n.title}
            aria-pressed={focus === n.id}
            style={{
              left: n.x / 3.3 + "%",
              top: n.y / (slice.length === 2 ? 1.98 : 3.26) + "%",
            }}
            onClick={() => {
              move(0);
              choose(focus === n.id ? "" : n.id);
            }}
          >
            {n.image && <img alt="" src={n.image} />}
            <span>{n.title}</span>
          </button>
        ))}
      </div>
      {links
        .filter(
          (l) =>
            slice.some((n) => n.id === l.from) &&
            slice.some((n) => n.id === l.to),
        )
        .map((l) => (
          <small key={l.id}>
            {nodes.find((n) => n.id === l.from)?.title} → <b>{l.title}</b> →{" "}
            {nodes.find((n) => n.id === l.to)?.title}
          </small>
        ))}
      <small>Tap a name to focus on its connections.</small>
      <div className="folioFlex">
        {page > 0 && <button onClick={() => move(page - 1)}>Previous</button>}
        {all.length > (focus ? 8 + 7 * page : 8 + 8 * page) && (
          <button onClick={() => move(page + 1)}>Next group</button>
        )}
        {focus && (
          <button
            onClick={() => {
              move(0);
              choose("");
            }}
          >
            All characters
          </button>
        )}
      </div>
    </div>
  );
}
export function Atlas({ book }) {
  const { atlas = [] } = useJournal();
  const [form, edit] = useState(null),
    [filter, select] = useState("All"),
    [q, query] = useState(""),
    [focus, choose] = useState(""),
    [err, warn] = useState("");
  const shown = visibleCards(atlas, book);
  const nodes = shown.filter(
      (c) => c.kind === "Character" || c.kind === "Faction",
    ),
    links = shown.filter((c) => c.kind === "Relationship");
  const kinds = [...types, "Relationship"];
  const heading = (c) =>
    c.kind === "Relationship"
      ? nodes.find((n) => n.id === c.from)?.title +
        " · " +
        c.title +
        " → " +
        nodes.find((n) => n.id === c.to)?.title
      : c.title;
  const entries = shown
    .filter((c) =>
      focus
        ? [c.from, c.to, c.id].includes(focus)
        : (filter === "All" || filter === c.kind) &&
          [heading(c), c.body, c.date]
            .join(" ")
            .toLowerCase()
            .includes(q.toLowerCase()),
    )
    .sort((a, b) =>
      filter === "Timeline"
        ? a.date.localeCompare(b.date, undefined, { numeric: true })
        : a.at - b.at,
    );
  function update(delta) {
    edit((old) => ({ ...old, ...delta }));
  }
  function fresh(kind) {
    edit({
      book: book.id,
      id: crypto.randomUUID(),
      kind,
      title: "",
      body: "",
      image: "",
      at: book.page,
      date: "",
      from: "",
      to: "",
      resolved: false,
    });
    warn("");
  }
  function save(e) {
    e.preventDefault();
    const c = { ...form, title: form.title.trim(), at: +form.at };
    if (!c.title) return warn("Add a name.");
    if (c.kind === "Relationship" && (!c.from || !c.to || c.from === c.to))
      return warn("Choose two different characters or factions.");
    if (
      patch({
        atlas: [...(journal().atlas || [])]
          .filter((x) => x.id !== c.id)
          .concat(c),
      })
    ) {
      edit(null);
      choose("");
      select(c.kind);
      query("");
      warn(
        c.at > book.page && book.status !== 3
          ? "Saved. Hidden until you reach this point."
          : "",
      );
    } else warn("Storage full. Try a smaller portrait or remove it.");
  }
  async function portrait(file) {
    if (!file) return;
    const id = form.id;
    try {
      const bitmap = await createImageBitmap(await thumbnail(file)),
        canvas = document.createElement("canvas");
      canvas.width = canvas.height = 144;
      const size = Math.min(bitmap.width, bitmap.height);
      canvas
        .getContext("2d")
        .drawImage(
          bitmap,
          (bitmap.width - size) / 2,
          (bitmap.height - size) / 2,
          size,
          size,
          0,
          0,
          144,
          144,
        );
      bitmap.close();
      const image = canvas.toDataURL("image/jpeg", 0.72);
      edit((f) => (f?.id === id ? { ...f, image } : f));
    } catch {
      warn("Choose a readable image.");
    }
  }
  return (
    <>
      <h3>{book.title}</h3>
      <small>
        Spoiler protection ·{" "}
        {book.status === 3 ? "Finished" : unit(book) + " " + book.page} ·{" "}
        {atlas.filter((x) => x.book === book.id).length - shown.length} hidden
      </small>
      {err && <p role="status">{err}</p>}
      {form ? (
        <form className="folioCard" onSubmit={save}>
          <label>
            Entry type
            <select
              disabled={shown.some((c) => c.id === form.id)}
              value={form.kind}
              onChange={(e) => fresh(e.target.value)}
            >
              {kinds.map((k) => (
                <option key={k}>{k}</option>
              ))}
            </select>
          </label>
          {form.kind === "Relationship" && (
            <>
              {nodes.length < 2 && (
                <small>Add two characters or factions first.</small>
              )}
              {["from", "to"].map((k) => (
                <label key={k}>
                  {k === "from" ? "From" : "To"}
                  <select
                    required
                    value={form[k]}
                    onChange={(e) => update({ [k]: e.target.value })}
                  >
                    <option value="">Choose a name</option>
                    {nodes.map((n) => (
                      <option key={n.id} value={n.id}>
                        {n.title}
                      </option>
                    ))}
                  </select>
                </label>
              ))}
            </>
          )}
          <label>
            {form.kind === "Relationship"
              ? "Relationship, e.g. mentor of"
              : "Name or event"}
            <input
              required
              maxLength={120}
              value={form.title}
              onChange={(e) => update({ title: e.target.value })}
            />
          </label>
          {form.kind === "Timeline" && (
            <label>
              Story date or sequence number
              <input
                required
                value={form.date}
                onChange={(e) => update({ date: e.target.value })}
              />
            </label>
          )}
          {form.kind === "Character" && (
            <label>
              Portrait
              <input
                type="file"
                accept="image/*"
                onChange={(e) => portrait(e.target.files[0])}
              />
              {form.image && (
                <>
                  <img width="75" src={form.image} alt="Portrait" />
                  <button type="button" onClick={() => update({ image: "" })}>
                    Remove portrait
                  </button>
                </>
              )}
            </label>
          )}
          <label>
            Details
            <textarea
              rows="5"
              value={form.body}
              onChange={(e) => update({ body: e.target.value })}
            />
          </label>
          {["Mystery", "Plot thread"].includes(form.kind) && (
            <label>
              Status
              <select
                value={+form.resolved}
                onChange={(e) => update({ resolved: !!+e.target.value })}
              >
                <option value="0">Unresolved</option>
                <option value="1">Resolved</option>
              </select>
            </label>
          )}
          <label>
            Reveal at {unit(book).toLowerCase()}
            <input
              type="number"
              required
              min={0}
              max={book.total || undefined}
              value={form.at}
              onChange={(e) => update({ at: e.target.value })}
            />
          </label>
          <button className="primary">Save entry</button>
          <button type="button" onClick={() => edit(null)}>
            Cancel
          </button>
        </form>
      ) : (
        <>
          <div className="folioFlex">
            <button
              className="primary"
              onClick={() => fresh(filter === "All" ? types[0] : filter)}
            >
              Add entry
            </button>
            {nodes.length > 1 && (
              <button onClick={() => fresh("Relationship")}>Link names</button>
            )}
          </div>
          {nodes.length > 0 && (
            <MapView
              key={nodes.map((n) => n.id).join()}
              {...{ nodes, links, focus, choose }}
            />
          )}
          <div className="folioPair">
            <select
              aria-label="Entry type"
              value={filter}
              onChange={(e) => {
                choose("");
                select(e.target.value);
              }}
            >
              {["All", ...kinds].map((k) => (
                <option key={k}>{k}</option>
              ))}
            </select>
            <input
              type="search"
              placeholder="Search universe"
              value={q}
              onChange={(e) => {
                choose("");
                query(e.target.value);
              }}
            />
          </div>
          {!entries.length && (
            <p>
              Record a character, place, rule or unanswered question as you
              read.
            </p>
          )}
          {entries.map((c) => (
            <div className="folioCard" key={c.id}>
              <small>
                {c.kind} · {unit(book)} {c.at} {c.date && " · " + c.date}{" "}
                {["Mystery", "Plot thread"].includes(c.kind) &&
                  (c.resolved ? " · Resolved" : " · Unresolved")}
              </small>
              {c.image && <img width="74" alt="" src={c.image} />}
              <b>{heading(c)}</b>
              <div style={{ whiteSpace: "pre-wrap" }}>{c.body}</div>
              <div className="folioFlex">
                <button
                  onClick={() => {
                    edit(c);
                    warn("");
                  }}
                >
                  Edit
                </button>
                <button
                  onClick={() => {
                    if (
                      confirm(
                        "Remove this entry and any relationships connected to it?",
                      ) &&
                      patch({
                        atlas: atlas.filter(
                          (x) => ![x.id, x.from, x.to].includes(c.id),
                        ),
                      })
                    )
                      choose("");
                  }}
                >
                  Delete
                </button>
              </div>
            </div>
          ))}
        </>
      )}
    </>
  );
}
