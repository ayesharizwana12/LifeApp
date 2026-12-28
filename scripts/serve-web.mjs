// Serves the built website the way GitHub Pages does: from a folder, with 404.html for addresses that are not files.
import { createReadStream, existsSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname, join, normalize, resolve } from 'node:path';

const root = resolve(process.argv[2] ?? 'dist'), port = Number(process.argv[3] ?? 8090), base = process.env.BASE_PATH ?? '';
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.ico': 'image/x-icon', '.png': 'image/png', '.ttf': 'font/ttf', '.otf': 'font/otf' };
createServer((req, res) => {
  const path = normalize(decodeURIComponent(new URL(req.url, 'http://x').pathname));
  let file = path.startsWith(`${base}/`) ? join(root, path.slice(base.length)) : '';
  if (path === `${base}/`) file = join(root, 'index.html');
  const found = file.startsWith(root) && existsSync(file) && statSync(file).isFile();
  if (!found) file = join(root, '404.html');
  res.writeHead(found ? 200 : 404, { 'content-type': types[extname(file)] ?? 'application/octet-stream' });
  createReadStream(file).pipe(res);
}).listen(port, () => console.log(`http://localhost:${port}${base}/`));
