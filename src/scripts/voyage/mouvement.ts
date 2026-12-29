// Le mouvement de l'accueil : une seule boucle (gsap.ticker), le défilement
// (Lenis, à la souris seulement), les avancements lus par le CSS, les frappes
// du tambour et le moment « Coupez le réseau ».
import gsap from 'gsap';
import Lenis from 'lenis';
import { calme, niveau, type Niveau } from './niveau';
import { coupure, ecouter, frapper, page, zones, type Voix } from './bus';
import { jouer, reglerSon, sonActif } from './son';
import type { creerScene } from './scene/stage';
import { ACCENTS, debutForce, T, tonVoyage } from '../../accueil/trajet';

const html = document.documentElement;
const fin = matchMedia('(pointer: fine)').matches;
let niv: Niveau = niveau();
let scene: Awaited<ReturnType<typeof creerScene>> | null = null;
let lenis: Lenis | null = null;
page.rtl = html.dir === 'rtl'; page.langue = html.lang;

const voy = document.querySelector<HTMLElement>('.voyage')!, monde = document.querySelector<HTMLElement>('.monde')!, sol = document.getElementById('sol')!, tete = document.querySelector<HTMLElement>('.tete'), toile = document.getElementById('scene')!;
type Arret = { el: HTMLElement; de: number; a: number; ent: number; sor: number; e: number; s: number };
let depart = 0;
const arrets: Arret[] = [...voy.querySelectorAll<HTMLElement>('[data-de]')].map((el) => ({ el, de: +el.dataset.de!, a: +el.dataset.a!, ent: +(el.dataset.ent ?? 0.3), sor: +(el.dataset.sor ?? 0.3), e: -1, s: -1 }));
const borne = (x: number) => Math.min(1, Math.max(0, x)), doux = (x: number) => { x = borne(x); return x * x * (3 - 2 * x); };

// Dans le voyage, les repères (#fonctions, #maillage…) quittent leur section
// pour se poser à la bonne hauteur de la page.
function reperes() {
  voy.querySelectorAll<HTMLElement>('.repere').forEach((r) => voy.append(r));
}
function mode(n: Niveau) {
  niv = n; html.dataset.niveau = String(n);
  if (n === 0) monde.querySelectorAll<HTMLElement>('section[data-reperes]').forEach((s) => s.dataset.reperes!.split(' ').forEach((id) => { const r = document.getElementById(id); if (r) s.prepend(r); }));
}

// ── Mesures : une seule lecture de la mise en page, puis de l'arithmétique ──
function mesurer() {
  page.L = html.clientWidth; page.H = toile.clientHeight || innerHeight; page.U = (niv > 0 && monde.offsetHeight) || innerHeight; page.y = scrollY;
  depart = voy.getBoundingClientRect().top + scrollY;
  const mh = monde.getBoundingClientRect().top;
  zones.clear();
  // Les zones se mesurent à leur place posée, pas en cours d'arrivée.
  html.classList.add('mesure');
  document.querySelectorAll<HTMLElement>('[data-zone]').forEach((el) => { const b = el.getBoundingClientRect(); zones.set(el.dataset.zone!, { haut: niv > 0 ? b.top - mh : b.top + scrollY, gauche: b.left, largeur: b.width, hauteur: b.height, el, colle: niv > 0 }); });
  html.classList.remove('mesure');
}
let aMesurer = 0;
const remesurer = () => { clearTimeout(aMesurer); aMesurer = window.setTimeout(() => { mesurer(); scene?.nouvellePage(); defile(true); }, 120); };

