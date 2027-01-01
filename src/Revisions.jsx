import React, { useState } from "react";
import { generate, directives } from "./insights.mjs";
import Transfer from "./Transfer";
import { words } from "./craft.mjs";
export function PromptMaker({ item, change, idea }) {
  const [scene, set] = useState(""),
    [round, rotate] = useState(0),
    [mode, pick] = useState("");
  const focus = mode || item.tag;
  const text = generate(focus, scene, round, idea);
  return (
    <details className="folioBox">
      <summary>Generate a scene exercise</summary>
      <div className="folioCard">
        <label>
          Skill
          <select value={mode} onChange={(e) => pick(e.target.value)}>
            <option value="">Current technique · {item.tag}</option>
            {Object.keys(directives).map((k) => (
              <option key={k}>{k}</option>
            ))}
          </select>
        </label>
        <label>
          Scene or premise
          <input
            value={scene}
            onChange={(e) => set(e.target.value)}
            placeholder="Einstein’s eleven-second experiment"
          />
        </label>
        <div style={{ whiteSpace: "pre-wrap" }}>{text}</div>
        <div className="folioFlex">
          <button type="button" onClick={() => rotate(round + 1)}>
            Another constraint
          </button>
          <button
            type="button"
            className="primary"
            onClick={() =>
              change({
                prompt: text,
                ...(mode && mode !== "Suspense" && mode !== item.tag
                  ? { tag: mode, sourceIds: [] }
                  : {}),
              })
            }
          >
            Use prompt
          </button>
        </div>
        {mode && mode !== "Suspense" && mode !== item.tag && (
          <small>Changing technique clears the linked passage.</small>
        )}
      </div>
    </details>
  );
}
export function Revisions({ item, restore }) {
  const history = item.history || [];
  const [index, pick] = useState(0);
  const past = history[index] || history[0];
  const [other, select] = useState(-1);
  const later = history[other] || item;
  const label = (x) =>
    "Version " +
    (x.version || 1) +
    " · " +
    new Date(x.updated).toLocaleString();
  const [exportIndex, send] = useState(-1);
  const copy = history[exportIndex] || item;
  return (
    <>
      {past && (
        <details className="folioBox">
          <summary>Compare revisions · v{item.version}</summary>
          <div className="folioPair">
            {[past, later].map((x, i) => (
              <div key={i} className="folioCard">
                <select
                  aria-label={"Revision " + "AB"[i]}
                  value={i ? other : index}
                  onChange={(e) =>
                    i ? select(+e.target.value) : pick(+e.target.value)
                  }
                >
                  {!!i && <option value="-1">Current</option>}
                  {history.map((h, k) => (
                    <option value={k} key={k}>
                      {label(h)}
                    </option>
                  ))}
                </select>
                <b>
                  {x.title} · {words(x.body)} words
                </b>
                <div style={{ whiteSpace: "pre-wrap" }}>{x.body}</div>
                <small>{x.reflection}</small>
              </div>
            ))}
          </div>
          <button
            onClick={() =>
              restore({
                ...item,
                ...past,
                version: item.version,
                updated: item.updated,
              })
            }
          >
            Edit a copy of version {past.version}
          </button>
        </details>
      )}
      {item.kind === "Exercise" && (
        <>
          {past && (
            <label>
              Version to transfer
              <select
                value={exportIndex}
                onChange={(e) => send(+e.target.value)}
              >
                <option value="-1">{label(item)}</option>
                {history.map((h, k) => (
                  <option value={k} key={k}>
                    {label(h)}
                  </option>
                ))}
              </select>
            </label>
          )}
          {copy.body.trim() && (
            <Transfer
              key={copy.version || 1}
              item={{
                ...item,
                ...copy,
                id:
                  item.id +
                  ((copy.version || 1) > 1 ? "-v" + copy.version : ""),
                title:
                  copy.title +
                  ((copy.version || 1) > 1 ? " · v" + copy.version : ""),
              }}
            />
          )}
        </>
      )}
    </>
  );
}
