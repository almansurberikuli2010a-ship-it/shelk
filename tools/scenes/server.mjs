// Scene builder server: serves the repo root and saves exported .glb files.
//   node tools/scenes/server.mjs   then open http://localhost:5181/tools/scenes/?scene=living_room
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const OUT = path.join(ROOT, "assets", "models");
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".glb": "model/gltf-binary", ".json": "application/json", ".png": "image/png", ".css": "text/css" };
const PORT = +process.env.PORT || 5181;

http.createServer((req, res) => {
  const url = decodeURIComponent(req.url.split("?")[0]);
  if (req.method === "PUT" && url.startsWith("/save/")) {
    const name = path.basename(url);
    if (!/^[a-z0-9_]+\.(glb|png)$/.test(name)) { res.writeHead(400).end("bad name"); return; }
    const chunks = [];
    req.on("data", c => chunks.push(c)).on("end", () => {
      fs.writeFileSync(path.join(OUT, name), Buffer.concat(chunks));
      res.writeHead(200).end("ok " + name);
    });
    return;
  }
  const file = path.join(ROOT, url.endsWith("/") ? url + "index.html" : url);
  if (!file.startsWith(ROOT) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404).end("not found"); return; }
  res.writeHead(200, { "Content-Type": TYPES[path.extname(file)] || "application/octet-stream", "Cache-Control": "no-store" });
  fs.createReadStream(file).pipe(res);
}).listen(PORT, () => console.log(`scene builder on http://localhost:${PORT}/tools/scenes/`));