let yVu = -1, enRoute = false, pasDt = 0.016;
function defile(force = false) {
  const y = scrollY; if (y === yVu && !force && !enRoute) return;
  page.y = y; yVu = y;
  if (niv === 0) { enRoute = false; page.v = -1; return; }
  // Une seule valeur pour les textes et la 3D. Au doigt, sans Lenis, c'est elle qu'on amortit.
  const brut = (y - depart) / page.U;
  page.v = fin || page.v < -0.5 || Math.abs(brut - page.v) > 3 ? brut : page.v + (brut - page.v) * (1 - Math.exp(-pasDt * 10)); if (Math.abs(brut - page.v) < 0.0005) page.v = brut; enRoute = page.v !== brut;
  const v = page.v; page.decal = Math.min(0, depart + voy.offsetHeight - page.U - y);
  for (const a of arrets) {
    const e = +(a.ent ? doux((v - a.de) / a.ent) : 1).toFixed(3), s = +(a.sor ? borne((v - a.a + a.sor) / a.sor) ** 1.6 : 0).toFixed(3);
    if (e !== a.e || s !== a.s) { a.e = e; a.s = s; a.el.style.setProperty('--e', String(e)); a.el.style.setProperty('--s', String(s)); a.el.dataset.etat = e < 0.5 ? 'avant' : s > 0.5 ? 'apres' : 'la'; }
  }
  const u = borne((v - T.recul[0] - 0.03) / 0.55); if (u > 0 && u < 1) anneaux(sol, doux(u), page.L / 2, page.H * 0.55); sol.style.opacity = u > 0 && u < 1 ? '1' : '0';
  const apres = page.decal < -page.U * 0.5, ton = apres ? 'nuit' : tonVoyage(v);
  page.ton = page.decal < -page.U ? 'cache' : ton;
  if (html.dataset.ton !== ton) html.dataset.ton = ton;
  html.style.setProperty('--accent-page', ACCENTS[Math.min(4, Math.max(0, Math.floor((v + 0.1 - T.forces) / (debutForce(1) - T.forces))))]);
  // La barre lit ce qu'il y a sous elle : la suite de la page monte avant que le ton ne change.
  const tt = page.decal < -page.U + 40 ? 'nuit' : apres ? 'bleu' : ton === 'accent' ? 'encre' : ton; if (tete && tete.dataset.ton !== tt) tete.dataset.ton = tt;
  html.classList.toggle('apres', page.decal < -page.U + 80);
}
/** Un masque d'anneaux concentriques qui s'ouvre depuis (x, y). */
function anneaux(v: HTMLElement, p: number, x: number, y: number) {
  const R = Math.hypot(page.L, page.H) * 1.25, r = p * R, e = 26 + 90 * (1 - p), a = '#000', b = 'transparent';
  v.style.maskImage = v.style.webkitMaskImage = p <= 0 ? 'linear-gradient(transparent, transparent)' : `radial-gradient(circle at ${x}px ${y}px, ${a} ${r}px, ${b} ${r + 1}px, ${b} ${r + e * 0.5}px, ${a} ${r + e * 0.5 + 1}px, ${a} ${r + e}px, ${b} ${r + e + 1}px, ${b} ${r + e * 1.7}px, ${a} ${r + e * 1.7 + 1}px, ${a} ${r + e * 1.9}px, ${b} ${r + e * 1.9 + 1}px)`;
}

/** Au clavier : aller à l'arrêt qui contient l'élément visé. */
document.addEventListener('focusin', (e) => {
  const a = (e.target as Element).closest<HTMLElement>('[data-de]'); if (!a || niv === 0 || a.dataset.etat === 'la') return;
  if (!(e.target as Element).matches(':focus-visible')) return;
  const y = depart + Math.min(T.total, Math.max(0, +a.dataset.de! + +(a.dataset.ent ?? 0.3) + 0.12)) * page.U; monde.scrollTop = 0; if (lenis) lenis.scrollTo(y, { immediate: true }); else scrollTo(0, y);
});
// Le navigateur peut faire défiler .monde lui-même pour montrer l'élément visé : jamais.
monde.addEventListener('scroll', () => { monde.scrollTop = monde.scrollLeft = 0; });

