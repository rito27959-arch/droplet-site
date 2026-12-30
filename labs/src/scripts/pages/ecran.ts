// Les écrans vivants : la vraie capture, posée au pixel près sur l'écran de la scène (src/coins.json), qui joue toute seule ou se lève vers nous au défilement.
import { anime, borne, doux, part, vue } from './mini';

/** La perspective qui pose un rectangle l × h sur quatre points (haut gauche, haut droit, bas droit, bas gauche). */
function pose(l: number, h: number, q: number[][]) {
  const [[x0, y0], [x1, y1], [x2, y2], [x3, y3]] = q, a = x1 - x2, b = x3 - x2, c = x0 - x1 + x2 - x3, d = y1 - y2, e = y3 - y2, f = y0 - y1 + y2 - y3, D = a * e - b * d, g = (c * e - b * f) / D, k = (a * f - c * d) / D;
  return `matrix3d(${[(x1 - x0 + g * x1) / l, (y1 - y0 + g * y1) / l, 0, g / l, (x3 - x0 + k * x3) / h, (y3 - y0 + k * y3) / h, 0, k / h, 0, 0, 1, 0, x0, y0, 0, 1].map((n) => +n.toFixed(8)).join(',')})`;
}
/** Les coins, en pixels du cadre, pour une image en « cover » centrée. */
const coins = (n: string, L: number, H: number, ra: number, ay = 0.5) => { const l = Math.max(L, H * ra), h = l / ra, q = n.split(',').map(Number); return [0, 1, 2, 3].map((i) => [(L - l) / 2 + q[i * 2] * l, (H - h) * ay + q[i * 2 + 1] * h]); };

export function ecrans() {
  document.querySelectorAll<HTMLElement>('[data-ecran]').forEach((z) => {
    const e = z.querySelector<HTMLElement>('.ecran'), cadre = z.querySelector<HTMLElement>('.cadre') ?? z; if (!e) return; const leve = z.dataset.ecran === 'leve' && anime(), ra0 = +e.dataset.ratio!; let L = 0, H = 0, de: number[][] = [], vers: number[][] = [], l = 0, h = 0;
    const taille = () => { L = cadre.clientWidth; H = cadre.clientHeight; const v = z.dataset.vue ?? vue(); de = coins(e.dataset[v]!, L, H, v === 'm' ? 0.5 : 16 / 9, v === 'm' ? 0.75 : 0.5);
      if (leve) { const haut = ra0 < 1, y0 = 84, bas = L < 700 ? 150 : 120; h = Math.min(H - y0 - bas, haut ? (Math.min(L * 0.8, 430)) / ra0 : (L - (L < 700 ? 28 : 160)) / ra0); l = h * ra0; const x = (L - l) / 2, y = haut || L >= 700 ? y0 + (H - y0 - bas - h) / 2 : H * 0.40 - h / 2; vers = [[x, y], [x + l, y], [x + l, y + h], [x, y + h]]; } else { l = Math.max(Math.hypot(de[1][0] - de[0][0], de[1][1] - de[0][1]), Math.hypot(de[2][0] - de[3][0], de[2][1] - de[3][1])); h = l / ra0; vers = de; }
      e.style.width = `${l}px`; e.style.height = `${h}px`; e.style.fontSize = `${l / 100}px`; };
    let p = -1; const placer = (n: number, joue: number) => { e.style.setProperty('--q', joue.toFixed(4)); if (n === p) return; p = n; z.style.setProperty('--p', n.toFixed(4)); e.style.transform = pose(l, h, de.map((a, i) => a.map((x, j) => x + (vers[i][j] - x) * n))); };
    // Dans la scène, l'écran d'origine s'éteint quand le sien se lève.
    const trou = leve ? cadre.insertBefore(document.createElement('div'), z.querySelector('.voile')) : null; if (trou) trou.className = `trou trou--${e.classList[1].slice(7)}`; const creuser = () => { if (trou) { trou.style.width = `${l}px`; trou.style.height = `${h}px`; trou.style.fontSize = e.style.fontSize; trou.style.transform = pose(l, h, de); } };
    taille(); creuser(); placer(0, 0); e.classList.add('la'); let tour = 0; const refaire = () => { const q = p; p = -1; taille(); creuser(); placer(q, +e.style.getPropertyValue('--q')); }; addEventListener('resize', refaire);
    if (!anime()) { placer(0, 1); return; }
    if (leve) { // Au défilement : l'écran quitte la scène, vient en face, puis joue.
      let but = 0, s = 0, court = false, avant = 0, seul = -0.7; /* À l'arrivée, l'écran commence à vivre tout seul ; le défilement fait le reste. */ const lire = () => { but = borne((scrollY - z.offsetTop) / Math.max(1, z.offsetHeight - innerHeight)); if (!court) { court = true; avant = 0; requestAnimationFrame(pas); } }, txt = z.querySelector<HTMLElement>('.leve__txt');
      const pas = (q: number) => { const dt = avant ? Math.min(0.1, (q - avant) / 1000) : 0.016; avant = q; seul = Math.min(1, seul + dt / 2.2); s += (but - s) * (1 - Math.exp(-dt * 10)); if (Math.abs(but - s) < 0.0004) s = but; placer(doux(part(s, 0.15, 0.54)), 0.45 * part(seul, 0, 1) + 0.55 * part(s, 0.46, 0.95)); if (txt) txt.style.opacity = String(1 - part(scrollY - z.offsetTop, innerHeight * 0.06, innerHeight * 0.27)); if (s !== but || seul < 1) requestAnimationFrame(pas); else court = false; };
      addEventListener('scroll', lire, { passive: true }); lire(); return; }
    // Tout seul, quand on le regarde ; encore une fois quand on le survole ou le touche.
    const jouer = () => { const moi = ++tour, t0 = performance.now(), pas = (q: number) => { if (moi !== tour) return; const k = Math.min(1, Math.max(0, (q - t0) / 3200)); placer(0, k); if (k < 1) requestAnimationFrame(pas); }; requestAnimationFrame(pas); };
    if (z.dataset.ecran !== 'pose') { new IntersectionObserver((x, o) => x.forEach((i) => { if (i.isIntersecting) { o.disconnect(); jouer(); } }), { threshold: 0.55 }).observe(cadre); z.addEventListener('pointerenter', jouer); }
  });
}

