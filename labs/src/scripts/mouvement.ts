// Le mouvement de tout le site : une seule boucle (gsap.ticker), le
// défilement (Lenis, bureau seulement), les avancements lus par le CSS,
// les frappes du tambour, et l'onde qui mène d'une page à l'autre.
import gsap from 'gsap';
import Lenis from 'lenis';
import { calme, niveau, type Niveau } from './niveau';
import { ecouter, frapper, page, zones, type Voix } from './bus';
import { jouer, reglerSon, sonActif } from './son';
import type { creerScene } from './scene/stage';
import { debutProjet, T, tonVoyage } from '../trajet';
import { products } from '../products';

const html = document.documentElement;
const fin = matchMedia('(pointer: fine)').matches;
let niv: Niveau = niveau();
let scene: Awaited<ReturnType<typeof creerScene>> | null = null;
let lenis: Lenis | null = null;
html.dataset.niveau = String(niv);

// ── Mesures : une seule lecture de la mise en page, puis de l'arithmétique ──
type Suivi = { el: HTMLElement; haut: number; h: number; mode: string; n: number; vu: string; actif: number };
let suivis: Suivi[] = [], tons: { ton: string; haut: number; bas: number; plein: boolean; accent?: string }[] = [];
function mesurer() {
  html.classList.add('mesure'); // les panneaux collants reprennent leur vraie place
  page.L = innerWidth; page.H = innerHeight; page.y = scrollY;
  // Les lettres d'affiche s'étirent à la hauteur de l'écran, sans dépasser un allongement raisonnable.
  document.querySelectorAll<HTMLElement>('[data-etire]').forEach((el) => { el.style.setProperty('--ky', String(Math.min(1.5, Math.max(0.8, (page.H * +el.dataset.etire!) / (parseFloat(getComputedStyle(el).fontSize) * 0.7))))); });
  const monde = document.querySelector<HTMLElement>('.monde'), mh = monde?.getBoundingClientRect().top ?? 0;
  const r = (el: HTMLElement) => { const b = el.getBoundingClientRect(), colle = niv > 0 && !!monde && el !== monde && monde.contains(el); return { haut: colle ? b.top - mh : b.top + scrollY, gauche: b.left, largeur: b.width, hauteur: b.height, el, colle }; };
  const voy = document.querySelector<HTMLElement>('.voyage'); voyage = voy && niv > 0 ? { el: voy, haut: voy.getBoundingClientRect().top + scrollY, h: voy.offsetHeight, arrets: [...voy.querySelectorAll<HTMLElement>('[data-de]')].map((el) => ({ el, de: +el.dataset.de!, a: +el.dataset.a!, ent: +(el.dataset.ent ?? 0.3), sor: +(el.dataset.sor ?? 0.3), e: -1, s: -1 })) } : null;
  zones.clear();
  document.querySelectorAll<HTMLElement>('[data-zone]').forEach((el) => zones.set(el.dataset.zone!, r(el)));
  suivis = [...document.querySelectorAll<HTMLElement>('[data-p]')].map((el) => { const b = r(el); return { el, haut: b.haut, h: b.hauteur, mode: el.dataset.p!, n: Number(el.dataset.n ?? 0), vu: '', actif: -1 }; });
  tons = [...document.querySelectorAll<HTMLElement>('[data-ton]')].filter((e) => e !== html).map((el) => { const b = r(el); return { ton: el.dataset.ton!, haut: b.haut, bas: b.haut + b.hauteur, plein: 'plein' in el.dataset, accent: el.dataset.accent }; });
  html.classList.remove('mesure');
}
type Voyage = { el: HTMLElement; haut: number; h: number; arrets: { el: HTMLElement; de: number; a: number; ent: number; sor: number; e: number; s: number }[] };
let voyage: Voyage | null = null, passe = false;
const borne = (x: number) => Math.min(1, Math.max(0, x)), doux = (x: number) => { x = borne(x); return x * x * (3 - 2 * x); };
/** Le voyage : chaque arrêt arrive du lointain, se pose, puis passe derrière nous. */
function voyager(y: number) {
  const w = voyage!; const brut = (y - w.haut) / page.H;
  // Une seule valeur pour les textes et la 3D. Au doigt, sans Lenis, c'est elle qu'on amortit.
  page.v = fin || page.v < -0.5 || Math.abs(brut - page.v) > 3 ? brut : page.v + (brut - page.v) * (1 - Math.exp(-pasDt * 10)); if (Math.abs(brut - page.v) < 0.0005) page.v = brut; enRoute = page.v !== brut; const v = page.v; page.decal = Math.max(0, w.haut - y) + Math.min(0, w.haut + w.h - page.H - y);
  for (const a of w.arrets) {
    const e = +(a.ent ? doux((v - a.de) / a.ent) : 1).toFixed(3), s = +(a.sor ? borne((v - a.a + a.sor) / a.sor) ** 1.6 : 0).toFixed(3);
    if (e !== a.e || s !== a.s) { a.e = e; a.s = s; a.el.style.setProperty('--e', String(e)); a.el.style.setProperty('--s', String(s)); a.el.dataset.etat = e < 0.5 ? 'avant' : s > 0.5 ? 'apres' : 'la'; }
  }
  const sol = document.getElementById('sol'); if (sol && !passe) { const u = borne((v - T.recul[0] - 0.05) / 0.7); if (u > 0 && u < 1) anneaux(sol, doux(u), false, page.L / 2, page.H * 0.55, 1); sol.style.opacity = u > 0 && u < 1 ? '1' : '0'; }
}
/** Sous le pointeur ou au clavier : aller à l'arrêt qui contient l'élément. */
document.addEventListener('focusin', (e) => {
  const a = (e.target as Element).closest<HTMLElement>('[data-de]'); if (!a || !voyage || a.dataset.etat === 'la') return;
  const v = +a.dataset.de! + +(a.dataset.ent ?? 0.3) + 0.12; if (lenis) lenis.scrollTo(voyage.haut + v * page.H, { immediate: true }); else scrollTo(0, voyage.haut + v * page.H);
});
let aMesurer = 0;
const remesurer = () => { clearTimeout(aMesurer); aMesurer = window.setTimeout(() => { mesurer(); scene?.nouvellePage(); defile(true); }, 120); };

