import React, { useState } from "react";
import { openDB } from "idb";
import { Download, Upload } from "lucide-react";
import { scope, journal, extraKey, validExtra } from "./journal";
import { getRhythm, validRhythm, toast, day } from "./Rhythm";
import { loadFile, storeFile, removeFile } from "./books";

const libraryKey = "folio-v1:" + scope,
  rhythmKey = "folio-rhythm:" + scope,
  musicKey = "folio-music:" + scope,
  viewKey = "folio-view:" + scope;
const songs = () =>
  openDB(musicKey, 1, {
    upgrade(db) {
      db.createObjectStore("songs", { keyPath: "id" });
    },
  });
const zip = async () => {
  const api = await import("@zip.js/zip.js/lib/zip-native.js");
  api.configure({ useWebWorkers: false });
  return api;
};
async function exportAll(data, progress) {
  const { ZipWriter, BlobWriter, BlobReader } = await zip();
  const writer = new ZipWriter(new BlobWriter("application/zip"), { level: 0 });
  const db = await songs(),
    tracks = await db.getAll("songs");
  db.close();
  const files = [];
  async function add(blob) {
    if (!blob?.size)
      throw Error(
        "Missing local file. Reattach missing copies in Edit book before exporting.",
      );
    const item = {
      name: blob.name || "audio",
      type: blob.type,
      size: blob.size,
    };
    const id = files.push(item) - 1;
    progress("Packing file " + (id + 1) + "…");
    await writer.add("media/" + id, new BlobReader(blob), { level: 0 });
    return id;
  }
  const books = [],
    music = [];
  for (const b of data.books) {
    const entry = { ...b };
    if (b.fileId) entry.fileId = await add(await loadFile(b.fileId));
    if (b.coverId) entry.coverId = await add(await loadFile(b.coverId));
    books.push(entry);
  }
  for (const { blob, ...t } of tracks)
    music.push({ ...t, blob: await add(blob) });
  const manifest = {
    format: "Folio/3.5",
    files,
    books,
    music,
    notes: data.notes,
    journal: journal(),
    rhythm: getRhythm(),
    view: JSON.parse(localStorage.getItem(viewKey) || "{}"),
    player: JSON.parse(localStorage.getItem(musicKey) || "{}"),
  };
  await writer.add(
    "folio.json",
    new BlobReader(new Blob([JSON.stringify(manifest)])),
  );
  const a = document.createElement("a");
  a.href = URL.createObjectURL(await writer.close());
  a.download = "Folio-backup-" + day() + ".zip";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 60000);
}
async function restore(file, data, valid, progress) {
  const { ZipReader, BlobReader, BlobWriter } = await zip();
  const reader = new ZipReader(new BlobReader(file)),
    staged = [];
  try {
    const entries = new Map(
      (await reader.getEntries()).map((e) => [e.filename, e]),
    );
    async function read(path, type, size) {
      const e = entries.get(path);
      if (
        !e ||
        e.encrypted ||
        e.compressionMethod !== 0 ||
        e.uncompressedSize > file.size ||
        e.uncompressedSize !== e.compressedSize ||
        (size != null && e.uncompressedSize !== size)
      )
        throw Error();
      return e.getData(new BlobWriter(type), { checkSignature: true });
    }
    if (!(entries.get("folio.json")?.uncompressedSize < 16000000))
      throw Error();
    const d = JSON.parse(
      await (await read("folio.json", "application/json")).text(),
    );
    if (
      ![
        "Folio/1.9",
        "Folio/2.0",
        "Folio/2.5",
        "Folio/2.8",
        "Folio/3.5",
      ].includes(d.format) ||
      !validRhythm(d.rhythm) ||
      !validExtra(d.journal) ||
      !Array.isArray(d.files) ||
      !Array.isArray(d.music) ||
      !d.music.every(
        (t) =>
          typeof t.id === "string" &&
          typeof t.title === "string" &&
          typeof t.name === "string" &&
          (t.ambient === undefined || typeof t.ambient === "boolean") &&
          t.length > 0,
      ) ||
      new Set(d.music.map((t) => t.id)).size !== d.music.length
    )
      throw Error();
    const library = {
      books: d.books.map((b) => ({
        ...b,
        fileId: b.fileId != null ? crypto.randomUUID() : undefined,
        coverId: b.coverId != null ? crypto.randomUUID() : undefined,
      })),
      notes: d.notes,
    };
    if (!valid(library)) throw Error();
    if (
      !confirm(
        "Replace this library, progress, saved music and settings with " +
          d.books.length +
          " books, " +
          d.notes.length +
          " notes, " +
          d.journal.marks.length +
          " lab entries, " +
          (d.journal.work?.length || 0) +
          " writing entries and " +
          d.music.length +
          " songs? Folio will reload.",
      )
    )
      return;
    let index = 0;
    async function get(i) {
      const f = d.files[i];
      if (
        !Number.isInteger(i) ||
        !f?.size ||
        typeof f.name !== "string" ||
        typeof f.type !== "string"
      )
        throw Error();
      progress("Checking file " + ++index + " of " + d.files.length + "…");
      return new File([await read("media/" + i, f.type, f.size)], f.name, {
        type: f.type,
      });
    }
    for (const [n, b] of library.books.entries()) {
      for (const key of ["fileId", "coverId"])
        if (b[key]) {
          const media = await get(d.books[n][key]);
          await storeFile(b[key], media);
          staged.push(b[key]);
        }
    }
    const tracks = [];
    for (const t of d.music) tracks.push({ ...t, blob: await get(t.blob) });
    const updates = {
      [libraryKey]: library,
      [extraKey]: d.journal,
      [rhythmKey]: d.rhythm,
      [viewKey]: d.view || {},
      [musicKey]: d.player || {},
    };
    const before = Object.keys(updates).map((k) => [
      k,
      localStorage.getItem(k),
    ]);
    const db = await songs();
    try {
      for (const [k, v] of Object.entries(updates))
        localStorage.setItem(k, JSON.stringify(v));
      const tx = db.transaction("songs", "readwrite");
      await Promise.all([
        tx.store.clear(),
        ...tracks.map((t) => tx.store.put(t)),
        tx.done,
      ]);
    } catch (err) {
      before.forEach(([k]) => localStorage.removeItem(k));
      before.forEach(([k, v]) => {
        if (v !== null) localStorage.setItem(k, v);
      });
      throw err;
    } finally {
      db.close();
    }
    staged.length = 0;
    await Promise.allSettled(
      data.books
        .flatMap((b) => [b.fileId, b.coverId, b.fileId && "thumb-" + b.fileId])
        .filter(Boolean)
        .map(removeFile),
    );
    window.dispatchEvent(new Event("folio-restored"));
    location.reload();
  } finally {
    await Promise.allSettled(staged.map(removeFile));
    await reader.close();
  }
}
export function Archive({ data, valid, lock }) {
  const [busy, progress] = useState(""),
    [error, say] = useState("");
  async function run(file) {
    lock(true);
    progress("Preparing…");
    say("");
    try {
      if (file) await restore(file, data, valid, progress);
      else {
        await exportAll(data, progress);
        toast("Full backup download started");
      }
    } catch (err) {
      say(
        file
          ? "Restore failed. Check the Folio ZIP and available storage. Your library has been kept."
          : err.message?.startsWith("Missing local")
            ? err.message
            : "Backup failed. Check storage and try again.",
      );
    } finally {
      lock(false);
      progress("");
    }
  }
  return (
    <>
      <p>
        Full backups include XP, badges, streaks, skills, books, covers, notes,
        writing, goals, playlists and songs. Store your ZIP privately. It is not
        encrypted.
      </p>
      <button disabled={!!busy} onClick={() => run()}>
        <Download />
        Save full backup (.zip)
      </button>
      <button
        disabled={!!busy}
        onClick={() => document.getElementById("fullRestore").click()}
      >
        <Upload />
        Restore full backup
      </button>
      <input
        type="file"
        hidden
        id="fullRestore"
        accept=".zip,application/zip"
        onChange={(e) => {
          const file = e.target.files[0];
          e.target.value = "";
          if (file) run(file);
        }}
      />
      {(busy || error) && <p role="status">{busy || error}</p>}
    </>
  );
}
