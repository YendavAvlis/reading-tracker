import React, { useState, useEffect } from "react";
import { Star, ImagePlus } from "lucide-react";
import { loadFile, storeFile, openBook } from "./books";
import { toast } from "./Rhythm";

export function shelves(b) {
  return [
    ...new Set(
      (b.shelves || "")
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean),
    ),
  ];
}
export async function thumbnail(image) {
  const bitmap = await createImageBitmap(image);
  try {
    const c = document.createElement("canvas"),
      factor = Math.min(1, 400 / bitmap.width, 600 / bitmap.height);
    c.width = Math.max(1, bitmap.width * factor);
    c.height = Math.max(1, bitmap.height * factor);
    c.getContext("2d").drawImage(bitmap, 0, 0, c.width, c.height);
    return await new Promise((resolve) =>
      c.toBlob(
        (b) => resolve(new File([b], "cover.jpg", { type: "image/jpeg" })),
        "image/jpeg",
        0.85,
      ),
    );
  } finally {
    bitmap.close();
  }
}
export async function coverOf(doc) {
  if (!doc.pdf) return thumbnail(await doc.cover());
  const p = await doc.pdf.getPage(1),
    base = p.getViewport({ scale: 1 }),
    viewport = p.getViewport({
      scale: Math.min(400 / base.width, 600 / base.height),
    });
  const c = document.createElement("canvas");
  c.width = viewport.width;
  c.height = viewport.height;
  await p.render({ canvas: c, canvasContext: c.getContext("2d"), viewport })
    .promise;
  return thumbnail(c);
}
let queue = Promise.resolve();
export function Picture({ b, children }) {
  const [src, set] = useState("");
  useEffect(() => {
    let stale = false,
      url;
    set("");
    function show(f) {
      if (f && !stale) {
        url = URL.createObjectURL(f);
        set(url);
      }
    }
    if (b.preview) show(b.preview);
    else if (b.coverId)
      loadFile(b.coverId)
        .then(show)
        .catch(() => {});
    else if (b.fileId && !b.styled) {
      // Upgrade older imports one at a time to limit memory use on phones.
      queue = queue
        .then(async () => {
          if (stale) return;
          const id = "thumb-" + b.fileId,
            cached = await loadFile(id);
          if (cached) return show(cached);
          const file = await loadFile(b.fileId);
          if (!file || stale) return;
          const doc = await openBook(file);
          try {
            const cover = await coverOf(doc);
            show(cover);
            await storeFile(id, cover);
          } finally {
            doc.close?.();
          }
        })
        .catch(() => {});
    }
    return () => {
      stale = true;
      if (url) URL.revokeObjectURL(url);
    };
  }, [b.preview, b.coverId, b.fileId, b.styled]);
  return src ? (
    <div className="cover">
      <img src={src} alt="" />
    </div>
  ) : (
    children
  );
}

export function Details({ b, book, working, importing }) {
  return (
    <>
      <label>
        Collections{" "}
        <input
          placeholder="Space opera, Writing research"
          value={b.shelves || ""}
          maxLength={260}
          onChange={(e) => book({ ...b, shelves: e.target.value })}
        />
        <small>Separate shelf names with commas.</small>
      </label>
      <div>
        <label>Your rating</label>
        <div className="stars">
          {[1, 2, 3, 4, 5].map((i) => (
            <button
              key={i}
              type="button"
              aria-label={i + " stars"}
              aria-pressed={i <= b.rating}
              onClick={() => book({ ...b, rating: b.rating === i ? 0 : i })}
            >
              <Star fill={i <= b.rating ? "currentColor" : "none"} />
            </button>
          ))}
        </div>
      </div>
      <label>
        Review
        <textarea
          rows={3}
          value={b.review || ""}
          placeholder="What stayed with you?"
          onChange={(e) => book({ ...b, review: e.target.value })}
        />
      </label>
      <div className="row">
        <label className="customCover">
          <ImagePlus /> Upload cover
          <input
            hidden
            type="file"
            accept="image/*"
            disabled={importing}
            onChange={async (e) => {
              const file = e.target.files[0];
              if (!file) return;
              e.target.value = "";
              working(true);
              try {
                const preview = await thumbnail(file);
                book((prev) => ({
                  ...prev,
                  preview,
                  styled: false,
                  coverId: undefined,
                }));
              } catch {
                toast("Choose a readable cover image.", "error");
              } finally {
                working(false);
              }
            }}
          />
        </label>
        {(b.preview || b.coverId || (b.fileId && !b.styled)) && (
          <Picture b={b} />
        )}
      </div>
    </>
  );
}