// ── Le rythme : le tambour parle de lui-même, une phrase puis un silence ──
const PHRASE: [number, Voix, number][] = [[0, 'grave', 1], [0.46, 'aigu', 0.7], [0.72, 'aigu', 0.7], [1.18, 'grave', 0.9]];
let horloge = -1.2, note = 0;
function rythme(dt: number) {
  if (niv === 0 || !scene?.pretNkul() || document.hidden || page.decal < -page.U * 0.3 || !(page.v < 0.4 || page.v > T.fin - 0.15)) return;
  horloge += dt;
  while (note < PHRASE.length && horloge >= PHRASE[note][0]) { const [, v, f] = PHRASE[note++]; frapper({ voix: v, force: f }); }
  if (horloge > 4.6) { horloge = 0; note = 0; }
}
ecouter((f) => jouer(f.voix, f.force));

// ── « Coupez le réseau » ──
const bloc = document.querySelector<HTMLElement>('[data-coupure]')!, depuis = bloc.querySelector<HTMLElement>('[data-tel="0"]')!, vers = bloc.querySelector<HTMLElement>('[data-tel="2"]')!, dit = bloc.querySelector<HTMLElement>('[data-dit-coupure]')!, mot = bloc.querySelector<HTMLElement>('[data-mot-coupure]')!;
let etatVu = -1;
function couper() {
  coupure.etat = 1; coupure.t = 0; dit.textContent = '';
  // Le noir tombe d'abord ; au clavier, le téléphone à toucher vient ensuite.
  if (document.activeElement?.matches(':focus-visible')) requestAnimationFrame(() => requestAnimationFrame(() => depuis.focus({ preventScroll: true })));
}
function envoyer() {
  if (coupure.etat !== 1) return;
  const q = scene?.place(0); coupure.etat = 2; coupure.t = 0;
  frapper({ voix: 'grave', force: 0.55, ...(q ? { x: q.x, y: q.y } : {}) }); setTimeout(() => jouer('aigu', 0.6), 1500); setTimeout(() => jouer('aigu', 0.8), 2900);
}
function suivreCoupure() {
  if (coupure.etat !== etatVu) {
    etatVu = coupure.etat; bloc.dataset.coupure = String(etatVu); mot.textContent = etatVu ? mot.dataset.rejouer! : mot.dataset.couper!;
    if (etatVu === 3) dit.textContent = dit.dataset.texte!;
  }
  if (!coupure.etat) return;
  const a = scene?.place(0), c = scene?.place(2);
  if (a) { depuis.style.transform = `translate3d(${a.x}px,${a.y}px,0)`; depuis.style.setProperty('--h', `${Math.max(96, a.h)}px`); }
  if (c) { vers.style.transform = `translate3d(${c.x}px,${c.y - c.h / 2}px,0)`; vers.style.setProperty('--h', `${c.h}px`); }
}

gsap.ticker.lagSmoothing(0);
let avant = performance.now();
gsap.ticker.add((t) => {
  const m = performance.now(), dt = Math.min(0.25, (m - avant) / 1000); avant = m;
  lenis?.raf(t * 1000); pasDt = dt;
  defile(); rythme(Math.min(dt, 0.1)); curseur(dt); scene?.image(dt); suivreCoupure();
});

// ── Le pointeur : l'inclinaison, les ondes, l'anneau ──
const vis = { x: 0, y: 0 }, anneau = { x: -100, y: -100 }, cx = { x: -100, y: -100 }, cur = document.getElementById('curseur')!;
addEventListener('pointermove', (e) => {
  if (e.pointerType === 'mouse') { vis.x = (e.clientX / innerWidth) * 2 - 1; vis.y = (e.clientY / innerHeight) * 2 - 1; } anneau.x = e.clientX; anneau.y = e.clientY;
  if (e.pointerType === 'mouse' || Math.abs(e.movementX) > Math.abs(e.movementY)) scene?.toucher(e.clientX, e.clientY);
  cur.dataset.lien = String(!!(e.target as Element).closest?.('a,button,summary'));
}, { passive: true });
addEventListener('pointerdown', (e) => { scene?.toucher(e.clientX, e.clientY, true); }, { passive: true });
if (!fin && niv > 0 && !('requestPermission' in (window.DeviceOrientationEvent ?? {}))) addEventListener('deviceorientation', (e) => {
  if (e.gamma === null || e.beta === null) return; vis.x = Math.max(-1, Math.min(1, e.gamma / 28)); vis.y = Math.max(-1, Math.min(1, (e.beta - 48) / 34));
}, { passive: true });
function curseur(dt: number) {
  const k = 1 - Math.exp(-dt * 5); page.px += (vis.x - page.px) * k; page.py += (vis.y - page.py) * k;
  if (!fin || niv === 0) return;
  const j = 1 - Math.exp(-dt * 16), dx = anneau.x - cx.x, dy = anneau.y - cx.y; if (Math.abs(dx) + Math.abs(dy) < 0.1) return;
  cx.x += dx * j; cx.y += dy * j; cur.style.transform = `translate3d(${cx.x}px,${cx.y}px,0)`;
}

