// Turns the exported website into one that can be added to a Home Screen, opens offline and works on GitHub Pages.
import { createHash } from 'node:crypto';
import { copyFileSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';

const out = process.argv[2] ?? 'dist', base = `${process.env.BASE_PATH ?? ''}/`;
const { name } = JSON.parse(readFileSync('app.json', 'utf8')).expo;
for (const size of [180, 192, 512]) copyFileSync(`assets/web-icon-${size}.png`, join(out, `icon-${size}.png`));
writeFileSync(join(out, 'manifest.webmanifest'), JSON.stringify({
  name, short_name: name, id: base, start_url: base, scope: base, display: 'standalone', background_color: '#13302F', theme_color: '#13302F',
  icons: [192, 512].map(s => ({ src: `icon-${s}.png`, sizes: `${s}x${s}`, type: 'image/png' })),
}));
const page = join(out, 'index.html');
let html = readFileSync(page, 'utf8');
const viewport = /<meta name="viewport"[^>]*>/;
if (!viewport.test(html) || !html.includes('</head>')) throw new Error('The exported page changed shape. Update scripts/finish-web.mjs.');
html = html.replace(viewport, '<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />').replace('</head>', `
    <link rel="manifest" href="${base}manifest.webmanifest" />
    <link rel="apple-touch-icon" href="${base}icon-180.png" />
    <meta name="apple-mobile-web-app-capable" content="yes" />
    <meta name="mobile-web-app-capable" content="yes" />
    <meta name="apple-mobile-web-app-title" content="${name}" />
    <meta name="apple-mobile-web-app-status-bar-style" content="default" />
    <meta name="robots" content="noindex" />
    <script>if ('serviceWorker' in navigator) addEventListener('load', () => navigator.serviceWorker.register('${base}sw.js', { scope: '${base}' }).catch(e => console.warn(e)));</script>
</head>`);
writeFileSync(page, html);

const files = readdirSync(out, { recursive: true, withFileTypes: true }).filter(f => f.isFile()).map(f => relative(out, join(f.parentPath, f.name))).filter(f => !['index.html', '404.html', 'metadata.json', 'sw.js'].includes(f)).sort();
const version = createHash('sha256');
for (const f of ['index.html', ...files]) version.update(f).update(readFileSync(join(out, f)));
const worker = readFileSync('src/web/service-worker.js', 'utf8').replace("FILES = [], VERSION = ''", () => `FILES = ${JSON.stringify(['./', ...files])}, VERSION = '${version.digest('hex').slice(0, 12)}'`);
if (worker.includes('FILES = []')) throw new Error('The service worker changed shape. Update scripts/finish-web.mjs.');
writeFileSync(join(out, 'sw.js'), worker);
// GitHub Pages answers an unknown address with 404.html, and the app then opens the right screen itself.
copyFileSync(page, join(out, '404.html'));
