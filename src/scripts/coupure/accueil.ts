// Le chef d'orchestre de l'accueil : la scène, le défilement, la barre d'état.

import Lenis from 'lenis';
import 'lenis/dist/lenis.css';
import type { TextesScene } from './scene';
import { Son } from './son';

function webglDisponible() {
  try {
    const c = document.createElement('canvas');
    return !!(c.getContext('webgl2') || c.getContext('webgl'));
  } catch {
    return false;
  }
}

export async function demarrerAccueil() {
  const racine = document.querySelector<HTMLElement>('[data-coupure]');
  if (!racine) return;
  const html = document.documentElement;
  const calme = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const film = new URLSearchParams(location.search).has('film');

  const lenis = calme || film ? null : new Lenis({ anchors: true, lerp: 0.09 });
  if (lenis) {
    const boucle = (t: number) => {
      lenis.raf(t);
      requestAnimationFrame(boucle);
    };
    requestAnimationFrame(boucle);
  }

  // Les fonctions : la piste de texte géant suit le défilement.
  const piste = racine.querySelector<HTMLElement>('[data-piste]');
  const sectionFonctions = racine.querySelector<HTMLElement>('#fonctions');
  const fonctions = piste ? [...piste.children] as HTMLElement[] : [];
  const majPiste = () => {
    if (!piste || !sectionFonctions || !html.classList.contains('gl')) return;
    const r = sectionFonctions.getBoundingClientRect();
    const p = Math.min(1, Math.max(0, -r.top / Math.max(1, r.height - innerHeight)));
    const course = piste.scrollWidth - innerWidth;
    piste.style.setProperty('--piste', String(Math.max(0, course) * p));
    const v = lenis ? Math.max(-6, Math.min(6, -lenis.velocity * 0.12)) : 0;
    piste.style.setProperty('--penche', `${v.toFixed(2)}deg`);
    let meilleur: HTMLElement | null = null;
    let d = Infinity;
    for (const f of fonctions) {
      const b = f.getBoundingClientRect();
      const e = Math.abs(b.left + Math.min(b.width, innerWidth * 0.6) / 2 - innerWidth / 2);
      if (e < d) {
        d = e;
        meilleur = f;
      }
    }
    fonctions.forEach((f) => f.classList.toggle('est-visee', f === meilleur));
  };
  addEventListener('scroll', majPiste, { passive: true });
  lenis?.on('scroll', majPiste);

  // Le chargement : un compteur qui suit vraiment ce qui arrive.
  const nombre = racine.querySelector<HTMLElement>('[data-chargement-nombre]');
  let avance = 0;
  const compter = (cible: number) => {
    const pas = () => {
      avance += Math.max(1, (cible - avance) * 0.18);
      if (avance > cible) avance = cible;
      if (nombre) nombre.textContent = String(Math.round(avance));
      if (avance < cible) requestAnimationFrame(pas);
    };
    requestAnimationFrame(pas);
  };
  const pret = () => {
    if (nombre) nombre.textContent = '100';
    html.classList.add('pret');
  };

  // Les lignes (page légère comprise) des usages entrent quand elles arrivent à l'écran.
  const vu = new IntersectionObserver((e) => e.forEach((x) => x.isIntersecting && x.target.classList.add('joue')), { threshold: 0.3 });
  racine.querySelectorAll('.usage[data-vivant]').forEach((u) => vu.observe(u));

  // Page légère (téléphone, connexion lente…) : ni WebGL ni three.js.
  if (html.classList.contains('leger') || !webglDisponible()) return pret();
  // three.js n'est téléchargé qu'ici, pendant que le titre est déjà lisible.
  const { Coupure } = await import('./scene');
  html.classList.add('gl');
  if (!film) compter(40);

  const toile = racine.querySelector<HTMLCanvasElement>('[data-toile]')!;
  const t = JSON.parse(racine.dataset.scene!) as TextesScene;
  const modeste = matchMedia('(max-width: 760px)').matches || (navigator.hardwareConcurrency ?? 8) <= 4;
  const scene = new Coupure(toile, t, modeste ? { eclats: 64, dpr: 1.5, poussiere: 220 } : { eclats: 120, dpr: 2, poussiere: 520 });
  scene.film = film;

  // ---- Le son, coupé par défaut.
  const son = new Son();
  const boutonSon = racine.querySelector<HTMLButtonElement>('[data-son]')!;
  boutonSon.addEventListener('click', async () => {
    if (son.actif) {
      son.couper();
    } else {
      await son.activer(!scene.estCassee);
    }
    boutonSon.setAttribute('aria-pressed', String(son.actif));
    boutonSon.setAttribute('aria-label', (son.actif ? boutonSon.dataset.couper : boutonSon.dataset.activer) ?? '');
  });
  scene.onSaut = () => son.saut();

  // ---- Le curseur.
  const curseur = racine.querySelector<HTMLElement>('[data-curseur]')!;
  const ouverture = racine.querySelector<HTMLElement>('.ch--ouverture')!;
  let cx = -100, cy = -100, vx = -100, vy = -100;
  addEventListener('pointermove', (e) => {
    cx = e.clientX;
    cy = e.clientY;
    const cible = e.target as HTMLElement;
    curseur.classList.toggle('sur-lien', !!cible.closest('a, button, summary, input'));
    curseur.classList.toggle('en-haut', ouverture.contains(cible) && !cible.closest('a, button'));
  });
  const suivre = () => {
    vx += (cx - vx) * 0.22;
    vy += (cy - vy) * 0.22;
    curseur.style.setProperty('--cx', `${vx.toFixed(1)}px`);
    curseur.style.setProperty('--cy', `${vy.toFixed(1)}px`);
    requestAnimationFrame(suivre);
  };
  if (!film) requestAnimationFrame(suivre);

  // Les polices doivent être là avant de dessiner la page sur le canvas.
  try {
    await Promise.race([
      Promise.all([
        document.fonts.load('760 100px "Commissioner Variable"'),
        document.fonts.load('400 20px "Inter Variable"'),
        document.fonts.load('600 20px "Inter Variable"'),
      ]),
      new Promise((r) => setTimeout(r, 2500)),
    ]);
  } catch {
    /* tant pis : la police de secours */
  }

  if (!film) compter(85);
  scene.construire();
  scene.lierSections([...racine.querySelectorAll<HTMLElement>('[data-forme]')]);
  majPiste();

  // ---- La barre d'état, puis la coupure.
  const statut = racine.querySelector<HTMLElement>('[data-statut]')!;
  const nom = racine.querySelector<HTMLElement>('[data-statut-nom]')!;
  const sans = statutSans(racine);
  let minuteries: number[] = [];
  const barres = (n: number) => {
    statut.dataset.barres = String(n);
    nom.textContent = n > 0 ? '4G' : sans;
    scene.reseau(n, sans);
  };
  const casser = (impact?: [number, number]) => {
    if (scene.estCassee) return;
    minuteries.forEach(clearTimeout);
    barres(0);
    scene.casser(impact);
    son.casser();
  };
  scene.onCasse = () => {
    html.classList.add('cassee');
    try {
      if ((navigator as any).userActivation?.hasBeenActive) navigator.vibrate?.([18, 30, 70]);
    } catch {
      /* rien */
    }
  };
  const sequence = (attente = 0) => {
    barres(4);
    minuteries = [3, 2, 1, 0].map((n, i) => window.setTimeout(() => barres(n), attente + 1700 + i * 420));
    minuteries.push(window.setTimeout(() => casser(), attente + 1700 + 4 * 420 + 500));
  };

  if (film) {
    // La vidéo de présentation : le temps avance image par image.
    let ft = 0;
    barres(4);
    (window as any).__film = {
      avancer(dt: number) {
        ft += dt;
        if (nombre && ft < 0.9) nombre.textContent = String(Math.min(100, Math.round((ft / 0.8) ** 0.7 * 100)));
        if (ft > 0.9 && !html.classList.contains('pret')) pret();
        const d = 1.0 + 1.7;
        const n = ft < d ? 4 : Math.max(0, 3 - Math.floor((ft - d) / 0.42));
        if (!scene.estCassee) barres(n);
        if (!scene.estCassee && ft >= d + 4 * 0.42 + 0.5) casser();
        scene.avancer(dt);
      },
    };
  } else if (scrollY > innerHeight * 0.5 || calme) {
    barres(0);
    scene.dejaCassee();
    html.classList.add('cassee');
  } else {
    sequence(1000);
  }

  // Le visiteur peut casser la page lui-même : là où il touche, ou en défilant.
  racine.querySelector('.ch--ouverture')!.addEventListener('pointerdown', (e) => {
    const ev = e as PointerEvent;
    if ((ev.target as HTMLElement).closest('a, button')) return;
    casser([ev.clientX, ev.clientY]);
  });
  const impatience = () => casser();
  addEventListener('wheel', impatience, { passive: true, once: true });
  addEventListener('touchmove', impatience, { passive: true, once: true });
  addEventListener('keydown', (e) => {
    if (['ArrowDown', 'PageDown', ' ', 'End'].includes(e.key)) casser();
  });

  racine.querySelector('[data-rejouer]')!.addEventListener('click', () => {
    minuteries.forEach(clearTimeout);
    html.classList.remove('cassee');
    if (lenis) lenis.scrollTo(0, { immediate: true });
    else scrollTo(0, 0);
    scene.reparer();
    sequence();
  });

  // ---- Les étapes du chemin, et le bouton de la fin.
  const etapes = [...racine.querySelectorAll<HTMLElement>('[data-etapes] > li')];
  let etapeActive = 0;
  scene.onEtape = (forme, p) => {
    if (forme !== 'chemin') return;
    const i = Math.min(etapes.length - 1, Math.floor(p * etapes.length * 0.999));
    if (i === etapeActive) return;
    etapeActive = i;
    etapes.forEach((e, j) => e.classList.toggle('est-active', j === i));
  };
  const boutonFin = racine.querySelector<HTMLElement>('[data-fin-bouton]')!;
  scene.onFin = (v) => {
    boutonFin.classList.toggle('est-visible', v);
    html.classList.toggle('fin-visible', v);
  };

  // ---- Taille de l'écran : on redécoupe, sans recasser.
  let largeur = innerWidth;
  let hauteur = innerHeight;
  let attente = 0;
  addEventListener('resize', () => {
    clearTimeout(attente);
    attente = window.setTimeout(() => {
      scene.mesurerSections();
      if (innerWidth === largeur && Math.abs(innerHeight - hauteur) < 160) return;
      largeur = innerWidth;
      hauteur = innerHeight;
      scene.construire();
    }, 250);
  });
  new ResizeObserver(() => scene.mesurerSections()).observe(document.body);
  document.addEventListener('visibilitychange', () => (document.hidden ? scene.arreter() : scene.demarrer()));

  scene.lancer();
  if (!film) {
    compter(100);
    setTimeout(pret, 650);
  }
}

function statutSans(racine: HTMLElement) {
  return racine.dataset.sans ?? 'No service';
}
