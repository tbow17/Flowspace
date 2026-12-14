import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
const files = readdirSync("dist", { recursive: true, withFileTypes: true })
  .filter((f) => f.isFile() && f.name !== "sw.js")
  .map((f) => f.parentPath.slice(4) + "/" + f.name)
  .sort();
const hash = createHash("sha256");
for (const file of files) hash.update(readFileSync("dist" + file));
writeFileSync(
  "dist/sw.js",
  `
const prefix='flowspace-'+self.registration.scope+'-',cache=prefix+'${hash.digest("hex")}'
const urls=${JSON.stringify(["./", ...files.map((f) => "." + f)])}.map(f=>new URL(f,self.registration.scope).href)
self.addEventListener('install',e=>e.waitUntil(caches.open(cache).then(c=>c.addAll(urls))))
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith(prefix)&&k!==cache).map(k=>caches.delete(k)))).then(()=>self.clients.claim())))
self.addEventListener('fetch',e=>{
 const url=new URL(e.request.url);url.hash='';if(e.request.mode==='navigate')url.search='';if(e.request.method==='GET'&&urls.includes(url.href))e.respondWith(caches.open(cache).then(c=>c.match(url.href,{ignoreVary:true})).then(hit=>hit||fetch(e.request)))
})
`,
);
