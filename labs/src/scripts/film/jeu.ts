// « Les collines répondent » : on bat un rythme, chaque colline le répète à son tour, et l'une d'elles se rallume. Au cinquième, toute la vallée.
import type { creerFilm } from './scene';
type Film = Awaited<ReturnType<typeof creerFilm>>; type Son = { coup: (i: number, force: number, loin: number) => void; avecSon: () => void; son: () => boolean };
const FILTRE = [2400, 1700, 1200, 850, 600], PHRASE: [number, number][] = [[0, 0], [0.46, 1], [0.72, 1], [1.18, 0]];
export function creerJeu(film: Film, son: Son) {
  const $ = <E extends HTMLElement>(s: string) => document.querySelector<E>(s)!, dit = $('#consigne'), avec = $<HTMLButtonElement>('#avec-son'), eteindre = $<HTMLButtonElement>('#eteindre'), f = film.fin; let la = false, t = 0, coups: { i: number; t: number }[] = [], clos = -1, lances = 0, oisif = 0, agenda: { t: number; f: () => void }[] = [];
  const dire = (s: string) => { if (dit.textContent !== s) dit.textContent = s; }, plus = (d: number, g: () => void) => agenda.push({ t: t + d, f: g });
  const repondre = () => { const l = coups; coups = []; clos = -1; if (!l.length || lances >= 5) return; const r = lances++; dire(dit.dataset.relais!); for (let c = 0; c < 5; c++) l.forEach((x, k) => plus(c * 0.42 + x.t - l[0].t + 0.001, () => { son.coup(x.i, 0.55 * 0.8 ** c, FILTRE[c]); if (!k) f.fr[c] = 0; if (c === r) f.niv[c] = (k + 1) / l.length; }));
    plus(1.9 + l[l.length - 1].t - l[0].t, () => { f.titre = lances / 5; if (lances >= 5) { f.maison = 1; dire(dit.dataset.plein!); eteindre.hidden = false; } else if (!coups.length) dire(dit.dataset.encore!); }); };
  const battre = (i: number, seul = false) => { if (!la) return; film.frapper(i, t); son.coup(i, 1, 0); if (!seul) { oisif = 0; navigator.vibrate?.(12); if (!son.son()) avec.hidden = false; } if (coups.length < 6 && lances < 5) { coups.push({ i, t }); clos = t + 0.9; } };
  document.querySelectorAll<HTMLButtonElement>('[data-voix]').forEach((b) => { b.addEventListener('pointerdown', (e) => { e.preventDefault(); battre(b.dataset.voix === 'aigu' ? 1 : 0); }); b.addEventListener('click', (e) => { if (e.detail === 0) battre(b.dataset.voix === 'aigu' ? 1 : 0); }); });
  addEventListener('keydown', (e) => { if (!la || e.repeat || (e.target as Element).closest?.('a,button,input,textarea')) return; const k = e.key.toLowerCase(); if (k === 'f') battre(0); else if (k === 'j') battre(1); });
  avec.addEventListener('click', () => { son.avecSon(); avec.hidden = true; });
  const noir = () => { agenda = []; coups = []; clos = -1; lances = 0; f.niv.fill(0); f.maison = 0; f.titre = 0; oisif = 0; eteindre.hidden = true; dire(dit.dataset.battez!); }; eteindre.addEventListener('click', () => { noir(); $('[data-voix]').focus({ preventScroll: true }); });
  return { battre, pas(dt: number, s: number) { t += dt; const ici = s > 41.2; if (ici !== la) { la = ici; if (la) noir(); else { agenda = []; if (s < 38) { f.niv.fill(0); f.vu.fill(0); f.maison = f.maisonV = 0; f.titre = 0; } } } const p = agenda.filter((a) => a.t <= t); if (p.length) { agenda = agenda.filter((a) => a.t > t); p.forEach((a) => a.f()); } if (!la) return; if (clos > 0 && t > clos) repondre();
    // Si personne ne joue, le tambour bat seul sa phrase : la vallée finit par se rallumer.
    oisif += dt; if (oisif > (lances ? 6 : 3.5) && lances < 5 && !coups.length) { oisif = 0; PHRASE.forEach(([d, i]) => plus(d + 0.01, () => battre(i, true))); } } };
}
