// La fin : la ville est noire. On bat un rythme, les cinq collines se le passent, et chacune rallume ses feux.
import { calme } from '../niveau';
import { jouer, sonActif, reglerSon } from '../son';
import { brancher } from './gestes';
import { F } from './reglages';

const html = document.documentElement, $ = <E extends HTMLElement>(s: string) => document.querySelector<E>(s)!;
const q = new URLSearchParams(location.search), fenetre = window as unknown as { __lent: number; __table?: unknown; __film?: boolean };
/** Sans 3D : la ville déjà rallumée, en image, avec les mêmes boutons. */
function sans3D() { clearTimeout(fenetre.__lent); html.classList.remove('vivante', 'posee'); html.classList.add('fixe', 'allume'); }

// « Passer le mot » : le partage du téléphone, ou l'adresse copiée. Il marche aussi sans 3D.
const passer = $<HTMLButtonElement>('#passer');
passer.addEventListener('click', () => {
  const d = { title: 'Droplet Labs', url: new URL(passer.dataset.url!, location.origin).href }, mot = passer.querySelector('span')!, avant = mot.textContent;
  if (navigator.share) { navigator.share(d).catch(() => {}); return; }
  void navigator.clipboard?.writeText(d.url).then(() => { if (passer.dataset.tenu) return; passer.dataset.tenu = '1'; mot.textContent = passer.dataset.fait!; setTimeout(() => { mot.textContent = avant; delete passer.dataset.tenu; }, 1800); });
});