let yVu = -1, sens = 0, enRoute = false, pasDt = 0.016;
function defile(force = false) {
  const y = scrollY; if (y === yVu && !force && !enRoute) return;
  if (y !== yVu) sens = y > yVu ? 1 : -1; page.y = y; yVu = y;
  for (const s of suivis) {
    const a = s.mode === 'epingle' ? (y - s.haut) / Math.max(1, s.h - page.H) : s.mode === 'bas' ? (y + page.H - s.haut) / s.h : s.mode === 'entre' ? (y + page.H - s.haut) / page.H : (y + page.H - s.haut) / (page.H + s.h);
    const v = Math.min(1, Math.max(0, a)), t = v.toFixed(4);
    if (t !== s.vu) { s.vu = t; s.el.style.setProperty('--p', t); }
    if (s.n) { const i = Math.min(s.n - 1, Math.floor(v * s.n)); if (i !== s.actif) { s.actif = i; s.el.dataset.actif = String(i); } }
  }
  if (voyage) voyager(y); else { page.v = -1; page.decal = 0; enRoute = false; }
  const milieu = y + page.H * 0.55;
  const g = tons.filter((t) => !t.plein && t.haut <= milieu).pop();
  const enVoyage = !!voyage && milieu < voyage.haut + voyage.h;
  if (enVoyage && page.nom === 'accueil') html.style.setProperty('--accent-page', products[Math.min(4, Math.max(0, Math.floor((page.v + 0.1 - T.projets) / (debutProjet(1) - T.projets))))].accent);
  const ton = enVoyage ? (page.tonForce || voyage!.el.dataset.ton || tonVoyage(page.v)) : g?.ton ?? 'jour'; page.accent = g?.accent ?? '';
  const couvert = !enVoyage && tons.some((t) => t.plein && t.haut <= y && t.bas >= y + page.H);
  page.ton = couvert ? 'cache' : ton;
  if (html.dataset.ton !== ton) html.dataset.ton = ton;
  if (ton === 'accent' && g?.accent) html.style.setProperty('--accent-page', g.accent);
  const tete = document.querySelector<HTMLElement>('.tete');
  if (tete) {
    const sous = tons.filter((t) => t.plein && t.haut <= y + 36 && t.bas > y + 36).pop();
    const tt = sous ? sous.ton : ton === 'accent' ? 'encre' : ton; if (tete.dataset.ton !== tt) tete.dataset.ton = tt;
    tete.dataset.cachee = String(y > 300 && sens > 0 && niv > 0);
    const max = html.scrollHeight - page.H; tete.style.setProperty('--lu', (max > 0 ? y / max : 0).toFixed(3));
  }
}

