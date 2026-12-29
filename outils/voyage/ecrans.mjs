// Refait les écrans des téléphones 3D à partir de src/components/Ecran.astro,
// dans les dix langues : public/voyage/ecrans/*.webp et src/accueil/bulles.json.
// Usage : node outils/voyage/ecrans.mjs   (Playwright : PLAYWRIGHT=/chemin/vers/playwright)
import { execSync } from 'node:child_process';
import { copyFileSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join, extname } from 'node:path';
import sharp from 'sharp';
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT || 'playwright');
const page = 'src/pages/[atelier].astro', dist = join(tmpdir(), 'atelier-ecrans');
copyFileSync('outils/voyage/atelier.astro', page);
try { execSync(`npx astro build --outDir ${dist}`, { stdio: 'ignore' }); } finally { rmSync(page); }
const TYPES = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.woff2': 'font/woff2' };
const s = createServer(async (q, r) => { let u = decodeURI(q.url.split('?')[0]); if (u.endsWith('/')) u += 'index.html'; try { const b = await readFile(dist + u); r.setHeader('content-type', TYPES[extname(u)] ?? 'application/octet-stream'); r.end(b); } catch { r.statusCode = 404; r.end(); } }).listen(4399);
const nav = await chromium.launch(), p = await nav.newPage({ viewport: { width: 1300, height: 1100 }, deviceScaleFactor: 2 });
mkdirSync('src/accueil', { recursive: true }); mkdirSync('public/voyage/ecrans', { recursive: true });
const bulles = {};
for (const l of ['fr', 'en', 'de', 'es', 'it', 'pt', 'ru', 'zh', 'ar', 'hi']) {
  await p.goto(`http://localhost:4399/atelier-${l}/`); await p.evaluate(() => document.fonts.ready);
  const rects = await p.evaluate(() => { const f = (id, el) => { const a = document.getElementById(id).getBoundingClientRect(), b = el.getBoundingClientRect(); return [(b.left - a.left) / a.width, (b.top - a.top) / a.height, b.width / a.width, b.height / a.height].map((x) => +x.toFixed(4)); }; return [...[...document.querySelectorAll('#rec .historique .bulle, #rec .a1, #rec .a2')].map((e) => f('rec', e)), f('env', document.querySelector('#env .a2'))]; });
  // Les cinq bulles, détourées, empilées dans une seule image.
  const els = [...await p.$$('#rec .historique .bulle, #rec .a1, #rec .a2'), await p.$('#env .a2')];
  await p.addStyleTag({ content: '.seul .ecran, .seul .tel { background: none !important; }' }); await p.evaluate(() => document.documentElement.classList.add('seul'));
  const im = []; for (const e of els) im.push(await e.screenshot({ omitBackground: true }));
  const m = await Promise.all(im.map((b) => sharp(b).metadata())), W = Math.max(...m.map((x) => x.width)), H = m.reduce((a, x) => a + x.height + 4, 0);
  let y = 0; const comp = m.map((x, i) => { const o = { input: im[i], left: 0, top: y }; y += x.height + 4; return o; });
  await sharp({ create: { width: W, height: H, channels: 4, background: { r: 255, g: 255, b: 255, alpha: 0 } } }).composite(comp).webp({ quality: 88, alphaQuality: 90 }).toFile(`public/voyage/ecrans/bulles-${l}.webp`);
  bulles[l] = m.map((x, i) => ({ r: rects[i], uv: [0, comp[i].top / H, x.width / W, x.height / H].map((v) => +v.toFixed(5)) }));
  await p.evaluate(() => { document.documentElement.classList.remove('seul'); document.documentElement.classList.add('nu'); });
  for (const id of ['env', 'rec', 'complet', 'appel', 'appel2']) await sharp(await (await p.$('#' + id)).screenshot()).resize(720).webp({ quality: 82 }).toFile(`public/voyage/ecrans/${id}-${l}.webp`);
  await p.evaluate(() => document.documentElement.classList.add('vide'));
  await sharp(await (await p.$('#rec')).screenshot()).resize(720).webp({ quality: 82 }).toFile(`public/voyage/ecrans/vide-${l}.webp`);
  if (l === 'fr') await sharp(await (await p.$('#id')).screenshot()).resize(1280).webp({ quality: 86 }).toFile('public/voyage/ecrans/droplet-id.webp');
}
writeFileSync('src/accueil/bulles.json', JSON.stringify(bulles));
await nav.close(); s.close(); rmSync(dist, { recursive: true, force: true });
