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
  if (q.has('mesure')) void import('./mesure').then((m) => m.mesurer());
  if (calme()) { sans3D(); return; }
  const debut = performance.now(), min = revu ? R.minimumRetour : R.minimum, tris = charge.querySelector<HTMLElement>(portrait ? '.grav--m .tris' : '.grav--k .tris')!;
  // Où sont la mèche et les triangles dans l'image : mesuré au moment où elle est produite.
  const pos = await fetch(`${R.dossier}/frise.json`).then((r) => r.json()).then((j) => j[cle]).catch(() => null) as { feu: number[]; tri: number[][][]; ratio: number } | null;
  // Un élément par triangle gravé, dans l'ordre où il s'allume : le long de la bande.
  const tri = (pos?.tri ?? []).map(() => { const i = tris.appendChild(document.createElement('i')); i.append(document.createElement('b')); return i; });
  const placer = () => { if (!pos) return; const W = innerWidth, H = innerHeight, k = Math.max(W / pos.ratio, H), w = k * pos.ratio, X = (x: number) => (W - w) / 2 + x * w, Y = (y: number) => (H - k) / 2 + y * k; charge.style.setProperty('--fx', `${X(pos.feu[0])}px`); charge.style.setProperty('--fy', `${Y(pos.feu[1])}px`); tri.forEach((t, i) => { const p = pos.tri[i].map((q) => [X(q[0]), Y(q[1])]), xs = p.map((q) => q[0]), ys = p.map((q) => q[1]), m = Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)) * 0.6, x0 = Math.min(...xs) - m, y0 = Math.min(...ys) - m, l = Math.max(...xs) + m - x0, h = Math.max(...ys) + m - y0, cx = (xs[0] + xs[1] + xs[2]) / 3 - x0, cy = (ys[0] + ys[1] + ys[2]) / 3 - y0;
    // La braise couve au creux de l'entaille (le centre du triangle) et s'éteint avant l'arête.
    t.style.cssText = `left:${x0.toFixed(1)}px;top:${y0.toFixed(1)}px;width:${l.toFixed(1)}px;height:${h.toFixed(1)}px;--cx:${cx.toFixed(1)}px;--cy:${cy.toFixed(1)}px;--r:${(m / 0.6).toFixed(1)}px`; (t.firstChild as HTMLElement).style.clipPath = `polygon(${p.map((q) => `${(cx + (q[0] - x0 - cx) * 0.93).toFixed(1)}px ${(cy + (q[1] - y0 - cy) * 0.93).toFixed(1)}px`).join(',')})`; }); };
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
  // Tout se règle sur une seule horloge, celle des images : le jeu ne se décale jamais.
  let agenda: { t: number; f: () => void; garde?: boolean }[] = []; const plus = (t: number, f: () => void, garde = false) => { const a = { t, f, garde }; agenda.push(a); return a; }, oublier = (a: { t: number; f: () => void } | null) => { agenda = agenda.filter((x) => x !== a); };
  let avant = performance.now(), gele = false, temps = 0; const pas = (dt: number) => { temps += dt; chrono(dt); const p = agenda.filter((a) => (a.t -= dt) <= 0); if (p.length) { agenda = agenda.filter((a) => a.t > 0); p.forEach((a) => a.f()); } table.image(dt); };
  const tour = (t: number) => { const dt = Math.min(0.1, Math.max(0, (t - avant) / 1000)); avant = t; if (!gele && !document.hidden) pas(dt); if (!(window as unknown as { __film?: boolean }).__film) requestAnimationFrame(tour); };
  html.classList.add('vivante'); requestAnimationFrame((t) => { avant = t; tour(t); });
  let T = -1, vite = 1, presse = false; const e = table.e, nbLettres = document.querySelectorAll('[data-titre-table] i').length;
  table.frapper(0, () => { jouer('grave', 1); T = 0; }, true);
  function chrono(dt: number) {
    if (T < 0) return; T += dt * vite; e.entree = Math.min(1, Math.max(0, (T - 0.02) / R.recul)); e.aube = Math.min(1, Math.max(0, (T - 0.12) / (R.recul * 0.9))); e.lettres = (T - R.titreA) / R.lettre;
    if (T > R.texteA && !html.classList.contains('posee')) html.classList.add('posee'); if (T > R.texteA + 3) T = R.texteA + 3;
  }
  // Un geste pendant l'entrée l'accélère, sans jamais la bloquer.
  const presser = () => { if (!presse && T < R.texteA) { presse = true; vite = 2.2; } }; addEventListener('wheel', presser, { passive: true }); addEventListener('keydown', presser); addEventListener('touchmove', () => { presser(); html.classList.add('defile'); }, { passive: true }); addEventListener('wheel', () => html.classList.add('defile'), { passive: true });

  const courant = $<HTMLButtonElement>('#courant'), dit = $('#consigne'), mot = courant.querySelector('b')!; let on = true;
  const dire = (s: string) => { if (dit.textContent !== s) dit.textContent = s; };
  const couper = (x: boolean) => {
    on = x; e.courant = on ? 1 : 0; agenda = agenda.filter((a) => a.garde); coups = []; clos = null; if (!on) { e.niveau = 0; e.ral = 0; e.ecran = 0; } fait = 0; repond = false;
    courant.setAttribute('aria-checked', String(on)); mot.textContent = on ? mot.dataset.oui! : mot.dataset.non!; dire(on ? dit.dataset.avec! : dit.dataset.sans!);
  };
  courant.addEventListener('click', () => couper(!on));

  // ── Le jeu : on bat un rythme, la colline le répète, un cinquième de la ville se rallume ──
  let coups: { i: number; t: number }[] = [], clos: ReturnType<typeof plus> | null = null, fait = 0, repond = false;
  // Quand l'écran du téléphone sort du cadre, « Bien reçu » entre par le bord droit. Une fois par rythme.
  const bulle = $('#bulle'), bulleDit = $('#bulle-dit'); let finBulle: ReturnType<typeof plus> | null = null;
  const recu = () => { if (table.telVu() >= R.telVu) return; oublier(finBulle); bulle.classList.add('la'); if (!bulleDit.textContent) bulleDit.textContent = bulle.textContent!.trim(); finBulle = plus(0.35 + R.bulle, () => { bulle.classList.remove('la'); finBulle = null; }, true); };
  const repondre = () => {
    const l = coups; coups = []; clos = null; if (!l.length) return; repond = true;
    const seul = on, base = seul ? 0 : fait / R.rythmes, part = 1 / R.rythmes, n = l.length, loin = [2400, 1700, 1200, 850, 600][Math.min(fait, 4)], force = 0.45 * 0.85 ** fait;
    // Mêmes intervalles, mêmes tons. Chaque coup allume sa part du quartier et le fait briller un instant.
    l.forEach((c, k) => plus(c.t - l[0].t + 0.001, () => {
      const a = base + (part * k) / n, b = base + (part * (k + 1)) / n; jouer(c.i ? 'aigu' : 'grave', force, loin); e.g0 = seul ? 0 : a; e.g1 = seul ? part : b; e.eclat = 1; if (!seul) e.niveau = b; e.ecran = 1; if (k === 0) recu();
      if (k === 0) plus(R.texteReponse, () => { if (on !== seul) return; if (!seul) dire(fait >= R.rythmes ? dit.dataset.plein! : fait > 1 ? dit.dataset.suite! : dit.dataset.rep!); });
      if (k === n - 1) { repond = false; if (!seul) { fait++; e.ral = fait >= R.rythmes ? nbLettres : fait * 2; if (fait >= R.rythmes) plus(1.4, () => { couper(true); dire(dit.dataset.plein!); plus(5, () => dire(dit.dataset.avec!)); }); else if (fait === 1) plus(3.2, () => { if (!on) dire(dit.dataset.suite!); }); } plus(2.5, () => { if (on) e.ecran = 0; }); }
    }));
  };
  const taper = (i: number) => {
    if (T < R.texteA * 0.8) return; const voix = i ? 'aigu' as const : 'grave' as const;
    table.frapper(i, () => { jouer(voix, 1); navigator.vibrate?.(12); if (repond || coups.length >= R.coupsMax) return; coups.push({ i, t: temps }); oublier(clos); clos = plus(coups.length >= R.coupsMax ? R.trajet : Math.max(R.silence, R.trajet), repondre); });
  };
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
