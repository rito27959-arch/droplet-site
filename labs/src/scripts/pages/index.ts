// Les pages autour du voyage : l'onde partout, et la scène de la page si elle en a une.
import { ecouter, demarrer } from './onde';
import { anime } from './mini';
import { blocs, ecrans, kabi } from './ecran';
const lieu = document.querySelector<HTMLElement>('[data-lieu]')?.dataset.lieu, dit = (e: unknown) => console.warn('scène fixe', e);
type Scene = { frapper(x: number, y: number, f?: number): void } | undefined;
demarrer(); ecrans(); kabi(); blocs();
if (anime() && lieu) { const de = document.documentElement, vx = parseFloat(getComputedStyle(de).getPropertyValue('--vx')) || 18, vy = parseFloat(getComputedStyle(de).getPropertyValue('--vy')) || 82, suite = (s: Scene) => { if (!s) return; ecouter.push((x, y) => s.frapper(x, y)); s.frapper((innerWidth * vx) / 100, (innerHeight * vy) / 100); };
  if (lieu === 'collines') import('./collines').then((m) => m.collines()).then(suite).catch(dit); else if (lieu === 'tambour') import('./tambour').then((m) => m.tambour()).then(suite).catch(dit); else if (lieu === 'bois') import('./bois').then((m) => m.bois()).then(suite).catch(dit); else if (lieu === 'porte') import('./seuil').then((m) => m.seuil()).catch(dit); }
// La frise et les lignes s'allument à mesure qu'on les atteint.
if (anime()) { const io = new IntersectionObserver((l) => l.forEach((x) => { if (x.isIntersecting) { x.target.classList.add('vu'); io.unobserve(x.target); } }), { rootMargin: '0px 0px -22% 0px' }); document.querySelectorAll('.frise > li, .lignes > li').forEach((x) => io.observe(x));
  const fr = [...document.querySelectorAll<HTMLElement>('.frise')]; if (fr.length) { const f = () => fr.forEach((x) => { const r = x.getBoundingClientRect(); if (r.top < innerHeight && r.bottom > -200) x.style.setProperty('--f', Math.min(1, Math.max(0, (innerHeight * 0.74 - r.top) / r.height)).toFixed(4)); }); addEventListener('scroll', f, { passive: true }); f(); } }
