// Le voyage : un seul fil, conduit par le défilement naturel de la page. Table, tambour, véranda, coupure, noir à la lampe, porte.
import { ronfler } from '../son';
import { creerPorte, flammeDepart } from '../porte/scene';
import type { creerTable } from '../table/scene';
import { creerPassage } from './passage';
import { C, MEMOIRE, T } from './reglages';

type Table = Awaited<ReturnType<typeof creerTable>>; type Porte = Awaited<ReturnType<typeof creerPorte>>;
const html = document.documentElement, $ = <E extends HTMLElement>(s: string) => document.querySelector<E>(s)!, f = window as unknown as { __table?: Table; __taper?: (i: number) => void; __film?: boolean; __voyage?: unknown };
const borne = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x)), doux = (x: number) => { x = borne(x); return x * x * (3 - 2 * x); }, part = (v: number, [a, b]: number[]) => borne((v - a) / (b - a)), mix = (a: number, b: number, t: number) => a + (b - a) * t;
const vue = innerWidth < innerHeight * 0.85 ? 'M' : 'K';

/** Tout s'arrête ici si la 3D ne vient pas : la page redevient une suite d'images et de textes. */
const fixe = () => { html.classList.remove('anime'); };
const attendre = new Promise<boolean>((ok) => { const voir = () => { if (html.classList.contains('vivante')) ok(true); else if (html.classList.contains('fixe')) ok(false); else return; o.disconnect(); }, o = new MutationObserver(voir); o.observe(html, { attributes: true, attributeFilter: ['class'] }); voir(); });

