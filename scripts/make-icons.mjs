// Draws the app icon, splash mark and favicon from one shape: a lamp in a lit archway on a dark hill.
import { chromium } from '@playwright/test';

const window_ = (scale, color) => `<g transform="translate(512 ${color ? 512 : 500}) scale(${scale}) translate(-512 -512)">
  <path d="M332 800V452a180 180 0 0 1 360 0v348Z" fill="${color ?? '#FFD27A'}"/>
  <path d="M512 356v70" stroke="${color ? '#000' : '#13302F'}" stroke-width="22"/>
  <path d="M452 426h120l46 84-34 132H440l-34-132Z" fill="${color ? '#000' : '#8A2B45'}"/>
  <path d="M512 470c34 44 50 66 50 96a50 50 0 0 1-100 0c0-30 16-52 50-96Z" fill="${color ?? '#FFF1CF'}"/></g>`;
const hill = '<path d="M0 760c190-110 400-120 620-60 160 44 280 40 404-10v334H0Z" fill="#0C2221"/><path d="M452 1024c20-90 40-150 60-226h110c-10 90-60 150-70 226Z" fill="#8A2B45"/>';
const svg = (inner, bg) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024" width="100%" height="100%"><defs><radialGradient id="g"><stop offset="0" stop-color="#FFD27A" stop-opacity=".55"/><stop offset="1" stop-color="#FFD27A" stop-opacity="0"/></radialGradient></defs>${bg ? `<rect width="1024" height="1024" fill="${bg}"/>` : ''}${inner}</svg>`;
const glow = '<circle cx="512" cy="520" r="470" fill="url(#g)"/>';
const files = [
  ['icon.png', 1024, svg(`${glow}${hill}${window_(1)}`, '#13302F')],
  ...[180, 192, 512].map(n => [`web-icon-${n}.png`, n, svg(`${glow}${hill}${window_(1)}`, '#13302F')]),
  ['favicon.png', 48, svg(window_(1.35), '#13302F')],
  ['splash-icon.png', 1024, svg(window_(1.3))],
  ['android-icon-foreground.png', 512, svg(`${glow}${window_(0.82)}`)],
  ['android-icon-monochrome.png', 432, svg(`<mask id="m"><rect width="1024" height="1024" fill="#000"/>${window_(0.82, '#fff')}</mask><rect width="1024" height="1024" fill="#fff" mask="url(#m)"/>`)],
];
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
for (const [name, size, body] of files) {
  const page = await browser.newPage({ viewport: { width: size, height: size } });
  await page.setContent(`<style>*{margin:0}</style>${body}`);
  await page.screenshot({ path: `assets/${name}`, omitBackground: true });
  await page.close();
}
await browser.close();
