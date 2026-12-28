import { readFileSync as read, readdirSync as list } from "node:fs";
import assert from "node:assert/strict";
const worker = read("docs/sw.js", "utf8");
const html = read("docs/index.html", "utf8");
const manifest = JSON.parse(read("docs/app.webmanifest"));
assert.equal(manifest.start_url, "./");
for (const path of list("docs", { recursive: true, withFileTypes: true })
  .filter((x) => x.isFile())
  .map((x) => (x.parentPath + "/" + x.name).slice(5))) {
  assert(
    read(path).equals(read("docs/" + path)),
    path + " differs from the root build",
  );
  if (path !== "sw.js")
    assert(worker.includes(path), "Missing offline path " + path);
  if (path.startsWith("assets/index-"))
    assert(html.includes(path), "Missing entry point " + path);
}
for (const icon of manifest.icons) assert(read("docs/" + icon.src).length > 0);
console.log("Verified root build, offline paths, icons and entry points.");
