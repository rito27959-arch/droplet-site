// Les images du tambour quand la 3D n'est pas là (ou pas encore) : prises dans
// la scène elle-même, à la pose exacte de l'accueil, sur fond transparent.
//   site construit et servi (ADRESSE), puis : node outils/voyage/fixes.mjs
import { createRequire } from 'node:module';
import sharp from 'sharp';
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT || 'playwright');
const ADRESSE = process.env.ADRESSE || 'http://localhost:4400/';
const nav = await chromium.launch({ args: ['--use-angle=swiftshader', '--use-gl=angle', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
// nom, fenêtre, cadre, agrandissement, taille
const PRISES = [
  ['heros', [1440, 900], '.heros__cadre', 1, [1500, 1000]],
  ['heros-mobile', [390, 844], '.heros__cadre', 1.14, [900, 900]],
];
for (const [nom, [width, height], cadre, k, [L, H]] of PRISES) {
  const p = await nav.newPage({ viewport: { width, height }, deviceScaleFactor: 2 });
  await p.goto(`${ADRESSE}?essai`); await p.waitForFunction(() => document.documentElement.classList.contains('nkul-pret'), null, { timeout: 120000 });
  await p.waitForTimeout(6000);
  const c = await p.evaluate((q) => { const b = document.querySelector(q).getBoundingClientRect(); return [b.x, b.y, b.width, b.height]; }, cadre);
  // On cache le reste sans rien déplacer : la scène garde sa dernière pose.
  await p.addStyleTag({ content: 'html,body{background:none!important}body *,body::after{visibility:hidden!important}#scene{visibility:visible!important}' });
  await p.evaluate(() => window.__scene.atelier(() => {})); await p.waitForTimeout(1500);
  // Le cadre peut dépasser de la fenêtre : on complète en transparent.
  const vue = await sharp(await p.screenshot({ omitBackground: true })).extend({ top: 400, bottom: 400, left: 400, right: 400, background: '#0000' }).png().toBuffer();
  const l = c[2] * k, h = c[3] * k, x = c[0] - (l - c[2]) / 2, y = c[1] - (h - c[3]) / 2;
  await sharp(vue).extract({ left: Math.round(x * 2 + 400), top: Math.round(y * 2 + 400), width: Math.round(l * 2), height: Math.round(h * 2) }).resize(L, H).webp({ quality: 82, alphaQuality: 85 }).toFile(`public/voyage/fixe/${nom}.webp`);
  await p.close();
}
await nav.close();