// ── Le rythme : le tambour parle de lui-même, une phrase puis un silence ──
const PHRASE: [number, Voix, number][] = [[0, 'grave', 1], [0.46, 'aigu', 0.7], [0.72, 'aigu', 0.7], [1.18, 'grave', 0.9]];
const COURT: [number, Voix, number][] = [[0, 'grave', 0.6], [0.4, 'aigu', 0.5]];
let horloge = -1.2, note = 0;
function rythme(dt: number) {
  const z = voyage && page.nom === 'accueil' ? (page.v < 0.4 || page.v > T.fin - 0.15 ? zones.get('heros-cadre') : undefined) : [...zones.values()].find((q) => 'rythme' in q.el.dataset && q.haut - page.y < page.H * 0.8 && q.haut + q.hauteur - page.y > page.H * 0.3);
  if (!z || !scene?.pretNkul() || document.hidden || couvre) return;
  const court = z.el.dataset.rythme === 'court', ph = court ? COURT : PHRASE;
  horloge += dt;
  while (note < ph.length && horloge >= ph[note][0]) { const [, v, f] = ph[note++]; frapper({ voix: v, force: f }); }
  if (horloge > (court ? 5.5 : 4.6)) { horloge = 0; note = 0; }
}
ecouter((f) => {
  jouer(f.voix, f.force);
  if (niv === 0) return;
  document.querySelectorAll<HTMLElement>('[data-bat]').forEach((el) => {
    const b = Number((el.dataset.wd ??= getComputedStyle(el).getPropertyValue('--wd')));
    gsap.killTweensOf(el); gsap.fromTo(el, { '--wd': b + 25 * f.force }, { '--wd': b, duration: 0.9, ease: 'elastic.out(1,0.45)' });
  });
});

gsap.ticker.lagSmoothing(0);
let avant = performance.now();
gsap.ticker.add((t) => {
  const m = performance.now(), dt = Math.min(0.25, (m - avant) / 1000); avant = m;
  lenis?.raf(t * 1000); pasDt = dt;
  defile();
  rythme(Math.min(dt, 0.1));
  curseur(dt);
  page.elan += dt * (couvre ? 0.55 : 0);
  if (page.nom !== 'fondateur' || scene?.pretEffi()) page.temps += Math.min(dt, 0.1);
  scene?.image(dt);
});

// ── Le pointeur : l'inclinaison, les ondes, l'anneau ──
const vis = { x: 0, y: 0 }; const anneau = { x: -100, y: -100 };
addEventListener('pointermove', (e) => {
  vis.x = (e.clientX / innerWidth) * 2 - 1; vis.y = (e.clientY / innerHeight) * 2 - 1; anneau.x = e.clientX; anneau.y = e.clientY;
  if (e.pointerType === 'mouse' || Math.abs(e.movementX) > Math.abs(e.movementY)) scene?.toucher(e.clientX, e.clientY);
  const c = document.getElementById('curseur'); if (c) c.dataset.lien = String(!!(e.target as Element).closest?.('a,button'));
}, { passive: true });
addEventListener('pointerdown', (e) => { scene?.toucher(e.clientX, e.clientY, true); }, { passive: true });
if (!fin && niv > 0 && !('requestPermission' in (window.DeviceOrientationEvent ?? {}))) addEventListener('deviceorientation', (e) => {
  if (e.gamma === null || e.beta === null) return; vis.x = Math.max(-1, Math.min(1, e.gamma / 28)); vis.y = Math.max(-1, Math.min(1, (e.beta - 48) / 34));
}, { passive: true });
const cx = { x: -100, y: -100 };
function curseur(dt: number) {
  const k = 1 - Math.exp(-dt * 5); page.px += (vis.x - page.px) * k; page.py += (vis.y - page.py) * k;
  if (!fin || niv === 0) return;
  const j = 1 - Math.exp(-dt * 16), dx = anneau.x - cx.x, dy = anneau.y - cx.y; if (Math.abs(dx) + Math.abs(dy) < 0.1) return;
  cx.x += dx * j; cx.y += dy * j; const c = document.getElementById('curseur'); if (c) c.style.transform = `translate3d(${cx.x}px,${cx.y}px,0)`;
}