/** Kabi, le vrai : Rive ne se charge que sur sa fiche, quand son image se lève. Un doigt sur lui, il salue. */
export function kabi() {
  const c = document.querySelector<HTMLCanvasElement>('.leve .ecran canvas[data-rive]'); if (!c || !anime()) return; let fait = false;
  addEventListener('scroll', async () => { if (fait || scrollY < 40 || ((navigator as { deviceMemory?: number }).deviceMemory ?? 8) < 4 || (navigator as { connection?: { saveData?: boolean } }).connection?.saveData) return; fait = true; try { const { Rive, Layout, Fit, Alignment, RuntimeLoader } = await import('@rive-app/canvas'); RuntimeLoader.setWasmUrl((await import('@rive-app/canvas/rive.wasm?url')).default); Rive.suppressDeprecationWarnings = ['state-machine-inputs']; const r = new Rive({ src: '/media/kabi.riv', canvas: c, stateMachine: 'Kabi', autoplay: true, layout: new Layout({ fit: Fit.Contain, alignment: Alignment.Center }), onLoad: () => { const i = r.stateMachineInputs('Kabi') ?? [], d = (n: string) => i.find((x) => x.name === n), k = d('color'); if (k) k.value = 6; d('hi')?.fire(); setTimeout(() => c.parentElement!.classList.add('vit'), 260); c.closest('.ecran')!.addEventListener('pointerdown', () => d('hi')?.fire()); } }); } catch (e) { console.warn('Kabi reste fixe', e); } }, { passive: true });
}

/** Projets : les blocs quittent le téléphone et rejoignent le portable, portés par le défilement ; les premiers partent seuls. */
export function blocs() {
  const z = document.querySelector<HTMLElement>('[data-blocs]'); if (!z || !anime()) return; const J = JSON.parse(z.dataset.blocs!) as Record<'m' | 'k', number[][][]>, cadre = z.querySelector<HTMLElement>('.cadre')!, l = [...z.querySelectorAll<HTMLElement>('.blocs-vol i')]; let s = 0, t = 0, avant = 0, ici = false, A: number[][] = [], B: number[][] = [];
  const taille = () => { const v = vue(), ra = v === 'm' ? 0.5 : 16 / 9; A = coins(J[v][0].flat().join(','), cadre.clientWidth, cadre.clientHeight, ra); B = coins(J[v][1].flat().join(','), cadre.clientWidth, cadre.clientHeight, ra); }; taille(); addEventListener('resize', taille);
  const m = (q: number[][], x: number, y: number) => [0, 1].map((k) => (q[0][k] * (1 - x) + q[1][k] * x) * (1 - y) + (q[3][k] * (1 - x) + q[2][k] * x) * y);
  const pas = (q: number) => { if (!ici) return; requestAnimationFrame(pas); const dt = avant ? Math.min(0.1, (q - avant) / 1000) : 0.016; avant = q; t += dt; const but = borne((scrollY - z.offsetTop) / Math.max(1, z.offsetHeight - innerHeight)); s += (but - s) * (1 - Math.exp(-dt * 9)); const p = 0.3 * doux(part(t, 0.5, 2.2)) + 0.9 * s;
    l.forEach((e, i) => { const h = (i * 0.618) % 1, k = doux(part(p, (i / l.length) * 0.62, (i / l.length) * 0.62 + 0.4)), a = m(A, 0.25 + 0.5 * h, 0.12), b = m(B, 0.25 + 0.5 * ((i * 0.381) % 1), 0.3 + 0.4 * h), H = cadre.clientHeight; e.style.opacity = String(doux(part(k, 0.01, 0.1)) * (1 - doux(part(k, 0.9, 1)))); e.style.transform = `translate(${(a[0] + (b[0] - a[0]) * k + Math.sin(k * 3.14) * (h - 0.5) * H * 0.09).toFixed(1)}px,${(a[1] + (b[1] - a[1]) * k - Math.sin(k * 3.14) * H * (0.05 + 0.05 * h) + Math.sin(t * 1.6 + i) * 3).toFixed(1)}px) scale(${(1.25 - 0.75 * k).toFixed(3)}) rotate(${(-14 + 28 * h).toFixed(1)}deg)`; }); };
  new IntersectionObserver((x) => { const a = ici; ici = x[x.length - 1].isIntersecting; if (ici && !a) { avant = 0; requestAnimationFrame(pas); } }).observe(z);
}
