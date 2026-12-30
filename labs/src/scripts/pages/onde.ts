// L'onde : le geste commun du site. Elle naît d'un coup, traverse les titres en trois bandes bleues et s'éteint au loin.
// Un titre reste toujours lisible : l'onde le colore, elle ne le cache jamais. Aucun effet sans « anime ».
import { anime } from './mini';

const DUREE = 1.9, TITRES = 'h1, h2, h3, .geant, .grand, .moyen';
type Vague = { x: number; y: number; t: number; force: number; sur: Map<HTMLElement, [number, number, number]> };
let vagues: Vague[] = [], court = false, dernier = -9; const tient = new WeakMap<HTMLElement, Vague>(), vus = new WeakSet<Element>();
export const ecouter: ((x: number, y: number) => void)[] = [];

/** x, y : pixels de la fenêtre. seul : un titre, ou tous ceux qu'on voit. */
export function onde(x: number, y: number, force = 1, seul?: HTMLElement) {
  if (!anime()) return; const t = performance.now(), v: Vague = { x, y: y + scrollY, t, force, sur: new Map() };
  for (const e of seul ? [seul] : document.querySelectorAll<HTMLElement>(TITRES)) { if (e.closest('[aria-hidden="true"], .sr-only, dialog, .ecran')) continue; const r = e.getBoundingClientRect(); if (r.bottom < -40 || r.top > innerHeight + 40 || !r.width) continue; const cs = getComputedStyle(e); if (cs.display === 'inline') continue; v.sur.set(e, [x - r.left, y - r.top, Math.hypot(Math.max(0, r.left - x, x - r.right), Math.max(0, r.top - y, y - r.bottom))]); tient.set(e, v); e.classList.add('sous-onde'); }
  if (!v.sur.size) return; vagues.push(v); if (!court) { court = true; requestAnimationFrame(pas); }
}
function pas(q: number) {
  const D = Math.hypot(innerWidth, innerHeight) * 0.86, U = innerHeight / 720;
  vagues = vagues.filter((v) => { const a = Math.min(1, Math.max(0, (q - v.t) / 1000 / DUREE)), r = D * (1 - (1 - a) ** 1.9), t = Math.max(3, 58 * U * v.force * (1 - a) ** 0.9);
    v.sur.forEach(([x, y, d], e) => { if (tient.get(e) !== v) return; if (a >= 1) { e.classList.remove('sous-onde'); e.style.removeProperty('--r'); e.style.removeProperty('translate'); tient.delete(e); return; } const s = e.style; s.setProperty('--ox', `${x.toFixed(1)}px`); s.setProperty('--oy', `${y.toFixed(1)}px`); s.setProperty('--r', `${r.toFixed(1)}px`); s.setProperty('--ep', `${t.toFixed(1)}px`); const k = (r - d) / (90 * U); s.translate = `0 ${(k > 0 && k < 5 ? 5 * v.force * Math.sin(k * 2.6) * Math.exp(-k * 1.1) : 0).toFixed(2)}px`; }); return a < 1; });
  if (vagues.length) requestAnimationFrame(pas); else court = false;
}
export function demarrer() {
  if (!anime()) return; const vv = getComputedStyle(document.documentElement), pc = (n: string, d: number) => (parseFloat(vv.getPropertyValue(n)) || d) / 100;
  // L'arrivée : l'onde vient de l'endroit qu'on a touché sur la page d'avant.
  requestAnimationFrame(() => { onde(innerWidth * pc('--vx', 18), innerHeight * pc('--vy', 82), 1); document.querySelectorAll(TITRES).forEach((e) => { const r = e.getBoundingClientRect(); if (r.top < innerHeight) vus.add(e); }); });
  const io = new IntersectionObserver((l) => l.forEach((x) => { if (!x.isIntersecting || vus.has(x.target)) return; vus.add(x.target); const e = x.target as HTMLElement, r = e.getBoundingClientRect(); onde(r.left - 20, r.bottom + 30, 0.7, e); }), { rootMargin: '0px 0px -14% 0px' });
  document.querySelectorAll('main h2, main .geant').forEach((e) => { if (!e.closest('.ecran')) io.observe(e); });
  addEventListener('pointerdown', (e) => { const c = e.target as Element; if (c.closest('input, textarea, select, video, dialog')) return; if (e.timeStamp - dernier < 450) return; dernier = e.timeStamp; onde(e.clientX, e.clientY); ecouter.forEach((f) => f(e.clientX, e.clientY)); }, { passive: true });
}
