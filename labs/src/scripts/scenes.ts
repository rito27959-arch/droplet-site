// ============================================================================
// LA CHORÉGRAPHIE DES GOUTTES — où elles vont, page après page, au défilement.
//
// Accueil :
//   • héros      : une grande goutte au centre, le titre « Droplet Labs »
//                  tordu à travers elle, deux gouttelettes qui gravitent ;
//   • manifeste  : elle se retire sur le côté et s'assombrit ;
//   • spécimens  : elle se divise en cinq, une par projet, chacune dans la
//                  couleur de son produit ; celle du projet lu grossit et
//                  s'allume, les autres tournent autour ;
//   • ensuite    : les cinq se refondent en une, qui accompagne la lecture.
// Autres pages : une goutte dans la couleur de la page, en haut à droite.
//
// La dernière goutte (gérée par le moteur) suit le curseur.
// ============================================================================

import { Liquide, rgb, type EtatLiquide, type Goutte } from './liquide';

const GLACE = rgb('#9fe8ff');
type Scene = { nom: string; el: HTMLElement };

let moteur: Liquide | null = null;
let scenes: Scene[] = [];
let accents: [number, number, number][] = [];
let accentPage: [number, number, number] = GLACE;
let accueil = false;
let actifSpecimen = -1;

function lireCouleurs() {
  if (!moteur) return;
  const s = getComputedStyle(document.documentElement);
  const fond = s.getPropertyValue('--color-abyss').trim() || '#000000';
  const encre = s.getPropertyValue('--color-foam').trim() || '#f2f4f8';
  const enRgb = (c: string): [number, number, number] => (c.startsWith('#') ? rgb(c) : [0, 0, 0]);
  moteur.couleurs(enRgb(fond), enRgb(encre));
}

function lierPage() {
  const main = document.querySelector<HTMLElement>('main');
  accueil = main?.dataset.accueil === 'oui';
  accentPage = main?.dataset.goutte ? rgb(main.dataset.goutte) : GLACE;
  scenes = [...document.querySelectorAll<HTMLElement>('[data-scene]')].map((el) => ({ nom: el.dataset.scene!, el }));
  accents = [...document.querySelectorAll<HTMLElement>('[data-specimen]')].map((el) => rgb(el.dataset.accent ?? '#9fe8ff'));
  actifSpecimen = -1;
  moteur?.texte(accueil ? ['Droplet', 'Labs'] : []);
  lireCouleurs();
}

const g = (x: number, y: number, z: number, r: number, c: [number, number, number]): Goutte => ({ x, y, z, r, c });