async function lancer() {
  if (q.has('mesure')) void import('./mesure').then((m) => m.mesurer());
  const doux = calme(); // « réduire les animations » : des fondus, sans anneau, sans secousse, sans jeu automatique
  let table: Awaited<ReturnType<typeof import('./scene')['creerTable']>>;
  try { await document.fonts.load('800 condensed 100px "Bricolage Grotesque Variable"', 'PASSE').catch(() => {}); const m = await import('./scene'); table = await m.creerTable($('#toile'), (p) => html.style.setProperty('--p', p.toFixed(3)), { cinq: true }); } catch (err) { console.warn('3D indisponible', err); sans3D(); return; }
  fenetre.__table = table; clearTimeout(fenetre.__lent); const e = table.e, nbLettres = document.querySelectorAll('[data-titre-table] i').length;
  e.calme = doux; table.figer(doux);

  // ── Une seule horloge, celle des images ──
  let agenda: { t: number; f: () => void }[] = [], temps = 0, avant = performance.now(), gele = false;
  const plus = (t: number, f: () => void) => { const a = { t, f }; agenda.push(a); return a; }, oublier = (a: { t: number; f: () => void } | null) => { agenda = agenda.filter((x) => x !== a); };
  const pas = (dt: number) => {
    temps += dt; const p = agenda.filter((a) => (a.t -= dt) <= 0); if (p.length) { agenda = agenda.filter((a) => a.t > 0); p.sort((a, b) => a.t - b.t).forEach((a) => a.f()); }
    vague(dt); nuit(dt); seul(dt); table.image(dt); };
  const tour = (t: number) => { const dt = Math.min(0.1, Math.max(0, (t - avant) / 1000)); avant = t; if (!gele && !document.hidden) pas(dt); if (!fenetre.__film) requestAnimationFrame(tour); };

  const dit = $('#consigne'), eteindre = $<HTMLButtonElement>('#eteindre'), avecSon = $<HTMLButtonElement>('#avec-son');
  const dire = (s: string) => { if (dit.textContent !== s) dit.textContent = s; };

  // ── Le relais ──
  // `lances` : rythmes partis dans la vallée ; `finis` : rythmes que la dernière colline a répétés.
  let coups: { i: number; t: number }[] = [], clos: ReturnType<typeof plus> | null = null, lances = 0, finis = 0, onde: { c: number; t: number } | null = null;
  const repondre = () => {
    const l = coups; coups = []; clos = null; if (!l.length || lances >= F.rythmes) return; const r = lances++, n = l.length, duree = l[n - 1].t - l[0].t;
    dire(dit.dataset.relais!);
    for (let c = 0; c < 5; c++) l.forEach((x, k) => plus(c * F.ecart + x.t - l[0].t, () => {
      jouer(x.i ? 'aigu' : 'grave', F.force * F.affaibli ** c, F.filtre[c]); table.allumer(c, (r + k / n) / F.rythmes, (r + (k + 1) / n) / F.rythmes, F.affaibli ** (c * 0.6), !doux);
      if (k === 0 && c < 4 && !doux) onde = { c, t: 0 };
    }));
    plus(4 * F.ecart + duree + 0.05, () => { finis++; e.ral = Math.max(e.ral, finis >= F.rythmes ? nbLettres : finis * 2); if (finis >= F.rythmes) plus(0.7, allume); else if (lances === finis && !coups.length) plus(1.2, () => { if (lances < F.rythmes && lances === finis) dire(dit.dataset.encore!); }); });
  };
  // Entre deux collines, le message se voit passer : un front bleu remonte la vallée en 0,55 s.
  const vague = (dt: number) => { if (!onde) { e.monteF = 0; return; } onde.t += dt; const k = onde.t / F.ecart; e.monte = (onde.c + 0.5 + k) / 5; e.monteF = Math.max(0, Math.min(1, k / 0.2, (1.15 - k) / 0.3)) * 0.75 ** onde.c; if (k >= 1.15) onde = null; };

  // ── Tout est allumé, puis la nuit revient ──
  const allume = () => { html.classList.add('allume'); e.porte = 1; dire(dit.dataset.plein!); plus(3.2, () => { dire(''); eteindre.hidden = false; }); };
  let baisse = -1;
  eteindre.addEventListener('click', () => { if (baisse >= 0) return; agenda = []; coups = []; clos = null; onde = null; baisse = 0; html.classList.remove('allume'); e.porte = 0; e.ral = 0; eteindre.hidden = true; $('[data-voix]').focus({ preventScroll: true }); });
  // De la colline la plus lointaine à la plus proche.
  const nuit = (dt: number) => { if (baisse < 0) return; baisse += dt / F.eteindre; e.cols.forEach((x, c) => { const v = Math.min(1, Math.max(0, (baisse - (4 - c) * 0.13) / 0.48)); x.niv = Math.min(x.niv, 1 - v); x.g0 = x.g1 = -1; }); if (baisse >= 1) { e.cols.forEach((x) => { x.niv = 0; }); baisse = -1; lances = finis = 0; oisif = 0; premier = true; dire(dit.dataset.battez!); } };

  // ── Battre ──
  const battre = (i: number, force: number) => {
    const note = () => {
      jouer(i ? 'aigu' : 'grave', force); if (baisse >= 0 || lances >= F.rythmes || coups.length >= F.coupsMax) return;
      coups.push({ i, t: temps }); oublier(clos); clos = plus(coups.length >= F.coupsMax ? F.reponse : F.silence + F.reponse, repondre); };
    if (doux) note(); else table.frapper(i, note);
  };
  let auto: ReturnType<typeof plus>[] = [], oisif = 0, premier = true, demande = false;
  const taper = (i: number) => {
    // Le visiteur prend la main : le tambour se tait et son début de phrase est oublié.
    if (auto.length) { auto.forEach(oublier); auto = []; coups = []; oublier(clos); clos = null; }
    oisif = 0; premier = false; navigator.vibrate?.(12); battre(i, 1);
    if (!demande && !sonActif()) { demande = true; avecSon.hidden = false; plus(7, () => { avecSon.hidden = true; }); }
  };
  // Personne ne joue : après 4 s le tambour bat une phrase, puis une toutes les 9 s, jusqu'à la dernière lumière.
  const seul = (dt: number) => {
    if (doux || baisse >= 0 || lances >= F.rythmes) return; oisif += dt; if (oisif < (premier ? F.attente : F.reprise) || clos) return;
    oisif = 0; premier = false; auto = F.phrase.map(([t, i, f]) => { const a = plus(t, () => { auto = auto.filter((x) => x !== a); battre(i, f); }); return a; });
  };
  avecSon.addEventListener('click', () => { if (!sonActif()) reglerSon(true); $('#son').setAttribute('aria-pressed', 'true'); avecSon.hidden = true; });
  $('#son').addEventListener('click', () => { avecSon.hidden = true; });
  brancher(table, taper, doux);
  $('#toile').addEventListener('webglcontextlost', (ev) => { ev.preventDefault(); gele = true; sans3D(); });

  html.classList.add('vivante'); setTimeout(() => html.classList.add('posee'), 500);
  requestAnimationFrame((t) => { avant = t; tour(t); });
  Object.assign(fenetre, { __pas: pas, __taper: taper, __etat: () => ({ lances, finis, niveaux: e.cols.map((c) => +c.niv.toFixed(2)) }) });
}
void lancer();
