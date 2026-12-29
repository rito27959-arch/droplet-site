// Mesure la largeur de chaque grand titre, en cadratins, dans sa vraie police :
// la page s'en sert pour que « Passe le mot » tienne à l'écran dans les dix langues.
// Usage : node --experimental-strip-types outils/voyage/mesures.mjs   (PLAYWRIGHT=…)
import { writeFileSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT || 'playwright');
const LANGUES = ['fr', 'en', 'de', 'es', 'it', 'pt', 'ru', 'zh', 'ar', 'hi'];
const textes = {}; for (const l of LANGUES) textes[l] = (await import(`../../src/i18n/${l}.ts`))[l].voyage;
const F = '/node_modules/@fontsource-variable/', css = [F + 'bricolage-grotesque/wdth.css', F + 'sofia-sans-condensed/index.css', F + 'noto-sans-arabic/index.css', F + 'noto-sans-devanagari/index.css', '/src/styles/titres-sc.css', '/src/styles/marque.css'];
const s = createServer(async (q, r) => { if (q.url === '/') { r.setHeader('content-type', 'text/html'); return r.end(`<!doctype html><meta charset=utf-8>${css.map((c) => `<link rel=stylesheet href="${c}">`).join('')}`); } try { const b = await readFile('.' + q.url); r.setHeader('content-type', q.url.endsWith('css') ? 'text/css' : 'font/woff2'); r.end(b); } catch { r.statusCode = 404; r.end(); } }).listen(4398);
const nav = await chromium.launch(), p = await nav.newPage(); await p.goto('http://localhost:4398/');
const out = {};
for (const l of LANGUES) out[l] = await p.evaluate(async ([l, v]) => {
  const h = document.documentElement; h.lang = l; h.dir = l === 'ar' ? 'rtl' : 'ltr';
  const mesurer = async (mot, latin) => { const e = document.createElement('span'); e.textContent = mot; e.className = latin ? 'latin' : ''; e.style.cssText = 'position:absolute;white-space:nowrap;font-size:100px;font-family:var(--titres);font-weight:var(--gras);font-stretch:var(--serre);letter-spacing:var(--approche)'; document.body.append(e); const f = getComputedStyle(e); await document.fonts.load(`${f.fontWeight} 100px ${f.fontFamily}`, mot); await document.fonts.ready; const w = e.getBoundingClientRect().width / 100; e.remove(); return +w.toFixed(3); };
  const o = { l: [], f: [] };
  for (const m of v.lignes) o.l.push(await mesurer(m.toLocaleUpperCase(l)));
  for (const f of v.forces) { const lat = /^[A-Za-z ]+$/.test(f.nom) && ['ru', 'ar', 'hi', 'zh'].includes(l), r = []; for (const m of f.nom.split(' ')) r.push(await mesurer(m, lat)); o.f.push(r); }
  return o;
}, [l, textes[l]]);
await nav.close(); s.close(); writeFileSync('src/accueil/mesures.json', JSON.stringify(out) + '\n'); console.log(out);