document.addEventListener('click', (e) => {
  const b = (e.target as Element).closest<HTMLElement>('[data-action]'); if (!b) return;
  const a = b.dataset.action;
  if (a === 'frapper') { const m = e as MouseEvent; frapper({ voix: m.clientX && m.clientX > innerWidth / 2 ? 'aigu' : 'grave', force: 1 }); }
  if (a === 'son') { reglerSon(!sonActif()); etatBoutons(); }
  if (a === 'mouvement') { try { localStorage.setItem('mouvement', calme() ? 'oui' : 'non'); sessionStorage.removeItem('niveau'); } catch {} location.reload(); }
  if (a === 'copier') { void navigator.clipboard?.writeText(b.dataset.texte!).then(() => dire(b)); frapper({ voix: 'grave', force: 0.8 }); }
  if (a === 'passer') {
    frapper({ voix: 'grave', force: 1 }); setTimeout(() => frapper({ voix: 'aigu', force: 1 }), 260);
    // La seconde onde emplit l'écran d'ivoire, tient un instant, puis le bleu revient.
    const sol = document.getElementById('sol');
    if (sol && niv > 0) { const o = { p: 0 }, r = b.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top; sol.style.background = 'var(--ivoire)'; sol.style.opacity = '1'; passe = true;
      gsap.timeline({ delay: 0.26, onComplete: () => { passe = false; sol.style.opacity = '0'; sol.style.background = ''; } }).to(o, { p: 1, duration: 0.9, ease: 'power2.inOut', onUpdate: () => anneaux(sol, o.p, false, x, y, 1) }).to(o, { p: 0, duration: 0.8, delay: 0.4, ease: 'power2.inOut', onUpdate: () => anneaux(sol, o.p, false, x, y, 1) }); }
    const d = { title: document.title, url: location.origin + (b.dataset.url ?? '/') };
    if (navigator.share) navigator.share(d).catch(() => {}); else void navigator.clipboard?.writeText(d.url).then(() => dire(b));
  }
  if (a === 'envoyer') { frapper({ voix: 'grave', force: 1 }); setTimeout(() => frapper({ voix: 'aigu', force: 1 }), 260); }
});
function dire(b: HTMLElement) {
  const z = b.querySelector<HTMLElement>('[data-dit]') ?? b; const t = z.textContent; if (!b.dataset.fait || z.dataset.tenu) return;
  z.dataset.tenu = '1'; z.textContent = b.dataset.fait; setTimeout(() => { z.textContent = t; delete z.dataset.tenu; }, 1800);
}
function etatBoutons() {
  document.querySelectorAll('[data-action="son"]').forEach((b) => b.setAttribute('aria-pressed', String(sonActif())));
  document.querySelectorAll('[data-action="mouvement"]').forEach((b) => b.setAttribute('aria-pressed', String(!calme())));
}

// ── L'onde de transition ──
// Un masque d'anneaux concentriques : il s'ouvre depuis le clic, couvre
// l'écran pendant que la page change, puis se creuse depuis le centre.
let couvre = false; const clic = { x: 0, y: 0, accent: '', nom: '' };
const voile = () => document.getElementById('voile')!;
function anneaux(v: HTMLElement, p: number, creux: boolean, x: number, y: number, ep = 1) {
  const R = Math.hypot(innerWidth, innerHeight) * 1.25, r = p * R, e = (26 + 90 * (1 - p)) * ep, a = creux ? 'transparent' : '#000', b = creux ? '#000' : 'transparent';
  const m = `radial-gradient(circle at ${x}px ${y}px, ${a} ${r}px, ${b} ${r + 1}px, ${b} ${r + e * 0.5}px, ${a} ${r + e * 0.5 + 1}px, ${a} ${r + e}px, ${b} ${r + e + 1}px, ${b} ${r + e * 1.7}px, ${a} ${r + e * 1.7 + 1}px, ${a} ${r + e * 1.9}px, ${b} ${r + e * 1.9 + 1}px)`;
  v.style.maskImage = v.style.webkitMaskImage = p <= 0 && !creux ? 'linear-gradient(transparent, transparent)' : m;
}
const masque = (v: HTMLElement, p: number, creux: boolean) => anneaux(v, p, creux, clic.x, clic.y);
addEventListener('click', (e) => {
  const a = (e.target as Element).closest?.<HTMLAnchorElement>('a[href]'); if (!a) return;
  clic.x = (e as MouseEvent).clientX || innerWidth / 2; clic.y = (e as MouseEvent).clientY || innerHeight / 2;
  clic.accent = a.dataset.accent ?? ''; clic.nom = a.dataset.nom ?? '';
}, { capture: true });
const attendre = (o: object, v: gsap.TweenVars) => new Promise<void>((ok) => { gsap.to(o, { ...v, onComplete: ok }); });