function etat(t: number): EtatLiquide {
  const m = moteur!;
  const coin = m.monde(1, 1);
  const L = coin.x;
  const H = coin.y;
  const etroit = coin.aspect < 0.9;
  const orbite = (i: number, rayon: number, vitesse: number) => ({
    x: Math.cos(t * vitesse + i * 2.1) * rayon,
    y: Math.sin(t * vitesse * 0.8 + i * 2.1) * rayon * 0.55,
  });

  if (!accueil) {
    return {
      gouttes: [g(etroit ? L * 0.55 : L * 0.62, etroit ? H * 0.62 : H * 0.48, -0.6, etroit ? 0.42 : 0.62, accentPage)],
      lueur: 0.4,
      texte: 0,
    };
  }

  // La scène active : la dernière dont le haut a passé le milieu de l'écran.
  const vh = innerHeight;
  let nom = 'heros';
  let p = 0;
  for (const s of scenes) {
    const r = s.el.getBoundingClientRect();
    if (r.top < vh * 0.55) {
      nom = s.nom;
      p = Math.min(1, Math.max(0, -r.top / Math.max(1, r.height - vh)));
    }
  }

  switch (nom) {
    case 'heros': {
      const o1 = orbite(0, 1.7, 0.35);
      const o2 = orbite(1, 1.5, 0.28);
      return {
        gouttes: [
          g(etroit ? L * 0.25 : 0.35, etroit ? H * 0.32 : H * 0.36, 0, etroit ? L * 0.36 : 0.72, [0.82, 0.93, 1]),
          g(o1.x * (etroit ? 0.45 : 1), o1.y * (etroit ? 0.5 : 1) + (etroit ? H * 0.5 : 0), -0.4, etroit ? 0.12 : 0.2, [0.62, 0.9, 1]),
          g(o2.x * (etroit ? 0.45 : 1), o2.y * (etroit ? 0.5 : 1) + (etroit ? H * 0.5 : 0), 0.3, etroit ? 0.08 : 0.13, [1, 0.8, 0.95]),
        ],
        lueur: 0.12,
        texte: 1,
      };
    }
    case 'manifeste':
      return {
        gouttes: [g(etroit ? L * 0.5 : L * 0.66, etroit ? H * 0.6 : -H * 0.1, -0.8, etroit ? 0.5 : 0.78, [0.8, 0.9, 1])],
        lueur: 0.1,
        texte: 0,
      };
    case 'specimens': {
      const n = Math.max(1, accents.length);
      const actif = Math.min(n - 1, Math.floor(p * n * 0.999));
      if (actif !== actifSpecimen) {
        actifSpecimen = actif;
        document.querySelector('[data-scene="specimens"]')?.setAttribute('data-actif', String(actif));
      }
      const cx = etroit ? 0 : L * 0.05;
      const cy = etroit ? H * 0.6 : 0.02;
      const gouttes = accents.map((c, i) => {
        if (i === actif) return g(cx, cy, 0, etroit ? L * 0.4 : 0.82, c);
        const o = orbite(i, etroit ? L * 0.85 : 1.55, 0.22);
        return g(cx + o.x, cy + o.y * (etroit ? 0.8 : 1.2), -0.5 + (i % 2) * 0.6, 0.2, c);
      });
      return { gouttes, lueur: 0.75, texte: 0 };
    }
    case 'histoire':
      return { gouttes: [g(etroit ? L * 0.6 : L * 0.72, H * 0.6, -1.2, 0.45, [1, 0.45, 0.55])], lueur: 0.35, texte: 0 };
    case 'fin':
      return { gouttes: [g(0, etroit ? H * 0.42 : 0.1, -0.4, etroit ? 0.55 : 0.85, [0.75, 0.92, 1])], lueur: 0.3, texte: 0 };
    default:
      return {
        gouttes: [g(etroit ? L * 0.55 : -L * 0.68, etroit ? H * 0.62 : H * 0.05, -0.9, etroit ? 0.4 : 0.6, [0.75, 0.9, 1])],
        lueur: 0.25,
        texte: 0,
      };
  }
}

export function demarrerScenes() {
  const toile = document.getElementById('liquide') as HTMLCanvasElement | null;
  if (!toile || moteur) return;
  try {
    moteur = new Liquide(toile, '/liquide/studio.jpg');
  } catch {
    document.documentElement.classList.add('sans-liquide');
    return;
  }
  document.documentElement.classList.add('liquide-actif');
  (window as unknown as { __liquide: Liquide }).__liquide = moteur;
  moteur.redimensionner();
  addEventListener('resize', () => moteur?.redimensionner());
  new MutationObserver(lireCouleurs).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  document.addEventListener('astro:page-load', lierPage);
  document.addEventListener('astro:after-swap', () => document.documentElement.classList.add('liquide-actif'));
  // Le titre est dessiné avec la police du site : on attend qu'elle soit là.
  document.fonts?.load('800 100px "Bricolage Grotesque Variable"').then(lierPage, lierPage);
  lierPage();

  if (new URLSearchParams(location.search).has('film')) {
    // La vidéo de présentation : le temps avance image par image.
    let ft = 0;
    (window as unknown as { __film: (dt: number) => void }).__film = (dt: number) => {
      ft += dt;
      moteur!.viser(etat(ft));
      moteur!.avancer(dt);
    };
    return;
  }
  const t0 = performance.now();
  const boucle = (now: number) => {
    requestAnimationFrame(boucle);
    if (document.hidden) return;
    moteur!.viser(etat((now - t0) / 1000));
  };
  requestAnimationFrame(boucle);
  moteur.demarrer();
}

/** Aller au projet `i` dans la section des spécimens. */
export function allerAuSpecimen(i: number) {
  const s = document.querySelector<HTMLElement>('[data-scene="specimens"]');
  if (!s) return;
  const n = document.querySelectorAll('[data-specimen]').length;
  const haut = s.getBoundingClientRect().top + scrollY;
  scrollTo({ top: haut + ((s.offsetHeight - innerHeight) * (i + 0.5)) / n, behavior: 'smooth' });
}