async function lancer() {
  if (!(await attendre)) { fixe(); return; }
  new MutationObserver(() => { if (html.classList.contains('fixe')) fixe(); }).observe(html, { attributes: true, attributeFilter: ['class'] });
  const table = f.__table!, toileT = $('#toile'), toileV = $<HTMLCanvasElement>('#toile-passage'), toileP = $<HTMLCanvasElement>('#toile-porte'), scene = $('.v-scene'), piste = $('.v-piste'), textes = [...document.querySelectorAll<HTMLElement>('[data-v]')], effi = $('.v-effi');
  const passage = await creerPassage(toileV, vue), u = passage.u; void passage.charger().catch(console.warn);
  // Un écran, c'est la hauteur de la scène épinglée : la barre du navigateur peut aller et venir sans rien décaler.
  let ecran = 1; const lire = () => scrollY / ecran, mesurer = () => { ecran = scene.offsetHeight || innerHeight; passage.taille(); };
  mesurer(); addEventListener('resize', mesurer);
  // Un lien caché atteint au clavier : la page va le chercher.
  textes.forEach((t) => t.addEventListener('focusin', () => { const [a, b] = t.dataset.v!.split(',').map(Number); if (v < a || v > b) scrollTo({ top: mix(a, Math.min(b, T.fin), 0.6) * ecran }); }));

  // ── Une seule scène lourde en mémoire ──
  let porte: Porte | null = null, occupe = false, tableLa = true, porteLa = false, prechauffe = false, rate = false;
  const place = () => { if (!porte) return; const t = effi.querySelector<HTMLElement>('.porte__txt')!; porte.e.texte = innerHeight - t.offsetTop + 10; porte.taille(); };
  addEventListener('resize', place);
  async function memoire() {
    if (occupe) return; occupe = true;
    try {
      const veutPorte = vraie > MEMOIRE.porteVient || (porteLa && vraie > MEMOIRE.porteDort), veutTable = vraie < MEMOIRE.tableDort || (vraie < MEMOIRE.tableRevient && vraie < v - 0.002);
      if (tableLa && vraie > MEMOIRE.tableDort && !veutTable && v > T.noir[1]) { table.dormir(); tableLa = false; }
      if (porteLa && !veutPorte && v < T.eteint[0]) { porte!.dormir(); porteLa = false; }
      if (!tableLa && !porteLa && veutTable) { await table.reveiller(); tableLa = true; }
      if (!prechauffe && v > MEMOIRE.prechauffe) { prechauffe = true; const l = vue.toLowerCase(); [...['fond-calme', 'fond-lampe', 'fond-halo', 'fond-ombre', 'devant-calme', 'devant-lampe', 'devant-alpha'].map((n) => `/porte/${l}-${n}.avif`), '/porte/porte.json', '/portrait/effi-porte.webp'].forEach((x) => void fetch(x).then((q) => q.blob()).catch(() => {})); }
      if (!porteLa && !tableLa && veutPorte && !rate) { if (porte) await porte.reveiller(); else { porte = await creerPorte(toileP); porte.e.conduit = true; toileP.addEventListener('webglcontextlost', (e) => { e.preventDefault(); html.classList.add('fixe'); }); } place(); porteLa = true; }
    } catch (e) { console.warn(e); rate = true; html.classList.add('fixe'); } finally { occupe = false; }
  }

  // ── La coupure : une horloge, pas le doigt ──
  let coupee = false, tc = 0; const vil = [1, 1, 1, 1, 1]; let mai = 1, cie = 1, nuit = 1;
  function courant(dt: number) {
    if (!coupee && vraie >= T.coupe && v > T.coupe - 0.25) { coupee = true; tc = 0; } else if (coupee && vraie < T.rend) coupee = false;
    if (!coupee) { const d = dt / C.retour; for (let i = 0; i < 5; i++) vil[i] = Math.min(1, vil[i] + d); mai = Math.min(1, mai + d); cie = Math.min(1, cie + d); return; }
    // Le visiteur est déjà plus loin : elle se termine en un tiers de seconde, sans jamais le retenir.
    tc += dt * (v > T.nuit[1] ? Math.max(1, (C.fin - tc) / 0.3) : 1); const b = tc < C.baisse ? C.creux : mix(C.creux, 1, doux((tc - C.baisse) / 0.1)), tombe = (t: number) => 1 - borne((tc - t) / C.chute);
    for (let i = 0; i < 5; i++) vil[i] = Math.min(vil[i], b * tombe(C.collines + (4 - i) * C.ecart)) || (tc < C.collines ? b : 0); if (tc < C.collines) vil.fill(b);
    mai = (tc < C.collines ? b : 1) * tombe(C.maison); cie = Math.min(cie, 1 - 0.35 * doux((tc - C.collines) / 0.8)) * tombe(C.maison); nuit = tc < C.maison ? 1 : mix(0.33, 1, doux((tc - C.maison) / (C.fin - C.maison)));
  }

  let v = lire(), vraie = v, temps = 0, frappe = false, px = 0, py = 0;
  const secondes = (x: number) => { const e = T.effi; for (let i = 1; i < e.length; i++) if (x <= e[i][0]) return mix(e[i - 1][1], e[i][1], part(x, [e[i - 1][0], e[i][0]])); return e[e.length - 1][1]; };
  const montre = (c: HTMLElement, o: number) => { c.style.opacity = o.toFixed(3); c.style.visibility = o > 0.001 ? 'visible' : 'hidden'; };
  function pas(dt: number) {
    vraie = borne(lire(), 0, T.fin); v += (vraie - v) * (1 - Math.exp(-dt * 10)); if (Math.abs(vraie - v) < 0.0004) v = vraie; temps += dt; void memoire(); courant(dt);
    px += (table.e.px - px) * (1 - Math.exp(-dt * 3)); py += (table.e.py - py) * (1 - Math.exp(-dt * 3));
    // La table : la première frappe part seule, une fois par passage.
    if (v > T.frappe && !frappe && v < T.plonge[0]) { frappe = true; f.__taper?.(0); } if (v < 0.02) frappe = false;
    table.e.plonge = part(v, T.plonge); table.e.efface = part(v, T.efface); table.e.cache = v > T.noir[1] + 0.01; html.classList.toggle('parti', v > 0.16);
    const voile = tableLa ? doux(part(v, T.noir)) : 1; toileT.style.visibility = v > T.noir[1] + 0.01 ? 'hidden' : '';
    // Le tambour vu du dedans : on tombe par l'ouïe, on suit la fente, on remonte vers elle.
    const mo = doux(part(v, T.monte)); u.uT.value = temps; u.uTun.value = doux(part(v, T.tunnel)); u.uX.value = mix(-0.43, 0.02, doux(part(v, [1.1, 3.7]))) ; u.uPitch.value = mix(-1.15, 0.05, doux(part(v, [1.1, 1.7]))) + mo * 1.5; u.uY.value = mix(0.06, -0.02, doux(part(v, [1.1, 1.6]))) + mo * 0.125; u.uLarge.value = mix(0.009, 0.05, mo ** 2); u.uSoir.value = doux(part(v, [2.9, 3.4])); u.uBleu.value = passage.pret() ? 1 : 0;
    // La véranda, floue puis nette ; puis la nuit se referme sur la flamme, et la flamme glisse.
    const ve = doux(part(v, T.sort)), se = part(v, T.eteint), gl = doux(part(v, T.glisse)); u.uVer.value = ve; u.uFlou.value = 4 * (1 - doux(part(v, T.nette))); vil.forEach((x, i) => { u.uVil.value[i] = x; }); u.uMai.value = mai; u.uCie.value = cie; u.uNuit.value = nuit; u.uSerre.value = se; u.uVac.value = 0.05 * Math.sin(temps * 5.3) + 0.04 * Math.sin(temps * 2.1 + 1);
    const [fx, fy, ft] = passage.cadrer(1 + 0.06 * part(v, T.avance), px * 5, py * 2), boite = toileP.getBoundingClientRect(), [dx, dy, dk] = flammeDepart(boite.width, boite.height), d = passage.dpr();
    u.uFl.value.set(mix(fx, dx, gl) * d, (mix(fy, dy, gl) - 40 * Math.sin(Math.PI * gl) * (innerHeight / 900)) * d, mix(ft, dk, gl) * 34 * d, doux((se - 0.45) / 0.5)); u.uHalo.value = 1;
    if (v > T.eteint[1]) u.uVer.value = 0; if (v > T.sort[1]) { u.uTun.value = 0; u.uSoir.value = 0; }
    const op = porteLa ? doux(part(v, T.porte)) : 0; montre(toileP, op); montre(toileV, v > T.porte[1] && porteLa ? 0 : voile); if (voile > 0 && op < 1) passage.image();
    if (porteLa && op > 0) { porte!.e.px = table.e.px; porte!.e.py = table.e.py; porte!.e.t = secondes(v); porte!.image(dt); }
    ronfler(v > 4 && v < T.nuit[1] && mai > 0.3 ? doux((v - 4) / 0.4) : 0);
    // Les textes : toujours dans la page, montrés à leur tour.
    textes.forEach((t) => { const [a, b] = t.dataset.v!.split(',').map(Number); let la = v >= a && v <= b; if (t === effi) la = porteLa && v >= a - 0.5 && porte!.e.t >= porte!.dit(); if (t.dataset.coupe !== undefined) la = la && coupee && tc > C.texte; t.classList.toggle('la', la); if (t === effi) t.classList.toggle('dit', la); });
  }
  piste.style.setProperty('--ecrans', String(T.fin + 1)); let avant = performance.now();
  const tour = (t: number) => { const dt = borne((t - avant) / 1000, 0, 0.1); avant = t; if (!html.classList.contains('anime')) return; if (!document.hidden) pas(dt); requestAnimationFrame(tour); };
  f.__voyage = { pas, v: () => v, etat: () => ({ v, vraie, tableLa, porteLa, coupee, tc, occupe }), aller: (x: number) => scrollTo({ top: x * ecran, behavior: 'instant' as ScrollBehavior }), infos: () => ({ table: table.info.memory, porte: porteLa, passage: passage.info.memory }) };
  pas(0); if (!f.__film) requestAnimationFrame(tour);
}
void lancer();
