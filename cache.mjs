import fs from "node:fs";
import { createHash } from "node:crypto";
const files = fs
  .readdirSync("docs", { recursive: true })
  .filter((f) => fs.statSync("docs/" + f).isFile() && f !== "sw.js");
let hash = createHash("sha256");
files.forEach((f) => hash.update(fs.readFileSync("docs/" + f)));
fs.writeFileSync(
  "docs/sw.js",
  `const prefix='folio:'+self.registration.scope+':', key=prefix+'${hash.digest("hex").slice(0, 16)}';
self.oninstall=e=>e.waitUntil(caches.open(key).then(c=>c.addAll(${JSON.stringify(files)})).then(()=>self.skipWaiting()))
self.onactivate=e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith(prefix)&&k!==key).map(k=>caches.delete(k)))).then(()=>clients.claim()))
self.onfetch=e=>{if(e.request.method==='GET'&&e.request.url.startsWith(self.registration.scope))e.respondWith(caches.open(key).then(async c=>await c.match(e.request.mode==='navigate'?'index.html':e.request)||fetch(e.request)))}`,
);

// Support Pages repositories configured to publish main at the root.
for (const path of [...files, 'sw.js']) {
  fs.cpSync('docs/' + path, path);
}
