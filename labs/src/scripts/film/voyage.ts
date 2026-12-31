// Le pupitre du voyage : le défilement tire le film par un ressort, les temps forts se jouent à l'horloge, ou le film se lit tout seul.
import { calme } from '../niveau';
import type { creerPorte } from '../porte/scene';
import { APRES, cadence, DUREE, ECRANS, ENTREE, FIN, PORTE, S, V as I, versS, versV } from './reglages';
import { creerFilm } from './scene';
import { creerBande } from './son';
import { creerJeu } from './jeu';
import { reglette } from './gamme';

const html = document.documentElement, $ = <E extends HTMLElement>(s: string) => document.querySelector<E>(s)!, borne = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));
const filme = !!(window as unknown as { __film?: boolean }).__film; type Porte = Awaited<ReturnType<typeof creerPorte>>;
const fixe = () => { html.classList.remove('anime', 'pret'); html.classList.add('fixe'); };

/** Le chargement : la flamme éclaire la frise, un triangle après l'autre, avec la progression réelle. */
async function frise(charge: HTMLElement) {
  const M = innerWidth < innerHeight * 0.85, pos = (await fetch('/table/frise.json').then((r) => r.json()).then((j) => j[M ? 'M' : 'K']).catch(() => null)) as { feu: number[]; tri: number[][][]; ratio: number } | null, tris = charge.querySelector<HTMLElement>(M ? '.grav--m .tris' : '.grav--k .tris')!; if (!pos) return () => {};
  const tri = pos.tri.map(() => { const i = tris.appendChild(document.createElement('i')); i.append(document.createElement('b')); return i; }), W = innerWidth, H = charge.clientHeight, k = Math.max(W / pos.ratio, H), w = k * pos.ratio, X = (x: number) => (W - w) / 2 + x * w, Y = (y: number) => (H - k) / 2 + y * k;
  charge.style.setProperty('--fx', `${X(pos.feu[0])}px`); charge.style.setProperty('--fy', `${Y(pos.feu[1])}px`);
  tri.forEach((t, i) => { const p = pos.tri[i].map((q) => [X(q[0]), Y(q[1])]), xs = p.map((q) => q[0]), ys = p.map((q) => q[1]), m = Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)) * 0.6, x0 = Math.min(...xs) - m, y0 = Math.min(...ys) - m, l = Math.max(...xs) + m - x0, h = Math.max(...ys) + m - y0, cx = (xs[0] + xs[1] + xs[2]) / 3 - x0, cy = (ys[0] + ys[1] + ys[2]) / 3 - y0; t.style.cssText = `left:${x0.toFixed(1)}px;top:${y0.toFixed(1)}px;width:${l.toFixed(1)}px;height:${h.toFixed(1)}px;--cx:${cx.toFixed(1)}px;--cy:${cy.toFixed(1)}px;--r:${(m / 0.6).toFixed(1)}px`; (t.firstChild as HTMLElement).style.clipPath = `polygon(${p.map((q) => `${(cx + (q[0] - x0 - cx) * 0.93).toFixed(1)}px ${(cy + (q[1] - y0 - cy) * 0.93).toFixed(1)}px`).join(',')})`; });
  return (p: number) => { charge.style.setProperty('--p', p.toFixed(3)); const n = p >= 1 ? tri.length : Math.floor(p * tri.length); tri.forEach((x, i) => x.classList.toggle('la', i < n)); };
}

