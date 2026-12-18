// LE MOUVEMENT DE L'ACCUEIL — le niveau « Awwwards ».
//
//   • un défilement doux (Lenis), synchronisé avec GSAP ;
//   • un écran d'arrivée : quatre barres de réseau qui se remplissent ;
//   • l'accroche dont la première phrase TOMBE lettre par lettre pendant
//     qu'on descend (« Le réseau tombe. ») — la seconde reste ;
//   • un bandeau de mots qui défile, penché par la vitesse du défilement ;
//   • les fonctions qui défilent à l'horizontale, épinglées (ordinateur) ;
//   • le grand « Droplet » final qui monte ;
//   • un curseur à soi et des badges aimantés (souris seulement).
// Rien de tout ça si l'on a demandé moins d'animations.
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';

/** Les bulles de l'ouverture suivent la souris, ou l'inclinaison du
 *  téléphone : --px et --py vont de -1 à 1 sur le panneau. */
function suivreRegard() {
  const hero = document.querySelector<HTMLElement>('[data-hero]');
  if (!hero || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  let attente = 0;
  const poser = (x: number, y: number) => {
    cancelAnimationFrame(attente);
    attente = requestAnimationFrame(() => {
      hero.style.setProperty('--px', Math.max(-1, Math.min(1, x)).toFixed(3));
      hero.style.setProperty('--py', Math.max(-1, Math.min(1, y)).toFixed(3));
    });
  };
  addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse') return;
    poser((e.clientX / innerWidth) * 2 - 1, (e.clientY / innerHeight) * 2 - 1);
  }, { passive: true });
  // Téléphone : gamma = gauche/droite, beta = avant/arrière (tenu à ~45°).
  addEventListener('deviceorientation', (e) => {
    if (e.gamma == null || e.beta == null) return;
    poser(e.gamma / 25, (e.beta - 45) / 25);
  }, { passive: true });
}

