// Le déroulé : la flamme, la frise, la frappe, le recul, puis la table vit.
import { calme } from '../niveau';
import { jouer, reglerSon, sonActif } from '../son';
import { R } from './reglages';

const html = document.documentElement, $ = <E extends HTMLElement>(s: string) => document.querySelector<E>(s)!;
const q = new URLSearchParams(location.search), charge = $('#charge'), portrait = innerWidth < innerHeight * 0.85, cle = portrait ? 'M' : 'K';
const attente = window as unknown as { __lent: number; __table?: unknown };
let revu = false; try { revu = sessionStorage.getItem('table') === 'vue'; } catch {}
const attendre = (s: number) => new Promise<void>((ok) => setTimeout(ok, s * 1000));

function sans3D() { clearTimeout(attente.__lent); html.classList.add('fixe'); }

async function lancer() {
  if (calme()) { sans3D(); return; }
  const debut = performance.now(), min = revu ? R.minimumRetour : R.minimum, frise = charge.querySelector(portrait ? '.grav--m' : '.grav--k')!, tri = [...frise.querySelectorAll<HTMLElement>('i')];
  // Où sont la mèche et les triangles dans l'image : mesuré au moment où elle est produite.
  const pos = await fetch(`${R.dossier}/frise.json`).then((r) => r.json()).then((j) => j[cle]).catch(() => null) as { feu: number[]; tri: number[][]; ratio: number } | null;
  const placer = () => { if (!pos) return; const W = innerWidth, H = innerHeight, k = Math.max(W / pos.ratio, H), w = k * pos.ratio, X = (x: number) => (W - w) / 2 + x * w, Y = (y: number) => (H - k) / 2 + y * k; charge.style.setProperty('--fx', `${X(pos.feu[0])}px`); charge.style.setProperty('--fy', `${Y(pos.feu[1])}px`); tri.forEach((t, i) => { const p = pos.tri[i]; t.style.setProperty('--x', `${X(p[0])}px`); t.style.setProperty('--y', `${Y(p[1])}px`); t.style.setProperty('--rx', `${p[2] * k}px`); t.style.setProperty('--ry', `${p[3] * k}px`); }); };
  placer(); addEventListener('resize', placer);
  let vrai = 0, vu = 0; const img = new Image(); img.src = `${R.dossier}/charge-${cle.toLowerCase()}.avif`; const imgOk = img.decode().catch(() => {});
  const plein = new Promise<void>((ok) => { const tour = () => {
    const t = (performance.now() - debut) / 1000, but = Math.min(vrai, t < 0.3 ? 0 : (t - 0.3) / (min - 0.3)); vu += (but - vu) * 0.18; if (but >= 1 && vu > 0.985) vu = 1;
    charge.style.setProperty('--p', vu.toFixed(3)); const n = vu >= 1 ? tri.length : Math.floor(vu * tri.length + 0.02); tri.forEach((x, i) => x.classList.toggle('la', i < n)); if (vu >= 1) ok(); else requestAnimationFrame(tour); }; void imgOk.then(tour); });

  let table: Awaited<ReturnType<typeof import('./scene')['creerTable']>>;
  try { await document.fonts.load('800 condensed 100px "Bricolage Grotesque Variable"', 'PASSE').catch(() => {}); const m = await import('./scene'); table = await m.creerTable($('#toile'), (p) => { vrai = p; }); } catch (e) { console.warn('3D indisponible', e); sans3D(); return; }
  attente.__table = table; await plein; clearTimeout(attente.__lent); charge.classList.add('tout'); await attendre(0.35);
  try { sessionStorage.setItem('table', 'vue'); } catch {}

  // ── La toile prend la place de l'image, sous la même caméra ──
  let avant = performance.now(), gele = false; const pas = (dt: number) => { chrono(dt); table.image(dt); };
  const tour = (t: number) => { const dt = Math.min(0.1, Math.max(0, (t - avant) / 1000)); avant = t; if (!gele && !document.hidden) pas(dt); if (!(window as unknown as { __film?: boolean }).__film) requestAnimationFrame(tour); };
  html.classList.add('vivante'); requestAnimationFrame((t) => { avant = t; tour(t); });
  let T = -1, vite = 1, presse = false; const e = table.e, nbLettres = document.querySelectorAll('[data-titre-table] i').length;
  table.frapper(0, () => { jouer('grave', 1); T = 0; });
  function chrono(dt: number) {
    if (T < 0) return; T += dt * vite; e.entree = Math.min(1, Math.max(0, (T - 0.02) / R.recul)); e.aube = Math.min(1, Math.max(0, (T - 0.12) / 1.75)); e.lettres = (T - R.titreA) / R.lettre; void nbLettres;
    if (T > R.texteA && !html.classList.contains('posee')) html.classList.add('posee'); if (T > R.texteA + 3) T = R.texteA + 3;
  }
  // Un geste pendant l'entrée l'accélère, sans jamais la bloquer.
  const presser = () => { if (!presse && T < R.texteA) { presse = true; vite = 2.2; } }; addEventListener('wheel', presser, { passive: true }); addEventListener('keydown', presser); addEventListener('touchmove', presser, { passive: true });

  const courant = $<HTMLButtonElement>('#courant'), dit = $('#consigne'), mot = courant.querySelector('b')!; let on = true, parle = 0;
  const dire = (s: string) => { if (dit.textContent !== s) dit.textContent = s; };
  const couper = (x: boolean) => { on = x; e.courant = on ? 1 : 0; if (!on) table.reposer(); courant.setAttribute('aria-checked', String(on)); mot.textContent = on ? mot.dataset.oui! : mot.dataset.non!; clearTimeout(parle); dire(on ? dit.dataset.avec! : dit.dataset.sans!); };
  courant.addEventListener('click', () => couper(!on));
  const taper = (i: number) => { if (T < R.texteA * 0.8) return; const voix = i ? 'aigu' as const : 'grave' as const; table.frapper(i, () => { jouer(voix, 1); navigator.vibrate?.(12); clearTimeout(parle); parle = window.setTimeout(() => { table.repondre(); jouer(voix, 0.35); if (!on) dire(dit.dataset.rep!); }, 500); }); };
  document.querySelectorAll<HTMLButtonElement>('[data-voix]').forEach((b) => b.addEventListener('click', () => taper(b.dataset.voix === 'aigu' ? 1 : 0)));
  addEventListener('pointerdown', (ev) => { if ((ev.target as Element).closest('a,button')) return; const i = table.viser(ev.clientX, ev.clientY); if (i >= 0) taper(i); });
  addEventListener('pointermove', (ev) => { e.px = (ev.clientX / innerWidth) * 2 - 1; e.py = (ev.clientY / innerHeight) * 2 - 1; if (ev.pointerType === 'mouse') html.style.cursor = !(ev.target as Element).closest('a,button') && table.viser(ev.clientX, ev.clientY) >= 0 ? 'pointer' : ''; }, { passive: true });
  if (!('requestPermission' in (window.DeviceOrientationEvent ?? {}))) addEventListener('deviceorientation', (ev) => { if (ev.gamma === null || ev.beta === null) return; e.px = Math.max(-1, Math.min(1, ev.gamma / 28)); e.py = Math.max(-1, Math.min(1, (ev.beta - 48) / 34)); }, { passive: true });
  addEventListener('keydown', (ev) => { if (ev.repeat || (ev.target as Element).closest?.('a,button')) return; if (ev.key === 'f' || ev.key === 'F' || ev.key === ' ') taper(0); if (ev.key === 'j' || ev.key === 'J') taper(1); });
  const son = $('#son'), etat = () => son.setAttribute('aria-pressed', String(sonActif())); etat(); son.addEventListener('click', () => { reglerSon(!sonActif()); etat(); });
  $('#toile').addEventListener('webglcontextlost', (ev) => { ev.preventDefault(); gele = true; html.classList.remove('vivante', 'posee'); sans3D(); });
  Object.assign(attente, { __pas: pas, __couper: couper, __taper: taper });
  if (q.has('coupe')) couper(false);
}
void lancer();
