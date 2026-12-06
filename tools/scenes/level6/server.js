// Level 6 location renderer: serves locations.html and saves what it renders into the repo.
//   node tools/scenes/level6/server.js
//   open http://localhost:8765/locations.html?loc=xmas_forest   (lemonade_river | gingerbread_town | marzipan_castle)
// <loc>.glb -> assets/models/, *_preview.png and *_overview.png -> docs/locations/level6/, everything else -> assets/bg/
const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = +process.env.PORT || 8765;
const HERE = __dirname;
const ROOT = path.resolve(HERE, '../../..');
const DIRS = { glb: path.join(ROOT, 'assets/models'), docs: path.join(ROOT, 'docs/locations/level6'), bg: path.join(ROOT, 'assets/bg') };

http.createServer((req, res) => {
  const url = new URL(req.url, 'http://x');
  if (req.method === 'POST' && url.pathname === '/save') {
    const name = path.basename(url.searchParams.get('loc') || '');
    if (!/^[a-z0-9_]+\.(glb|png|json)$/.test(name)) { res.statusCode = 400; return res.end('bad name'); }
    const dir = name.endsWith('.glb') ? DIRS.glb : /_(preview|overview)\.png$/.test(name) ? DIRS.docs : DIRS.bg;
    fs.mkdirSync(dir, { recursive: true });
    const chunks = [];
    req.on('data', c => chunks.push(c));
    req.on('end', () => {
      const buf = Buffer.concat(chunks);
      if ((req.headers['content-type'] || '').includes('octet-stream')) fs.writeFileSync(path.join(dir, name), buf);
      else {
        const body = buf.toString('utf8'), m = body.match(/^data:image\/png;base64,/);
        fs.writeFileSync(path.join(dir, name), m ? Buffer.from(body.slice(m[0].length), 'base64') : body);
      }
      res.end('ok');
    });
    return;
  }
  const file = path.join(HERE, path.basename(decodeURIComponent(url.pathname)) || 'locations.html');
  fs.readFile(file, (err, data) => {
    if (err) { res.statusCode = 404; return res.end('not found'); }
    res.setHeader('Content-Type', file.endsWith('.html') ? 'text/html' : 'application/octet-stream');
    res.setHeader('Cache-Control', 'no-store');
    res.end(data);
  });
}).listen(PORT, () => console.log(`level 6 renderer on http://localhost:${PORT}/locations.html?loc=xmas_forest`));