document.addEventListener('click', (e) => {
  const b = (e.target as Element).closest<HTMLElement>('[data-action]'); if (!b) return;
  const a = b.dataset.action;
  if (a === 'frapper') { const m = e as MouseEvent; frapper({ voix: m.clientX && m.clientX > innerWidth / 2 ? 'aigu' : 'grave', force: 1 }); }
  if (a === 'son') { reglerSon(!sonActif()); etatBoutons(); }
  if (a === 'mouvement') { try { localStorage.setItem('droplet-mouvement', calme() ? 'oui' : 'non'); } catch {} location.reload(); }
  if (a === 'couper') couper();
  if (a === 'envoyer') envoyer();
  if (a === 'passer') {
    frapper({ voix: 'grave', force: 1 }); setTimeout(() => frapper({ voix: 'aigu', force: 1 }), 260);
    const d = { title: document.title, url: location.origin + location.pathname };
    if (navigator.share) navigator.share(d).catch(() => {}); else void navigator.clipboard?.writeText(d.url).then(() => {
      const z = b.querySelector<HTMLElement>('[data-dit]')!; if (z.dataset.tenu) return; const t = z.textContent; z.dataset.tenu = '1'; z.textContent = b.dataset.fait!; setTimeout(() => { z.textContent = t; delete z.dataset.tenu; }, 1800);
    });
  }
});
function etatBoutons() {
  document.querySelectorAll('[data-action="son"]').forEach((b) => b.setAttribute('aria-pressed', String(sonActif())));
  document.querySelectorAll('[data-action="mouvement"]').forEach((b) => b.setAttribute('aria-pressed', String(!calme())));
}

// ── Au départ ──
mode(niv); if (niv > 0) reperes();
mesurer(); etatBoutons(); defile(true);
if (niv > 0 && fin) lenis = new Lenis({ lerp: 0.1, smoothWheel: true, syncTouch: false, autoRaf: false, anchors: true });
new ResizeObserver(remesurer).observe(document.body); addEventListener('resize', remesurer);
void document.fonts?.ready.then(remesurer);
if (location.hash.length > 1) { const r = document.getElementById(decodeURIComponent(location.hash.slice(1))); if (r) requestAnimationFrame(() => r.scrollIntoView()); }

// La 3D vient après le premier affichage, jamais avant.
function renoncer() { scene = null; mode(0); html.classList.remove('toile', 'titre-onde', 'nkul-pret'); html.dataset.ton = 'jour'; if (tete) tete.dataset.ton = 'jour'; lenis?.destroy(); lenis = null; remesurer(); }
async function lancer() {
  if (niv === 0) return;
  try {
    await document.fonts?.ready;
    const m = await import('./scene/stage');
    scene = await m.creerScene(renoncer); (window as unknown as { __scene: unknown }).__scene = scene;
    html.classList.add('toile'); scene.nouvellePage();
    await scene.besoin('nkul'); html.classList.add('nkul-pret');
  } catch (e) { console.warn('3D indisponible', e); renoncer(); }
}
const oisif = (window as Window & { requestIdleCallback?: typeof requestIdleCallback }).requestIdleCallback ?? ((f: () => void) => setTimeout(f, 300));
if (document.readyState === 'complete') oisif(() => void lancer()); else addEventListener('load', () => oisif(() => void lancer()));