document.addEventListener('astro:before-preparation', (ev) => {
  const charger = ev.loader;
  if (niv === 0) { ev.loader = async () => { document.body.classList.add('part'); await Promise.all([charger(), new Promise((k) => setTimeout(k, 150))]); }; return; }
  ev.loader = async () => {
    couvre = true; const v = voile(), o = { p: 0 };
    if (!clic.x) { clic.x = innerWidth / 2; clic.y = innerHeight / 2; }
    v.style.setProperty('--voile', clic.accent || '#0a6cff'); v.dataset.fonce = clic.accent ? '1' : '';
    const mot = v.querySelector('b')!; mot.textContent = clic.nom; masque(v, 0, false); v.hidden = false;
    gsap.fromTo(mot, { yPercent: 115, '--wd': 75 }, { yPercent: 0, '--wd': 100, duration: 0.6, delay: 0.16, ease: 'expo.out' });
    await Promise.all([charger(), attendre(o, { p: 1, duration: 0.72, ease: 'power3.inOut', onUpdate: () => masque(v, o.p, false) })]);
  };
});
function reveler() {
  if (!couvre) return; const v = voile(), o = { p: 0 }; clic.x = innerWidth / 2; clic.y = innerHeight * 0.5;
  gsap.to(v.querySelector('b'), { yPercent: -115, duration: 0.45, delay: 0.12, ease: 'expo.in' });
  gsap.to(o, { p: 1, duration: 0.85, delay: 0.3, ease: 'power3.inOut', onUpdate: () => masque(v, o.p, true), onComplete: () => { v.hidden = true; couvre = false; clic.accent = clic.nom = ''; clic.x = 0; } });
}

// ── À chaque page ──
let nettoyer: (() => void)[] = [];
function remettre() {
  html.classList.add('js'); html.dataset.niveau = String(niv);
  if (scene) { html.classList.add('toile'); if (scene.pretNkul()) html.classList.add('nkul-pret'); }
}
document.addEventListener('astro:after-swap', remettre);
function entrer() {
  remettre();
  nettoyer.forEach((f) => f()); nettoyer = [];
  document.body.classList.remove('part');
  page.nom = document.getElementById('main')?.dataset.page ?? ''; horloge = -1.0; note = 0; page.temps = 0; page.tonForce = '';
  mesurer(); lenis?.scrollTo(scrollY, { immediate: true }); lenis?.resize();
  yVu = -1; page.v = -1; defile(true); etatBoutons(); scene?.nouvellePage();
  const ro = new ResizeObserver(remesurer); ro.observe(document.body); nettoyer.push(() => ro.disconnect());
  const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('vu'); io.unobserve(e.target); } }), { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
  const pose = () => document.querySelectorAll('[data-vu]').forEach((el) => io.observe(el));
  if (couvre) setTimeout(pose, 620); else pose();
  nettoyer.push(() => io.disconnect());
  const vd = new IntersectionObserver((es) => es.forEach((e) => { const v = e.target as HTMLVideoElement; if (e.isIntersecting && niv > 0) v.play().catch(() => {}); else v.pause(); }), { threshold: 0.3 });
  document.querySelectorAll('video[data-auto]').forEach((v) => { if (niv === 0) (v as HTMLVideoElement).controls = true; vd.observe(v); }); nettoyer.push(() => vd.disconnect());
  reveler();
  document.dispatchEvent(new CustomEvent('labs:page', { detail: { niveau: niv } }));
}
document.addEventListener('astro:page-load', entrer);
addEventListener('resize', remesurer);
void document.fonts?.ready.then(remesurer);

if (niv > 0 && fin) { lenis = new Lenis({ lerp: 0.1, smoothWheel: true, syncTouch: false, autoRaf: false, anchors: true }); }

// La 3D vient après le premier affichage, jamais avant.
function renoncer() { niv = 0; scene = null; html.dataset.niveau = '0'; html.classList.remove('toile', 'titre-onde'); lenis?.destroy(); lenis = null; remesurer(); }
async function lancer() {
  if (niv === 0) return;
  try {
    await document.fonts?.ready;
    const m = await import('./scene/stage');
    scene = await m.creerScene(renoncer); (window as unknown as { __scene: unknown }).__scene = scene;
    html.classList.add('toile'); scene.nouvellePage();
    if (['projet', 'innovation', 'texte', 'fondateur', 'vision'].includes(page.nom)) return;
    await scene.besoin('nkul'); html.classList.add('nkul-pret');
  } catch (e) { console.warn('3D indisponible', e); renoncer(); }
}
const oisif = (window as Window & { requestIdleCallback?: typeof requestIdleCallback }).requestIdleCallback ?? ((f: () => void) => setTimeout(f, 300));
if (document.readyState === 'complete') oisif(() => void lancer()); else addEventListener('load', () => oisif(() => void lancer()));
