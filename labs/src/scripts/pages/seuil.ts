// Fondateur : la porte du voyage. La lampe se lève toute seule à l'arrivée, puis le défilement nous avance. Sa photo garde ses valeurs exactes : seul le fondu validé la mène du noir à la photo.
import { anime, borne } from './mini';
const lieu = document.querySelector<HTMLElement>('[data-lieu="porte"]');
export async function seuil() {
  if (!lieu || !anime() || !document.createElement('canvas').getContext('webgl2')) return; const toile = lieu.querySelector('canvas')!, txt = lieu.querySelector<HTMLElement>('.porte__txt')!, cadre = lieu.querySelector<HTMLElement>('.cadre')!;
  const po = await (await import('../porte/scene')).creerPorte(toile); po.e.conduit = true; po.e.avanceL = 0.4; const placer = () => { po.e.texte = cadre.offsetHeight - txt.offsetTop + 10; po.taille(); }; placer(); addEventListener('resize', placer); await document.fonts?.ready; placer();
  let ici = false, avant = 0, t = 1.9, s = 0, passe = false; const voulu = () => borne((scrollY - lieu.offsetTop) / Math.max(1, lieu.offsetHeight - innerHeight));
  const pas = (q: number) => { if (!ici) return; requestAnimationFrame(pas); passe = !passe; const b = voulu(); if (t >= 5.6 && Math.abs(b - s) < 0.0004 && passe) return; const dt = avant ? Math.min(0.1, (q - avant) / 1000) : 0.016; avant = q; if (t < 5.6) t = Math.min(5.6, t + dt * 1.15); s += (b - s) * (1 - Math.exp(-dt * 7)); po.e.t = Math.max(1.9, t + s * 7.4 * borne((t - 3) / 2.6)); po.image(dt); };
  po.e.t = t; po.image(0.001); lieu.classList.add('vit'); toile.addEventListener('webglcontextlost', () => lieu.classList.remove('vit')); addEventListener('pointermove', (e) => { po.e.px = (e.clientX / innerWidth) * 2 - 1; po.e.py = (e.clientY / innerHeight) * 2 - 1; }, { passive: true });
  new IntersectionObserver((x) => { const a = ici; ici = x[x.length - 1].isIntersecting; if (ici && !a) { avant = 0; requestAnimationFrame(pas); } }).observe(lieu);
}
