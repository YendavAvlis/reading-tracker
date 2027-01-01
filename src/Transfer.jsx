import React, { useState } from "react";
import { BookOpen, Download, Upload, ArrowUpRight } from "lucide-react";
import { validateStudio } from "./studioSchema.mjs";
import { mergeDraft, sendLocal, projectPath } from "./transfer.mjs";
export default function Transfer({ item }) {
  const [target, choose] = useState(null),
    [keys, show] = useState([]),
    [error, warn] = useState(""),
    [result, done] = useState("");
  function reset() {
    choose(null);
    show([]);
    warn("");
    done("");
  }
  function preview(raw, key = "") {
    reset();
    try {
      const db = validateStudio(JSON.parse(raw));
      if (db.docs.some((d) => d.id === "folio-" + item.id)) {
        if (key) done(projectPath(key) + "#write/folio-" + item.id);
        return warn(
          "Already transferred. The existing Studio draft has been kept.",
        );
      }
      choose({ key, raw, name: db.name, count: db.docs.length });
    } catch {
      warn("Choose a valid Writing Studio 2.1 JSON backup.");
    }
  }
  function find() {
    reset();
    try {
      const paths = Object.keys(localStorage).filter(projectPath);
      if (!paths.length)
        return warn(
          "No local Studio found. Open Writing Studio once in this browser on the same site, or choose its backup below.",
        );
      if (paths.length === 1) preview(localStorage.getItem(paths[0]), paths[0]);
      else show(paths);
    } catch {
      warn("Browser storage is unavailable. Choose a backup.");
    }
  }
  function send() {
    try {
      if (target.key) {
        sendLocal(localStorage, target.key, target.raw, item);
        done(projectPath(target.key) + "#write/folio-" + item.id);
      } else {
        const merged = mergeDraft(target.raw, item);
        const a = document.createElement("a");
        a.href = URL.createObjectURL(
          new Blob([JSON.stringify(merged)], { type: "application/json" }),
        );
        a.download = "Legends-with-Folio-" + Date.now() + ".json";
        a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 60000);
        done("file");
      }
      choose(null);
      warn("");
    } catch (err) {
      warn(
        err.name === "QuotaExceededError"
          ? "Storage full. Download a merged backup instead."
          : err.message,
      );
      choose(null);
    }
  }
  return (
    <div className="handoff">
      <div className="cw-kicker">
        <BookOpen /> Legends of Science
      </div>
      <h3>Send a draft to Writing Studio</h3>
      <p>
        Each saved version transfers as a separate draft. Studio edits stay
        intact. Your source passages and reading library stay in Folio.
      </p>
      {!target && !result && (
        <>
          <button onClick={find} className="primary">
            Find Studio on this device
          </button>
          {keys.map((k) => (
            <button key={k} onClick={() => preview(localStorage.getItem(k), k)}>
              {projectPath(k)}
            </button>
          ))}
          <label className="cw-file">
            <Upload /> Choose Studio backup
            <input
              type="file"
              hidden
              accept=".json,application/json"
              onChange={async (e) => {
                const f = e.target.files[0];
                e.target.value = "";
                if (!f) return;
                try {
                  preview(await f.text());
                } catch {
                  warn("Could not read that file.");
                }
              }}
            />
          </label>
          <small>
            For another device, export a fresh backup in Studio Settings. Folio
            can add this draft to a copy of that file.
          </small>
        </>
      )}
      {target && (
        <>
          <b>
            {target.name} · {target.count} existing drafts
          </b>
          <p>
            {target.key
              ? "Add one new draft to " +
                projectPath(target.key) +
                " in this browser? Close other Studio tabs first."
              : "Download a new private Studio backup with one extra draft? Your original file stays unchanged."}
          </p>
          <button className="primary" onClick={send}>
            {target.key ? (
              <>
                <ArrowUpRight />
                Add draft to Studio
              </>
            ) : (
              <>
                <Download />
                Download merged backup
              </>
            )}
          </button>
          <button onClick={reset}>Cancel</button>
        </>
      )}
      {error && <p role="alert">{error}</p>}
      {result === "file" ? (
        <p role="status">
          In Studio Settings, restore the downloaded JSON. Restoring replaces
          that workspace, so keep your original and check for newer edits first.
        </p>
      ) : (
        result && (
          <a href={result} target="_blank" rel="noopener">
            Open draft in Studio ↗
          </a>
        )
      )}
    </div>
  );
}
