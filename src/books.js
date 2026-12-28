import { openDB } from "idb";
import { unzipSync, strFromU8 } from "fflate";
import workerURL from "pdfjs-dist/build/pdf.worker.min.mjs?url";

const db = () =>
  openDB("folio-books:" + new URL(".", location.href).pathname, 1, {
    upgrade(db) {
      db.createObjectStore("files");
    },
  });
async function access(method, ...args) {
  const connection = await db();
  try {
    return await connection[method]("files", ...args);
  } finally {
    connection.close();
  }
}
export const loadFile = (id) => access("get", id);
export const storeFile = async (id, file) =>
  access(
    "put",
    new File([await file.arrayBuffer()], file.name, { type: file.type }),
    id,
  );
export const removeFile = (id) => access("delete", id);
export const unit = (b) => (b.format === "EPUB" ? "Section" : "Page");
export const accept = ".pdf,.epub,application/pdf,application/epub+zip";

function xml(bytes) {
  if (!bytes) throw Error("Missing EPUB content");
  const decode = document.createElement("textarea");
  let text = strFromU8(bytes).replace(/&[a-zA-Z][a-zA-Z0-9]+;/g, (entity) => {
    if (["&amp;", "&lt;", "&gt;", "&quot;", "&apos;"].includes(entity))
      return entity;
    decode.innerHTML = entity;
    return Array.from(
      decode.value,
      (char) => "&#" + char.codePointAt(0) + ";",
    ).join("");
  });
  let d = new DOMParser().parseFromString(text, "application/xml");
  if (d.querySelector("parsererror")) throw Error("Invalid EPUB content");
  return d;
}
function relative(base, ref) {
  let url = new URL(ref, new URL(base, "https://book.invalid/"));
  if (url.origin !== "https://book.invalid") return null;
  return decodeURIComponent(url.pathname.slice(1));
}
const elements = (doc, tag) => Array.from(doc.getElementsByTagNameNS("*", tag));
function epub(bytes) {
  function extract(path, limit = 8) {
    if (!path) return;
    let result = unzipSync(bytes, {
      filter: (entry) => {
        if (entry.name !== path) return false;
        if (entry.originalSize > limit * 1024 * 1024)
          throw Error("Oversized section");
        return true;
      },
    });
    return result[path];
  }
  const root = elements(
    xml(extract("META-INF/container.xml")),
    "rootfile",
  )[0].getAttribute("full-path");
  const pkg = xml(extract(root));
  const items = new Map(
    elements(pkg, "item").map((el) => [
      el.id,
      relative(root, el.getAttribute("href")),
    ]),
  );
  const sections = elements(pkg, "itemref")
    .map((el) => items.get(el.getAttribute("idref")))
    .filter(Boolean);
  if (!sections.length) throw Error("No readable sections");
  function chapter(index, plain = false) {
    const path = sections[index - 1],
      doc = xml(extract(path));
    const body = elements(doc, "body")[0];
    if (!body) throw Error("Missing section");
    const fragment = document.createDocumentFragment();
    const allowed = new Set(
      "h1 h2 h3 h4 h5 h6 p div hr blockquote br i b strong em sup sub ul ol li pre code small table tr td th figure figcaption".split(
        " ",
      ),
    );
    let images = 0;
    function render(parent, node) {
      if (node.nodeType === 3) {
        parent.append(document.createTextNode(node.data));
        return;
      }
      if (node.nodeType !== 1) return;
      const tag = node.localName.toLowerCase();
      if (
        [
          "style",
          "link",
          "script",
          "object",
          "iframe",
          "embed",
          "form",
          "audio",
          "video",
          "noscript",
        ].includes(tag) ||
        node.hasAttribute("hidden")
      )
        return;
      if (tag === "img" || tag === "image") {
        const src =
          node.getAttribute("src") ||
          node.getAttribute("href") ||
          node.getAttribute("xlink:href");
        if (plain || !src || ++images > 40) return;
        const file = relative(path, src);
        if (!file || !/[.](png|jpe?g|gif|webp|avif)$/i.test(file)) return;
        const data = extract(file, 15);
        if (!data) return;
        const img = document.createElement("img");
        img.alt = node.getAttribute("alt") || "";
        img.src = URL.createObjectURL(new Blob([data]));
        img.onload = img.onerror = () => URL.revokeObjectURL(img.src);
        parent.append(img);
        return;
      }
      const out = document.createElement(allowed.has(tag) ? tag : "span");
      for (const child of node.childNodes) render(out, child);
      parent.append(out);
    }
    for (const child of body.childNodes) render(fragment, child);
    if (
      !plain &&
      !fragment.textContent.trim() &&
      !fragment.querySelector("img")
    )
      fragment.append(
        "This section has no readable text. Try the next section.",
      );
    return fragment;
  }
  return {
    title: elements(pkg, "title")[0]?.textContent,
    author: elements(pkg, "creator")
      .map((el) => el.textContent)
      .join(", "),
    total: sections.length,
    format: "EPUB",
    chapter,
    cover() {
      const meta = elements(pkg, "meta")
        .find((m) => m.getAttribute("name") === "cover")
        ?.getAttribute("content");
      const file =
        items.get(meta) ||
        items.get(
          elements(pkg, "item").find((m) =>
            m.getAttribute("properties")?.split(/\s+/).includes("cover-image"),
          )?.id,
        );
      if (file) return new Blob([extract(file, 15)]);
      const first = chapter(1).querySelector("img");
      return first && fetch(first.src).then((r) => r.blob());
    },
    contents() {
      const manifest = elements(pkg, "item");
      const nav = manifest.find((m) =>
        m.getAttribute("properties")?.split(/\s+/).includes("nav"),
      );
      const file = items.get(
        nav?.id ||
          manifest.find(
            (m) => m.getAttribute("media-type") === "application/x-dtbncx+xml",
          )?.id,
      );
      if (!file) return [];
      const root = xml(extract(file));
      const toc =
        elements(root, "nav").find(
          (n) => n.getAttribute("epub:type") === "toc",
        ) ||
        elements(root, "nav")[0] ||
        root;
      return elements(toc, nav ? "a" : "navPoint")
        .map((n) => {
          const ref = nav
            ? n.getAttribute("href")
            : elements(n, "content")[0]?.getAttribute("src");
          const label = (nav ? n : elements(n, "text")[0])?.textContent.trim();
          return { page: sections.indexOf(relative(file, ref)) + 1, label };
        })
        .filter((x) => x.page && x.label);
    },
  };
}
export async function openBook(file) {
  if (!file || !file.size) throw Error("Empty file");
  const bytes = new Uint8Array(await file.arrayBuffer());
  if (/\.epub$/i.test(file.name) || file.type === "application/epub+zip") {
    const doc = epub(bytes);
    doc.chapter(1);
    return doc;
  }
  if (!/\.pdf$/i.test(file.name) && file.type !== "application/pdf")
    throw Error("Unsupported format");
  const pdfjs = await import("pdfjs-dist");
  pdfjs.GlobalWorkerOptions.workerSrc = workerURL;
  const task = pdfjs.getDocument({
    data: bytes,
    wasmUrl: new URL("./decoders/", location.href).href,
    isEvalSupported: false,
    enableXfa: false,
  });
  try {
    const pdf = await task.promise;
    const { info } = await pdf.getMetadata().catch(() => ({ info: {} }));
    return {
      title: info.Title,
      author: info.Author,
      total: pdf.numPages,
      format: "PDF",
      pdf,
      TextLayer: pdfjs.TextLayer,
      close: () => task.destroy(),
    };
  } catch (e) {
    await task.destroy();
    throw e;
  }
}
export function issue(e) {
  if (e.name === "PasswordException")
    return "This PDF requires a password. Choose an unprotected copy.";
  if (e.name === "QuotaExceededError")
    return "Storage is full. Free some space and try again.";
  return "Could not open this file. Choose a valid, unprotected PDF or EPUB.";
}
