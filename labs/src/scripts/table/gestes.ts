// Les entrées communes à la table et à la fin : doigt, souris, clavier, inclinaison, bouton du son.
import { reglerSon, sonActif } from '../son';
import type { creerTable } from './scene';
type Table = Awaited<ReturnType<typeof creerTable>>;

/** immobile : ni parallaxe ni inclinaison (réglage « réduire les animations »). */
export function brancher(table: Table, taper: (i: number) => void, immobile = false) {
  const html = document.documentElement, e = table.e, bouge = (x: number, y: number) => { if (!immobile) { e.px = x; e.py = y; } };
  document.querySelectorAll<HTMLButtonElement>('[data-voix]').forEach((b) => b.addEventListener('click', () => taper(b.dataset.voix === 'aigu' ? 1 : 0)));
  addEventListener('pointerdown', (ev) => { if ((ev.target as Element).closest('a,button')) return; const i = table.viser(ev.clientX, ev.clientY); if (i >= 0) taper(i); });
  addEventListener('pointermove', (ev) => { bouge((ev.clientX / innerWidth) * 2 - 1, (ev.clientY / innerHeight) * 2 - 1); if (ev.pointerType === 'mouse') html.style.cursor = !(ev.target as Element).closest('a,button') && table.viser(ev.clientX, ev.clientY) >= 0 ? 'pointer' : ''; }, { passive: true });
  if (!('requestPermission' in (window.DeviceOrientationEvent ?? {}))) addEventListener('deviceorientation', (ev) => { if (ev.gamma === null || ev.beta === null) return; bouge(Math.max(-1, Math.min(1, ev.gamma / 28)), Math.max(-1, Math.min(1, (ev.beta - 48) / 34))); }, { passive: true });
  addEventListener('keydown', (ev) => { if (ev.repeat || (ev.target as Element).closest?.('a,button')) return; if (ev.key === 'f' || ev.key === 'F' || ev.key === ' ') taper(0); if (ev.key === 'j' || ev.key === 'J') taper(1); });
  const son = document.querySelector<HTMLButtonElement>('#son')!, etat = () => son.setAttribute('aria-pressed', String(sonActif())); etat(); son.addEventListener('click', () => { reglerSon(!sonActif()); etat(); });
}
