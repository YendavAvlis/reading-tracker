import React, { useState, useEffect, useRef } from "react";
import {
  ChevronLeft,
  ChevronRight,
  X,
  PenLine,
  Minus,
  Plus,
} from "lucide-react";
import { loadFile, openBook, issue, unit } from "./books";
import "./reader.css";
export default function Reader({ book, onPosition, close, onNote, edit }) {
  const [doc, setDoc] = useState(null),
    [error, fail] = useState(""),
    [page, turn] = useState(book.page || 1),
    [zoom, scale] = useState(1),
    [busy, loading] = useState(true);
  const area = useRef(),
    paper = useRef(),
    dialog = useRef(),
    position = useRef(book.offset || 0);
  useEffect(() => {
    const el = dialog.current;
    el.showModal();
    document.body.style.overflow = "hidden";
    let stale = false,
      opened;
    (async () => {
      try {
        const file = await loadFile(book.fileId);
        if (stale) return;
        if (!file) {
          fail(
            "This copy is missing from your device. Edit the book and attach the original file again.",
          );
          return;
        }
        opened = await openBook(file);
        if (stale) opened.close?.();
        else setDoc(opened);
      } catch (e) {
        if (!stale) fail(issue(e));
      }
    })();
    return () => {
      stale = true;
      opened?.close?.();
      document.body.style.overflow = "";
    };
  }, []);
  useEffect(() => {
    if (!doc) return;
    let stale = false,
      task;
    const frame = area.current,
      out = paper.current;
    loading(true);
    fail("");
    (async () => {
      try {
        if (doc.pdf) {
          const p = await doc.pdf.getPage(page);
          if (stale) return;
          const canvas = document.createElement("canvas");
          const base = p.getViewport({ scale: 1 });
          const width = Math.min(920, frame.clientWidth - 16) * zoom;
          const factor = Math.min(
            (width / base.width) * Math.max(2, devicePixelRatio),
            Math.sqrt(10000000 / (base.width * base.height)),
          );
          const viewport = p.getViewport({ scale: factor });
          canvas.width = viewport.width;
          canvas.height = viewport.height;
          canvas.style.width = width + "px";
          task = p.render({
            canvas,
            canvasContext: canvas.getContext("2d"),
            viewport,
          });
          await task.promise;
          if (stale) return;
          out.replaceChildren(canvas);
        } else {
          out.style.fontSize = zoom * 1.16 + "rem";
          out.replaceChildren(doc.chapter(page));
        }
        frame.scrollLeft = 0;
        frame.scrollTop =
          position.current *
          Math.max(0, frame.scrollHeight - frame.clientHeight);
        onPosition(page, position.current);
      } catch (e) {
        if (!stale)
          fail(
            "Unable to display this " +
              unit(book).toLowerCase() +
              ". Try the next one or attach another copy.",
          );
      } finally {
        if (!stale) loading(false);
      }
    })();
    return () => {
      stale = true;
      task?.cancel();
    };
  }, [doc, page, zoom]);
  function jump(p) {
    if (p !== page) {
      position.current = 0;
      turn(p);
    }
  }
  function remember() {
    if (busy || error) return;
    const el = area.current;
    position.current =
      el.scrollTop / Math.max(1, el.scrollHeight - el.clientHeight);
    onPosition(page, position.current);
  }
  return (
    <dialog ref={dialog} className="reader" onCancel={close}>
      <div className="row">
        <button onClick={close} aria-label="Close reader">
          <X />
        </button>
        <strong>{book.title}</strong>
        <button
          aria-label="Smaller"
          disabled={zoom <= 0.8}
          onClick={() => scale((z) => +(z - 0.2).toFixed(1))}
        >
          <Minus />
        </button>
        <button
          aria-label="Larger"
          disabled={zoom >= 3}
          onClick={() => scale((z) => +(z + 0.2).toFixed(1))}
        >
          <Plus />
        </button>
        <button
          aria-label="Add reading note"
          disabled={!doc || busy}
          onClick={() => onNote(page)}
        >
          <PenLine />
        </button>
      </div>
      {error && (
        <div role="alert">
          {error}
          <button onClick={edit}>Edit book</button>
        </div>
      )}
      {busy && !error && <div role="status">Opening {book.format}…</div>}
      <div className="scroll" ref={area} onScroll={remember}>
        <div
          ref={paper}
          className={book.format}
          style={{ visibility: error || busy ? "hidden" : "visible" }}
        />
      </div>
      {doc && (
        <div className="row">
          <button
            aria-label="Previous"
            disabled={page <= 1}
            onClick={() => jump(page - 1)}
          >
            <ChevronLeft />
          </button>
          <form
            key={page}
            onSubmit={(e) => {
              e.preventDefault();
              jump(+e.target.elements.num.value);
              document.activeElement.blur();
            }}
          >
            {unit(book)}{" "}
            <input
              aria-label="Go to"
              name="num"
              required
              type="number"
              inputMode="numeric"
              min={1}
              max={doc.total}
              defaultValue={page}
              onFocus={(e) => e.target.select()}
            />{" "}
            of {doc.total}
          </form>
          {page < doc.total ? (
            <button aria-label="Next" onClick={() => jump(page + 1)}>
              <ChevronRight />
            </button>
          ) : (
            <button
              className="primary"
              onClick={() => {
                onPosition(page, position.current, true);
                close();
              }}
            >
              Finish
            </button>
          )}
        </div>
      )}
    </dialog>
  );
}
