// Le pupitre : le défilement tire la séquence par un ressort, les temps forts se jouent à l'horloge, ou le film se lit tout seul.
import { calme } from '../niveau';
import { DUREE, S } from './reglages';
import { creerFilm } from './scene';
import { creerBande } from './son';

const html = document.documentElement, $ = <E extends HTMLElement>(s: string) => document.querySelector<E>(s)!, borne = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));
const filme = !!(window as unknown as { __film?: boolean }).__film, scene = $('.f-scene'), piste = $('.f-piste'), toile = $<HTMLCanvasElement>('#film'), lire = $<HTMLButtonElement>('#lire'), son = $<HTMLButtonElement>('#son');
const fixe = () => { html.classList.remove('anime'); html.classList.add('fixe'); };

async function lancer() {
  if (calme()) { fixe(); return; }
  const lignes = JSON.parse(toile.dataset.textes!); let film: Awaited<ReturnType<typeof creerFilm>>;
  try { film = await creerFilm(toile, lignes, (p) => html.style.setProperty('--p', p.toFixed(3))); } catch (e) { console.warn('film indisponible', e); fixe(); return; }
  toile.addEventListener('webglcontextlost', (e) => { e.preventDefault(); fixe(); });

  // ── Le son : coupé tant qu'on ne le demande pas ──
  let ctx: AudioContext | null = null, bande: ReturnType<typeof creerBande> | null = null, actif = false;
  son.addEventListener('click', () => { actif = !actif; son.setAttribute('aria-pressed', String(actif)); if (actif && !ctx) { ctx = new AudioContext(); bande = creerBande(ctx, ctx.destination); } void ctx?.resume(); if (ctx) bande!.volume(actif ? 1 : 0, ctx.currentTime); });

  // ── Le ressort ──
  let dAvant = 0, plancher = 0, repere = 0, s = 0, vs = 0, joue = false, t = 0, dernier = 0; const course = () => Math.max(1, piste.offsetHeight - scene.offsetHeight), voulu = () => borne((scrollY - piste.offsetTop) / course(), 0, 1) * DUREE;
  const etat = () => { lire.setAttribute('aria-pressed', String(joue)); lire.querySelector('span')!.textContent = joue ? lire.dataset.pause! : s >= DUREE - 0.05 ? lire.dataset.encore! : lire.dataset.lire!; html.classList.toggle('lit', joue); };
  const suivre = () => { dernier = Math.round(piste.offsetTop + (s / DUREE) * course()); scrollTo({ top: dernier, behavior: 'instant' as ScrollBehavior }); };
  lire.addEventListener('click', () => { if (!joue && s >= DUREE - 0.05) { s = 0; vs = 0; } joue = !joue; etat(); }); const rendre = () => { if (joue) { joue = false; vs = 1; etat(); } };
  addEventListener('wheel', rendre, { passive: true }); addEventListener('touchmove', rendre, { passive: true }); addEventListener('keydown', (e) => { if (['ArrowDown', 'ArrowUp', 'PageDown', 'PageUp', 'Home', 'End'].includes(e.key)) rendre(); });
  addEventListener('pointermove', (e) => { film.e.px = (e.clientX / innerWidth) * 2 - 1; film.e.py = (e.clientY / innerHeight) * 2 - 1; }, { passive: true }); addEventListener('resize', () => { if ((innerWidth < innerHeight * 0.85 ? 'M' : 'K') !== film.vue) { location.reload(); return; } film.taille(); });
  function avancer(dt: number) {
    const s0 = s, sAvant = dAvant; dAvant = s; if (joue) { s = Math.min(DUREE, s + dt); vs = 1; if (s >= DUREE) { joue = false; vs = 0; etat(); } suivre(); }
    else {
      // Un temps fort lancé va au bout, même si le doigt s'arrête ; ensuite la séquence attend là, et ne recule que si l'on remonte la page.
      const v0 = voulu(); if (plancher && (v0 < repere - 0.35 || v0 >= plancher)) plancher = 0; else if (plancher) repere = Math.max(repere, v0);
      if (!plancher && vs >= 0) for (const [a, b] of S.forts) if (s >= a && s < b && v0 >= a && v0 < b && (sAvant < a || v0 > s + 0.1)) { plancher = b; repere = v0; }
      const c = Math.max(v0, plancher), pousse = vs >= 0 && S.forts.some(([a, b]) => s >= a && s < b && c >= b);
      // Masse et frein : léger dépassement (amortissement 0,86), deux fois et demie la vitesse réelle au plus, pour que l'image reste un film.
      const n = Math.max(1, Math.ceil(dt / 0.008)), h = dt / n; for (let i = 0; i < n; i++) { vs += (34 * (c - s) - 10 * vs) * h; vs = borne(vs, -4, 2.6); if (pousse) vs = borne(vs, 0.95, 1.25); s = borne(s + vs * h, 0, DUREE); } if (Math.abs(c - s) < 0.0008 && Math.abs(vs) < 0.004) { s = c; vs = 0; }
    }
    return s0;
  }
  // ── La définition suit la vitesse réelle de l'appareil ──
  let dpr = Math.min(devicePixelRatio || 1, 1.75), moy = 16, n = 0; film.taille(filme ? 1 : dpr); const adapter = (ms: number) => { moy += (Math.min(ms, 200) - moy) * 0.05; if (++n > 45) { n = 0; if (moy > 24 && dpr > 0.7) { dpr = Math.max(0.7, dpr * 0.85); film.taille(dpr); moy = 18; } } };
  let avant = 0; function tour(q: number) { const dt = Math.min(0.1, avant ? (q - avant) / 1000 : 0.016); if (avant) adapter(q - avant); avant = q; if (!html.classList.contains('anime')) return; if (!document.hidden) { t += dt; const s0 = avancer(dt); film.image(s, t, dt, vs, 1 / 48); if (bande && ctx?.state === 'running') bande.regler(s, s0, actif ? film.allure(s) * Math.min(1, Math.abs(vs)) : 0, ctx.currentTime + 0.01); } requestAnimationFrame(tour); }
  html.classList.add('pret'); etat();
  if (!filme) requestAnimationFrame(tour);
  // Pour le tournage : l'image d'un instant exact, et la piste calculée par le même code que le son en direct.
  else Object.assign(window, { __f: { film, image: (x: number) => film.image(x, x + 20, 1 / 30, 1, 1 / 60), async piste(d: number) { const o = new OfflineAudioContext(2, Math.ceil(48000 * d), 48000), b = creerBande(o, o.destination); let x0 = -1; for (let i = 0; i <= d * 60; i++) { const x = i / 60; b.regler(Math.min(x, DUREE), x0, film.allure(Math.min(x, DUREE)), x); x0 = x; } const r = await o.startRendering(), l = r.getChannelData(0), dr = r.getChannelData(1), v = new Int16Array(l.length * 2); for (let i = 0; i < l.length; i++) { v[i * 2] = borne(l[i], -1, 1) * 32767; v[i * 2 + 1] = borne(dr[i], -1, 1) * 32767; } const u = new Uint8Array(v.buffer); let q = ''; for (let i = 0; i < u.length; i += 32768) q += String.fromCharCode(...u.subarray(i, i + 32768)); return btoa(q); }, /** Le ressort seul, pour vérifier le défilement. */ avancer: (dt: number) => { avancer(dt); return [s, vs]; }, voulu } });
}
void lancer();