export function demarrerMouvement() {
  suivreRegard();
  const calme = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const html = document.documentElement;
  if (calme) {
    html.classList.add('pret');
    return;
  }
  gsap.registerPlugin(ScrollTrigger);
  html.classList.add('mouvement');

  // Le défilement doux.
  const lenis = new Lenis({ lerp: 0.1, wheelMultiplier: 1 });
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add((t) => lenis.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);

  // L'arrivée : une seule fois par visite.
  const arrivee = document.querySelector<HTMLElement>('[data-arrivee]');
  let dejaVu = false;
  try { dejaVu = sessionStorage.getItem('droplet-arrivee') === '1'; sessionStorage.setItem('droplet-arrivee', '1'); } catch {}
  const entree = gsap.timeline({ paused: true });
  entree
    .from('[data-lettre]', { yPercent: 110, opacity: 0, rotate: 6, duration: 0.9, ease: 'expo.out', stagger: 0.025 })
    .from('[data-reste]', { yPercent: 40, opacity: 0, filter: 'blur(8px)', duration: 0.9, ease: 'expo.out' }, '-=0.6')
    .from('[data-apparait]', { y: 24, opacity: 0, duration: 0.8, ease: 'expo.out', stagger: 0.08 }, '-=0.6');
  if (arrivee && !dejaVu) {
    const barres = arrivee.querySelectorAll('i');
    gsap.timeline({ onComplete: () => { arrivee.remove(); html.classList.add('pret'); } })
      .to(barres, { opacity: 1, duration: 0.18, stagger: 0.14, ease: 'none' })
      .to(arrivee.querySelector('p'), { opacity: 0, duration: 0.2 }, '+=0.1')
      .to(arrivee, { yPercent: -100, duration: 0.8, ease: 'expo.inOut' })
      .add(() => entree.play(), '-=0.45');
  } else {
    arrivee?.remove();
    html.classList.add('pret');
    entree.play();
  }

  // « Le réseau tombe. » : chaque lettre chute, pivote et s'éteint.
  const lettres = gsap.utils.toArray<HTMLElement>('[data-lettre]');
  const chute = gsap.timeline({ scrollTrigger: { trigger: '[data-hero]', start: 'top top', end: 'bottom 30%', scrub: 0.6 } });
  lettres.forEach((l) => {
    chute.to(l, {
      y: gsap.utils.random(180, 520),
      x: gsap.utils.random(-60, 60),
      rotate: gsap.utils.random(-70, 70),
      opacity: 0,
      ease: 'power2.in',
      duration: gsap.utils.random(0.6, 1),
    }, gsap.utils.random(0, 0.4));
  });
  chute.to('[data-reste]', { scale: 1.06, ease: 'none', duration: 1 }, 0);

  // Le bandeau : il défile tout seul, et la vitesse du défilement le penche.
  document.querySelectorAll<HTMLElement>('[data-bandeau]').forEach((b, i) => {
    const piste = b.querySelector<HTMLElement>('[data-piste]');
    if (!piste) return;
    const sens = i % 2 ? 1 : -1;
    const tween = gsap.to(piste, { xPercent: -50 * (sens < 0 ? 1 : -1), duration: 38, ease: 'none', repeat: -1 });
    if (sens > 0) gsap.set(piste, { xPercent: -50 });
    lenis.on('scroll', ({ velocity }: { velocity: number }) => {
      tween.timeScale(1 + Math.min(4, Math.abs(velocity) * 0.25));
      gsap.to(b, { skewY: gsap.utils.clamp(-4, 4, velocity * 0.12), duration: 0.4, overwrite: true });
    });
  });

  // Les fonctions à l'horizontale (grand écran seulement).
  gsap.matchMedia().add('(min-width: 1000px)', () => {
    {
      const piste = document.querySelector<HTMLElement>('[data-horizontal]');
      const section = document.querySelector<HTMLElement>('#fonctions');
      if (!piste || !section) return;
      piste.classList.add('est-horizontal');
      const distance = () => {
        const gauche = piste.parentElement!.getBoundingClientRect().left;
        return Math.max(0, piste.scrollWidth - (innerWidth - 2 * gauche));
      };
      gsap.to(piste.children, {
        x: () => -distance(),
        ease: 'none',
        scrollTrigger: { trigger: section, start: 'top top', end: () => `+=${distance()}`, pin: true, scrub: 0.8, invalidateOnRefresh: true },
      });
      return () => { piste.classList.remove('est-horizontal'); };
    }
  });

  // Le grand « Droplet » final.
  gsap.from('[data-marque] span', {
    yPercent: 100, ease: 'expo.out', duration: 1.4, stagger: 0.04,
    scrollTrigger: { trigger: '[data-marque]', start: 'top 90%' },
  });

  // Les titres de section : un lever, une fois.
  gsap.utils.toArray<HTMLElement>('.a-titre').forEach((t) => {
    gsap.from(t, { y: 50, opacity: 0, filter: 'blur(10px)', duration: 1.1, ease: 'expo.out', scrollTrigger: { trigger: t, start: 'top 88%' } });
  });

  // Souris seulement : le curseur et les badges aimantés.
  if (matchMedia('(pointer: fine)').matches) {
    const curseur = document.querySelector<HTMLElement>('[data-curseur]');
    if (curseur) {
      html.classList.add('curseur-actif');
      const x = gsap.quickTo(curseur, 'x', { duration: 0.35, ease: 'power3' });
      const y = gsap.quickTo(curseur, 'y', { duration: 0.35, ease: 'power3' });
      addEventListener('pointermove', (e) => {
        x(e.clientX); y(e.clientY); curseur.classList.remove('cache');
        curseur.classList.toggle('sur-lien', !!(e.target as HTMLElement).closest('a, button, summary'));
      });
      document.addEventListener('pointerleave', () => curseur.classList.add('cache'));
      // Pas de « pointerenter » : le curseur n'a pas encore de position et
      // apparaissait un instant dans le coin en haut à gauche. Il se montre
      // au premier mouvement, déjà au bon endroit.
    }
    document.querySelectorAll<HTMLElement>('.badge').forEach((b) => {
      const bx = gsap.quickTo(b, 'x', { duration: 0.5, ease: 'elastic.out(1, 0.4)' });
      const by = gsap.quickTo(b, 'y', { duration: 0.5, ease: 'elastic.out(1, 0.4)' });
      b.addEventListener('pointermove', (e) => {
        const r = b.getBoundingClientRect();
        bx((e.clientX - r.left - r.width / 2) * 0.25);
        by((e.clientY - r.top - r.height / 2) * 0.35);
      });
      b.addEventListener('pointerleave', () => { bx(0); by(0); });
    });
  }

  // Les ancres passent par Lenis (défilement doux jusqu'à la section).
  document.querySelectorAll<HTMLAnchorElement>('a[href^="#"]').forEach((a) => {
    a.addEventListener('click', (e) => {
      const cible = document.querySelector(a.getAttribute('href')!);
      if (!cible) return;
      e.preventDefault();
      lenis.scrollTo(cible as HTMLElement, { offset: -48, duration: 1.4 });
    });
  });
  addEventListener('load', () => ScrollTrigger.refresh());
}