async function lancer() {
  if (calme()) { fixe(); return; }
  const scene = $('.f-scene'), piste = $('.f-piste'), toile = $<HTMLCanvasElement>('#film'), toileP = $<HTMLCanvasElement>('#toile-porte'), lire = $<HTMLButtonElement>('#lire'), son = $<HTMLButtonElement>('#son'), charge = $('#charge'), textes = [...document.querySelectorAll<HTMLElement>('[data-s]')].map((e) => ({ e, l: e.dataset.s!.split(' ').map((x) => x.split(',').map(Number)) })), effi = $('.f-effi');
  piste.style.setProperty('--ecrans', String(ECRANS + 1)); const pied = $('.pied'), mesurer = () => document.documentElement.style.setProperty('--pied', `${pied.offsetHeight}px`); new ResizeObserver(mesurer).observe(pied); mesurer();
  const avance = await frise(charge); let reel = 0, film: Awaited<ReturnType<typeof creerFilm>>;
  try { film = await creerFilm(toile, JSON.parse(toile.dataset.textes!), (p) => { reel = p; avance(p); }, html.lang); } catch (e) { console.warn('film indisponible', e); fixe(); return; }
  void reel; avance(1); // La carte a manqué de mémoire : on recharge au niveau en dessous, à la même place. Au plus léger, la page fixe.
  const perdu = (e: Event) => { e.preventDefault(); const bas = film.gamme.nom === 'haut' ? 'moyen' : film.gamme.nom === 'moyen' ? 'leger' : ''; if (!bas) { fixe(); return; } try { sessionStorage.setItem('gamme', bas); location.reload(); } catch { fixe(); } }; toile.addEventListener('webglcontextlost', perdu); toileP.addEventListener('webglcontextlost', perdu);

  // ── Le son : coupé tant qu'on ne le demande pas ──
  let ctx: AudioContext | null = null, bande: ReturnType<typeof creerBande> | null = null, actif = false;
  const reglerSon = (oui: boolean) => { actif = oui; son.setAttribute('aria-pressed', String(actif)); if (actif && !ctx) { ctx = new AudioContext(); bande = creerBande(ctx, ctx.destination); } void ctx?.resume(); if (ctx) bande!.volume(actif ? 1 : 0, ctx.currentTime); };
  son.addEventListener('click', () => reglerSon(!actif));

  // ── La porte : sa photo garde son propre calcul. Elle se charge pendant les projets. ──
  let porte: Porte | null = null, porteLa = false, occupe = false, rate = false;
  const temps = (s: number) => { let i = 1; while (i < PORTE.length - 1 && s > PORTE[i][0]) i++; const [a, b] = [PORTE[i - 1], PORTE[i]]; return a[1] + (b[1] - a[1]) * borne((s - a[0]) / (b[0] - a[0]), 0, 1); };
  const placer = () => { if (!porte) return; const t = effi.querySelector<HTMLElement>('.porte__txt')!; porte.e.texte = scene.offsetHeight - t.offsetTop + 10; porte.taille(); };
  async function garderPorte(s: number) {
    if (occupe || rate) return; const veut = s > 25.5 && s < 41.5; if (veut === porteLa) return; occupe = true;
    try { if (veut) { if (porte) await porte.reveiller(); else { porte = await (await import('../porte/scene')).creerPorte(toileP); porte.e.conduit = true; porte.e.avanceL = 1.75; } placer(); porte.e.t = 2.3; porte.image(0.001); film.prendrePorte(toileP); porteLa = true; } else { porte!.dormir(); porteLa = false; } } catch (e) { console.warn(e); rate = true; fixe(); } finally { occupe = false; }
  }
  // ── Kabi : l'image fixe d'abord, puis Rive quand on approche du mur ──
  const kf = $<HTMLImageElement>('#kabi-fixe'), kc = $<HTMLCanvasElement>('#kabi-vif'); let kabi: 0 | 1 | 2 | 3 | 4 = 0, rive: { cleanup(): void } | null = null;
  async function garderKabi(s: number) {
    if (s < 21 || s > 31) { if (rive) { rive.cleanup(); rive = null; kabi = 0; } return; } if (kabi) { if (kabi === 4) { const x = kc.getContext('2d')?.getImageData(kc.width >> 1, kc.height >> 1, 1, 1).data; if (x && x[3] > 0) kabi = 3; } if (kabi === 3 && s > 25.8 && s < 29.2) film.peindreKabi(kc, kc.width, kc.height); return; } kabi = 1;
    kf.loading = 'eager'; await kf.decode().catch(() => {}); film.peindreKabi(kf, kf.naturalWidth || 500, kf.naturalHeight || 600); kabi = 2;
    try { const { Rive, Layout, Fit, Alignment, RuntimeLoader } = await import('@rive-app/canvas'); RuntimeLoader.setWasmUrl((await import('@rive-app/canvas/rive.wasm?url')).default); Rive.suppressDeprecationWarnings = ['state-machine-inputs']; const R = new Rive({ src: '/media/kabi.riv', canvas: kc, stateMachine: 'Kabi', autoplay: true, layout: new Layout({ fit: Fit.Contain, alignment: Alignment.Center }), onLoad: () => { const i = R.stateMachineInputs('Kabi') ?? [], d = (n: string) => i.find((x) => x.name === n); const c = d('color'); if (c) c.value = 6; d('hi')?.fire(); setTimeout(() => { if (rive) kabi = 4; }, 200); } }); rive = R; } catch (e) { console.warn('Kabi reste fixe', e); }
  }

  // ── Le ressort ──
  let saut = 0, dAvant = 0, plancher = 0, repere = 0, s = ENTREE, vs = 0, joue = false, t = 0, entree = true; const ecran = () => scene.offsetHeight, voulu = () => { const v = (scrollY - piste.offsetTop) / ecran(); return v > ECRANS ? FIN + (APRES - FIN) * borne((v - ECRANS) / 0.85, 0, 1) : borne(versS(borne(v, 0, ECRANS)), 0, FIN); };
  const bouton = () => { lire.setAttribute('aria-pressed', String(joue)); lire.querySelector('span')!.textContent = joue ? lire.dataset.pause! : lire.dataset.lire!; html.classList.toggle('lit', joue); }, aller = (x: number, doux = false) => scrollTo({ top: Math.round(piste.offsetTop + versV(x) * ecran()), behavior: (doux ? 'smooth' : 'instant') as ScrollBehavior });
  lire.addEventListener('click', () => { joue = !joue; if (joue) vs = 0; bouton(); }); const lacher = () => { if (joue) { joue = false; vs = 0; bouton(); } };
  addEventListener('wheel', lacher, { passive: true }); addEventListener('touchmove', lacher, { passive: true }); addEventListener('keydown', (e) => { if (['ArrowDown', 'ArrowUp', 'PageDown', 'PageUp', 'Home', 'End'].includes(e.key)) lacher(); });
  addEventListener('pointermove', (e) => { film.e.px = (e.clientX / innerWidth) * 2 - 1; film.e.py = (e.clientY / innerHeight) * 2 - 1; }, { passive: true });
  if (!('requestPermission' in (window.DeviceOrientationEvent ?? {}))) addEventListener('deviceorientation', (e) => { if (e.gamma === null || e.beta === null) return; film.e.px = borne(e.gamma / 28, -1, 1); film.e.py = borne((e.beta - 48) / 34, -1, 1); }, { passive: true });
  let large = innerWidth; addEventListener('resize', () => { if ((innerWidth < innerHeight * 0.85 ? 'M' : 'K') !== film.vue) { location.reload(); return; } if (innerWidth === large && Math.abs(toile.clientHeight - scene.offsetHeight) < 2 && scene.offsetHeight === dernH) return; large = innerWidth; dernH = scene.offsetHeight; film.taille(); if (porteLa) { placer(); porte!.image(0.001); film.prendrePorte(toileP); } }); let dernH = scene.offsetHeight;
  // Un lien caché atteint au clavier : la page va le chercher.
  textes.forEach(({ e, l }) => e.addEventListener('focusin', () => { if (l.some(([a, b]) => s >= a && s <= b)) return; lacher(); aller(l[0][0] + (Math.min(l[0][1], FIN) - l[0][0]) * 0.5); }));
  function avancer(dt: number) {
    const s0 = s, sAvant = dAvant; dAvant = s;
    if (entree) { s = Math.min(0, s + dt * (scrollY > 40 ? 2.4 : 1)); vs = 1; if (s >= 0) { entree = false; vs = 0; html.classList.add('posee'); } return s0; }
    if (joue) { s = Math.min(FIN, s + dt * cadence(s)); vs = cadence(s); if (s >= FIN) lacher(); aller(s); }
    else {
      const v0 = voulu(); if (plancher && (v0 < repere - 0.35 || v0 >= plancher)) plancher = 0; else if (plancher) repere = Math.max(repere, v0);
      if (!plancher && vs >= 0) for (const [a, b] of S.forts) if (s >= a && s < b && v0 >= a && v0 < b && (sAvant < a || v0 > s + 0.1)) { plancher = b; repere = v0; }
      // Un grand saut (tout en bas, d'un geste) : on ne rembobine pas quarante secondes, l'image passe par le noir et reprend juste avant.
      if (Math.abs(v0 - s) > 13) saut = Math.max(saut, 0.001); if (saut) { saut += dt; film.e.noir = saut < 0.14 ? 1 - saut / 0.14 : 0; if (saut >= 0.14) { plancher = 0; vs = 0; s = borne(v0 - Math.sign(v0 - s) * 0.9, 0, APRES); saut = 0; } return s0; } if (film.e.noir < 1 && (!film.libreA(s) || (s > 30.2 && s < 40.6 && !porteLa))) { film.e.noir = 0; return s0; } // On ne rouvre les yeux que lorsque le lieu est là.
      film.e.noir = Math.min(1, film.e.noir + dt / 0.35);
      const c = Math.max(v0, plancher), pousse = vs >= 0 && S.forts.some(([a, b]) => s >= a && s < b && c >= b), loin = Math.abs(c - s) > 9 ? 2.4 : 1;
      const n = Math.max(1, Math.ceil(dt / 0.008)), h = dt / n; for (let i = 0; i < n; i++) { vs += (34 * (c - s) - 10 * vs) * h; vs = borne(vs, -4 * loin, 2.6 * loin); if (pousse) vs = borne(vs, 0.95, loin > 1 ? 5 : 1.25); s = borne(s + vs * h, 0, APRES); } if (Math.abs(c - s) < 0.0008 && Math.abs(vs) < 0.004) { s = c; vs = 0; }
    }
    // On n'entre jamais dans un lieu dont l'image n'est pas là : la caméra attend sur le seuil.
    if (!film.libreA(s) || (s > 30.2 && s < 40.6 && !porteLa)) { s = s0; vs = 0; }
    return s0;
  }
  const jeu = creerJeu(film, { coup: (i, force, loin) => { if (actif && ctx?.state === 'running') bande!.coup(i, force, loin); } });
  /** Une image du film à l'instant s, avec la porte et les textes. */
  function image(s: number, t: number, dt: number, v: number, obt: number) {
    if (!film.memoire(s)) { fixe(); return; } void garderPorte(s); void garderKabi(s); const surP = porteLa && s >= 32.4 && s <= 38.4; toileP.style.visibility = surP ? 'visible' : 'hidden';
    if (surP) { porte!.e.px = film.e.px * Math.min(1, Math.max(0, Math.min((s - 32.4) / 1.2, (38.4 - s) / 1))); porte!.e.py = film.e.py * Math.min(1, Math.max(0, Math.min((s - 32.4) / 1.2, (38.4 - s) / 1))); porte!.e.t = temps(s); porte!.image(dt); } else { if (s > 38.4 && porteLa && !remise) { porte!.e.px = porte!.e.py = porte!.e.lx = porte!.e.ly = 0; porte!.e.t = 2.3; porte!.image(0.001); film.prendrePorte(toileP); remise = true; } if (s < 38.4) remise = false; film.image(s, t, dt, v, obt); }
    jeu.pas(dt, s); textes.forEach(({ e, l }) => { let la = film.e.noir > 0.5 && l.some(([a, b]) => s >= a && s <= b); if (e === effi) la = surP && s > 34 && s < 38 && porte!.e.t >= porte!.dit(); e.classList.toggle('la', la); e.classList.toggle('dit', la); });
  }
  // ── La définition : deux réglages, un pour le mouvement (60 images par seconde), un pour la caméra posée (l'image entière de l'écran). ──
  const gm = film.gamme, vif = reglette(gm.vif, gm.vifMax, gm.vifMin, 14.5), pose = reglette(gm.repos, gm.repos, gm.reposMin, 30); let remise = false, repos = false, calmeDepuis = 0, muet = 0, intervalle = 16.7, unSurDeux = false, passe = false; film.taille(filme ? 1 : vif.d);
  /** Posée depuis un cinquième de seconde : pleine définition. Elle repart : définition du mouvement. */
  const poser = (t: number, vit: number) => { const lent = !entree && !film.chargeEnCours() && film.allure(s) * Math.abs(vit) < (repos ? 0.05 : 0.018); if (!lent) calmeDepuis = t; const veut = lent && t - calmeDepuis > 190; if (veut !== repos) { repos = veut; film.taille(repos ? pose.d : vif.d, repos); muet = t + 350; } };
  /** Aucune mesure pendant un chargement, un changement de taille ou l'entrée. */
  const noter = (ms: number) => { const t = performance.now(); if (film.chargeEnCours()) muet = t + 500; if (t < muet || entree || document.hidden) return; const g = repos ? pose : vif; if (g.noter(ms, t)) { film.taille(g.d, repos); muet = t + 250; } unSurDeux = intervalle < 11 && g.ms > 6.6; };
  let avant = 0, avantR = 0; function tour(q: number) { if (!html.classList.contains('anime')) return; if (avantR) intervalle += (Math.min(q - avantR, 50) - intervalle) * (q - avantR < intervalle ? 0.2 : 0.02); avantR = q; passe = !passe; if (unSurDeux && passe) { requestAnimationFrame(tour); return; } // Écran à 120 Hz : 60 images régulières plutôt que 80 inégales.
    const dt = Math.min(0.1, avant ? (q - avant) / 1000 : 0.016); avant = q; const vu = scrollY < piste.offsetTop + piste.offsetHeight; if (!document.hidden && vu) { t += dt; const s0 = avancer(dt); poser(q, vs); film.chrono.debut(); image(s, t, dt, vs, 1 / 48); film.chrono.fin(noter); if (bande && ctx?.state === 'running') bande.regler(s, s0, actif ? film.allure(s) * Math.min(1, Math.abs(vs)) : 0, ctx.currentTime + 0.01); } requestAnimationFrame(tour); }
  image(ENTREE, 0, 0, 0, 1 / 48); html.classList.add('pret'); bouton();
  if (scrollY > 40) { s = 0; entree = false; html.classList.add('posee'); s = voulu(); await film.charger(s).catch(fixe); }
  if (new URLSearchParams(location.search).has('mesure')) { const b = document.body.appendChild(document.createElement('pre')); b.style.cssText = 'position:fixed;left:8px;top:64px;z-index:99;margin:0;padding:8px 10px;background:#000c;color:#fff;font:13px/1.45 monospace;pointer-events:none'; setInterval(() => { const g = repos ? pose : vif, o = film.etatM(); b.textContent = `${gm.nom} | ${repos ? 'posée' : 'en mouvement'}\ndéfinition ${g.d.toFixed(2)} sur ${devicePixelRatio.toFixed(2)}\ntoile ${toile.width} × ${toile.height}\ncalcul ${g.ms.toFixed(1)} ms (${film.chrono.source})\nécran ${(1000 / intervalle).toFixed(0)} Hz, une image sur ${unSurDeux ? 2 : 1}\nmémoire ${o.mo} Mo, s ${s.toFixed(1)}`; }, 300); }
  if (!filme) requestAnimationFrame(tour);
  else Object.assign(window, { __f: { film, S, async prete(x: number) { s = x; await film.charger(x); for (let i = 0; i < 400; i++) { await garderPorte(x); await garderKabi(x); if (!occupe && (x < 25.6 || x > 41.4 || porteLa) && (kabi !== 1)) break; await new Promise((k) => setTimeout(k, 25)); } if (x >= 0) html.classList.add('posee'); }, etat: () => ({ def: repos ? pose.d : vif.d, repos, ms: (repos ? pose : vif).ms, source: film.chrono.source, gamme: gm.nom, toile: [toile.width, toile.height], intervalle }), image: (x: number, dt = 1 / 30) => image(x, x + 20, dt, 1, 1 / 60), memoire: () => film.etatM(), jeu, cadence, avancer: (dt: number) => { avancer(dt); return [s, vs]; }, sauter: (x: number) => { entree = false; s = x; vs = 0; }, voulu, aller, FIN, DUREE, I,
    async piste(d: number, chemin: number[]) { const o = new OfflineAudioContext(2, Math.ceil(48000 * d), 48000), b = creerBande(o, o.destination); let x0 = -9; for (let i = 0; i <= d * 60; i++) { const j = Math.min(chemin.length - 1, Math.round((i / 60) * 30)), x = chemin[j]; b.regler(x, x0, film.allure(x) * 0.8, i / 60); x0 = x; } const r = await o.startRendering(), l = r.getChannelData(0), dr = r.getChannelData(1), v = new Int16Array(l.length * 2); for (let i = 0; i < l.length; i++) { v[i * 2] = borne(l[i], -1, 1) * 32767; v[i * 2 + 1] = borne(dr[i], -1, 1) * 32767; } const u = new Uint8Array(v.buffer); let q = ''; for (let i = 0; i < u.length; i += 32768) q += String.fromCharCode(...u.subarray(i, i + 32768)); return btoa(q); } } });
}
if (document.querySelector('#film')) void lancer();
