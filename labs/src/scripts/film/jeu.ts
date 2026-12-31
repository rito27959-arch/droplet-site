// La fin : la vallée est encore noire. Un coup sur le tambour, l'onde part, les collines se rallument l'une après l'autre. Ensuite, chaque coup les fait briller.
import type { creerFilm } from './scene';
type Film = Awaited<ReturnType<typeof creerFilm>>; type Son = { coup: (i: number, force: number, loin: number) => void };
const FILTRE = [2400, 1700, 1200, 850, 600];
export function creerJeu(film: Film, son: Son) {
  const dit = document.querySelector<HTMLElement>('#consigne')!, lieu = document.querySelector<HTMLElement>('.f-fin')!, f = film.fin; let la = false, t = 0, allumee = false, attente = 0, dernier = -9, agenda: { t: number; f: () => void }[] = [];
  const dire = (s: string) => { if (dit.textContent !== s) dit.textContent = s; }, plus = (d: number, g: () => void) => agenda.push({ t: t + d, f: g });
  const battre = (i: number, seul = false) => { if (!la) return; film.frapper(i, t); son.coup(i, 1, 0); if (!seul) navigator.vibrate?.(12); if (t - dernier < 0.3) return; dernier = t; lieu.classList.add('battu'); if (!allumee) dire(dit.dataset.relais!);
    for (let c = 0; c < 5; c++) plus(0.16 + c * 0.3, () => { son.coup(i, 0.45 * 0.8 ** c, FILTRE[c]); f.fr[c] = 0; f.niv[c] = 1; f.ec[c] = 1; }); if (!allumee) { allumee = true; plus(1.75, () => { f.maison = 1; f.titre = 1; dire(dit.dataset.plein!); }); } };
  document.querySelectorAll<HTMLButtonElement>('[data-voix]').forEach((b) => { const i = b.dataset.voix === 'aigu' ? 1 : 0; b.addEventListener('pointerdown', () => battre(i)); b.addEventListener('click', (e) => { if (e.detail === 0) battre(i); }); });
  addEventListener('keydown', (e) => { if (!la || e.repeat || (e.target as Element).closest?.('a,button,input,textarea')) return; const k = e.key.toLowerCase(); if (k === 'f') battre(0); else if (k === 'j') battre(1); });
  /** Arrivé directement en bas : la vallée est déjà rallumée. */
  const allumer = () => { if (allumee) return; allumee = true; f.niv.fill(1); f.vu.fill(1); f.maison = f.titre = f.maisonV = f.titreV = 1; lieu.classList.add('battu'); dire(dit.dataset.plein!); };
  const eteindre = () => { agenda = []; allumee = false; f.niv.fill(0); f.vu.fill(0); f.ec.fill(0); f.maison = f.maisonV = f.titre = 0; lieu.classList.remove('battu'); dire(dit.dataset.battez!); };
  return { battre, pas(dt: number, s: number) { t += dt; const ici = s > 41.2 && s < 42.6; if (ici !== la) { la = ici; attente = 0; } if (s >= 42.8) allumer(); if (s < 38 && allumee) eteindre(); const p = agenda.filter((a) => a.t <= t); if (p.length) { agenda = agenda.filter((a) => a.t > t); p.forEach((a) => a.f()); }
    if (la && !allumee) { const [x, y] = film.versEcran(0); lieu.style.setProperty('--tx', `${x.toFixed(0)}px`); lieu.style.setProperty('--ty', `${y.toFixed(0)}px`); // Sans visiteur, le tambour bat une fois tout seul.
      attente += dt; if (attente > 3.2) battre(0, true); } } };
}
