import React, { useState, useEffect, useRef } from "react";
import { loadFile, openBook } from "./books";
import { profileText } from "./insights.mjs";
import { useJournal } from "./journal";

export async function extract(doc, n) {
  if (!doc.pdf) {
    const fragment = doc.chapter(n, true);
    fragment
      .querySelectorAll("p,li,h1,h2,h3,br,blockquote")
      .forEach((e) => e.after("\n"));
    return fragment.textContent;
  }
  const p = await doc.pdf.getPage(n);
  const content = await p.getTextContent();
  return content.items
    .map((i) => (i.str || "") + (i.hasEOL ? "\n" : " "))
    .join("")
    .replace(/-\n(?=\p{Ll})/gu, "")
    .replace(/(?<![.!?”])\n/g, " ");
}
const labels = [
  "Words per sentence",
  "Dialogue %",
  "Narration %",
  "Vocabulary diversity %",
  "Words per paragraph",
  "Sentences per paragraph",
  "Description cues per 100 words",
];
function Source({ books, value, onResult, name }) {
  const { work = [] } = useJournal();
  const entries = work.filter((w) => w.kind === "Exercise" && w.body.trim());
  const [id, pick] = useState(value),
    [input, write] = useState(""),
    [busy, set] = useState(""),
    [msg, note] = useState("");
  const cancel = useRef(0);
  useEffect(
    () => () => {
      cancel.current++;
    },
    [],
  );
  async function scan() {
    const job = ++cancel.current;
    let doc,
      raw = input,
      label = "My sample",
      skipped = 0,
      sampled = false;
    note("");
    set("Opening…");
    try {
      if (id.startsWith("w:")) {
        const entry = entries.find((w) => "w:" + w.id === id);
        raw = entry.body;
        label = entry.title;
      } else if (id) {
        const book = books.find((b) => b.id === id);
        label = (book.author || "Unknown") + " · " + book.title;
        doc = await openBook(await loadFile(book.fileId));
        raw = "";
        const pages = Math.min(doc.total, 120);
        for (let i = 0; i < pages; i++) {
          if (job !== cancel.current) return;
          const n = 1 + Math.floor((i * doc.total) / pages);
          if (i % 3 === 0) {
            set("Sampling " + (i + 1) + " / " + pages);
            await new Promise((r) => setTimeout(r, 0));
          }
          try {
            const page = await extract(doc, n);
            if (!page.trim()) skipped++;
            raw += "\n" + page.slice(0, Math.floor(450000 / pages));
            if (page.length > 450000 / pages) sampled = true;
          } catch {
            skipped++;
          }
        }
        sampled = sampled || pages < doc.total;
      }
      const p = profileText(raw);
      if (job !== cancel.current) return;
      if (!p) throw Error();
      onResult({ ...p, label, skipped, sampled });
    } catch {
      if (job === cancel.current)
        note(
          "No readable text. Check the attached file or paste a passage. Scans need a text layer.",
        );
    } finally {
      doc?.close?.();
      if (job === cancel.current) set("");
    }
  }
  return (
    <div className="folioCard">
      <label>
        Sample {name}
        <select
          value={id}
          disabled={!!busy}
          onChange={(e) => {
            pick(e.target.value);
            onResult(null);
            note("");
          }}
        >
          <option value="">Paste my own text</option>
          {books.map((b) => (
            <option key={b.id} value={b.id}>
              {b.title} · {b.author}
            </option>
          ))}
          {entries.map((w) => (
            <option key={w.id} value={"w:" + w.id}>
              Draft · {w.title}
            </option>
          ))}
        </select>
      </label>
      {!id && (
        <textarea
          placeholder="Paste a scene or passage"
          maxLength={450000}
          rows={4}
          value={input}
          onChange={(e) => {
            write(e.target.value);
            onResult(null);
          }}
        />
      )}
      <button
        className="primary"
        disabled={!busy && !id && !input.trim()}
        onClick={() => {
          if (busy) {
            cancel.current++;
            set("");
          } else scan();
        }}
      >
        {busy ? busy + " · Stop" : "Analyse " + name}
      </button>
      {msg && <small role="alert">{msg}</small>}
    </div>
  );
}
export function Dna({ books, selected }) {
  const files = books.filter((b) => b.fileId);
  const [a, A] = useState(null),
    [b, B] = useState(null);
  return (
    <>
      <p>
        Compare two authors or see how your prose differs from a favourite
        novel. Text stays on this device.
      </p>
      <div className="folioPair">
        <Source
          books={files}
          value={selected?.fileId ? selected.id : files[0]?.id || ""}
          onResult={A}
          name="A"
        />
        <Source books={files} value="" onResult={B} name="B" />
      </div>
      {(a || b) && (
        <>
          <h3>Style comparison</h3>
          {[a, b].map(
            (p, i) =>
              p && (
                <div className="folioCard" key={i}>
                  <b>
                    {"AB"[i]} · {p.label}
                  </b>
                  <small>
                    {p.count.toLocaleString()} words · {p.sentences} sentences ·{" "}
                    {p.paragraphs} paragraphs {p.sampled ? "· sampled" : ""}{" "}
                    {p.skipped ? "· " + p.skipped + " skipped" : ""}
                  </small>
                  <strong>Sentence rhythm</strong>
                  <div className="dnaBar">
                    {p.bins.map((n, i) => (
                      <i
                        key={i}
                        style={{ width: (100 * n) / p.sentences + "%" }}
                      />
                    ))}
                  </div>
                  <small>
                    {p.bins
                      .map(
                        (n, i) =>
                          ["Short", "Medium", "Long"][i] +
                          " " +
                          Math.round((n * 100) / p.sentences) +
                          "%",
                      )
                      .join(" · ")}
                  </small>
                  {p.examples.length > 0 && (
                    <small>Description cues · {p.examples.join(", ")}</small>
                  )}
                </div>
              ),
          )}
          <div className="folioCard">
            {["Measure", ...labels].map((l, i) => (
              <div className="dnaLine" key={l}>
                <span>{l}</span>
                {[a, b].map((p, j) => (
                  <b key={j}>
                    {i ? (p?.metrics[i - 1].toFixed(1) ?? "—") : "AB"[j]}
                  </b>
                ))}
              </div>
            ))}
          </div>
        </>
      )}
      <details>
        <summary>How the estimates work</summary>
        <p>
          Up to 120 evenly spaced pages or sections and 450,000 characters per
          book. Quotation marks and dialogue dashes approximate speech.
          Everything else counts as narration. Diversity measures distinct words
          per block of 100, or the whole sample if shorter. Rhythm groups
          sentences of 1–8, 9–20 and 21+ words. English sensory words and common
          adjective and adverb endings suggest description. PDF line breaks,
          punctuation and short samples affect results.
        </p>
      </details>
    </>
  );
}
