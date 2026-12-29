// Qui est en scène, où, et comment, à chaque instant du voyage.
import { coupure, frapper, page, zones, type Zone } from '../bus';
import { borne, cles, doux, entre, mix, vue, type Vue } from './vue';
import { tel, type Tel } from './acteurs';
import type { Nom, Scene3D } from './stage';
import { ACCENTS, debutForce, T } from '../../../accueil/trajet';

type Besoin = (n: Nom) => Promise<void>;
const haut = (z: Zone) => (z.colle ? z.haut + page.decal : z.haut - page.y);
const portrait = () => page.L < page.H * 0.85;

/** Poses du tambour dans un cadre du DOM. En arabe, tout est en miroir. */
const POSES: Record<string, (p: boolean) => Partial<Vue> & { k: number }> = {
  heros: (p) => p ? { k: 1.0, d: 2.5, az: 34, el: 26, roul: 34 } : { k: 0.9, d: 2.5, az: 30, el: 24, roul: 9 },
  finale: (p) => ({ k: p ? 1.18 : 1.3, d: 2.4, az: 0, el: 66, roul: 14 }),
};
/** À garder égal à --tambour dans voyage.css (l'image fixe de l'ouverture). */
const FIN_LETTRES = 0.74;
function dansCadre(z: Zone, pose: string): Vue {
  const { k, ...v } = POSES[pose](portrait());
  // Ces écritures ont des lettres plus larges ou plus hautes : le tambour leur laisse la place.
  const f = pose === 'heros' && ['ar', 'hi', 'zh', 'ru'].includes(page.langue) ? FIN_LETTRES : 1;
  if (page.rtl) { v.az = -(v.az ?? 0); v.roul = -(v.roul ?? 0); }
  return vue({ ...v, x: z.gauche + z.largeur / 2, y: haut(z) + z.hauteur / 2, s: (z.largeur * k * f) / 1.36 });
}

/** Une vue donnée par la place de l'œil et ce qu'il regarde ; champ = hauteur vue à 1 m. */
function oeil(o: [number, number, number], c: [number, number, number], champ: number, x = 0.5, y = 0.5): Vue {
  const dx = o[0] - c[0], dy = o[1] - c[1], dz = o[2] - c[2], d = Math.hypot(dx, dy, dz);
  return vue({ x: page.L * x, y: page.H * y, d, s: page.H / (champ * d), az: Math.atan2(dx, dz) * 57.29578, el: Math.asin(dy / d) * 57.29578, tx: c[0], ty: c[1], tz: c[2] });
}
// Les trois téléphones, à trois profondeurs : on vole de l'un à l'autre.
const LIEUX: Partial<Tel>[] = [{ x: -0.27, y: 0, z: 0, ry: 16, rz: 3 }, { x: 0.02, y: 0.055, z: -0.36, ry: -12, rz: -3 }, { x: 0.33, y: -0.02, z: -0.74, ry: 10, rz: 2 }];
// Écran vertical : plus serrés, pour qu'il y en ait toujours un dans le cadre.
const LIEUX_V: Partial<Tel>[] = [{ x: -0.075, y: 0, z: 0, ry: 14, rz: 3 }, { x: 0.075, y: 0.05, z: -0.36, ry: -10, rz: -3 }, { x: -0.03, y: -0.01, z: -0.74, ry: 10, rz: 2 }];
let frappe = false;

/** Le message, rejoué par le visiteur : où en est la vague (0→1), et ce qu'elle a déjà touché. */
const DUREE = 3.4;
let sosAvant = 0;

/** La trajectoire commune des appareils : du fond de la salle jusqu'à nous dépasser. */
type Pose = { x: number; y: number; h: number; k: number; ry: number; rz: number };
/** En hauteur, l'appareil occupe la place laissée entre le titre et le texte. */
function libre(i: number) { const z = zones.get(`texte-${i}`), n = zones.get(`nom-${i}`), a = n ? haut(n) + n.hauteur + page.H * 0.012 : page.H * 0.23, b = (z ? haut(z) : page.H * 0.7) - 18; return { y: (a + b) / 2, h: Math.min(page.H * 0.43, b - a) }; }
function cadreFin(z: Zone): Zone { const n = zones.get('finale-nom'), x = zones.get('finale-texte'); if (!n || !x) return z; const a = n.haut + n.hauteur * 0.97, b = x.haut - 16, l = Math.min(page.L * 0.98, (b - a) * 1.75); return { ...z, gauche: (page.L - l) / 2, largeur: l, haut: (a + b) / 2 - 1, hauteur: 2 }; }
function pose(i: number, v: number, h: number, p: boolean, tenu = false): Pose | null {
  // Les deux premiers lieux se passent leurs téléphones : ils attendent la main tendue au lieu de sortir.
  const recu = i === 1 || i === 2, garde = i < 2 || tenu, d = debutForce(i), a = d - (recu ? LIEN : i === 3 ? 0.36 : i ? 0.34 : 0.08), fin = d + PROJ_SORTIE + (garde ? 0.12 : 0); if (v < a || v > fin) return null;
  const L = page.L, H = page.H, c = (x: number, y: number, k: number, ry: number, rz = 0) => vue({ x, y, s: k, ry, rz });
  const X = L * (p ? 0.5 : i === 4 ? 0.70 : i === 0 ? 0.8 : i === 3 ? 0.745 : 0.785), Y = p ? libre(i).y : H * (i === 4 ? 0.66 : i === 3 ? 0.56 : 0.535);
  const q = cles(v, [
    [a, recu ? c(X, Y, 1, -14, 3) : i === 3 ? c(L * 0.5, H * 0.5, 0.26, -40) : i ? c(L * (p ? 0.5 : 0.62), H * 1.5, 1.25, -46, 9) : c(L * (p ? 0.5 : 0.66), H * 0.52, 0.6, -28)],
    ...(i === 3 ? [[d - 0.05, c(X, Y, 1.07, -20, 5)]] : []) as [number, Vue][],
    [d + 0.12, c(X, Y, 1, -14, 3)], [d + 0.86, c(X, Y, 1.03, 6, -2)],
    [fin, garde ? c(X, Y, 1.03, 6, -2) : p && i === 4 ? c(L * 1.9, Y, 1.5, 24, -6) : p ? c(L * 0.5, -H * 0.75, 2.2, 24, -6) : c(L * 1.85, Y, 3, 24, -6)],
  ]);
  // Même à l'arrêt, il respire et suit un peu le pointeur.
  const tt = performance.now() / 1000; return { x: q.x + page.px * 10, y: q.y + Math.sin(tt * 0.9 + i) * H * 0.008, h: h * q.s, k: q.s, ry: q.ry + Math.sin(tt * 0.5 + i) * 3 + page.px * 6, rz: q.rz };
}
const PROJ_SORTIE = 1.3, LIEN = 0.44;
/** D'un lieu au suivant, le même appareil : il prend du recul, tourne, et se repose ailleurs. */
const passeTel = (a: Tel, b: Tel, k: number, recul = 0.22, tour = 0): Tel => { const o = {} as Tel, s = Math.sin(Math.PI * k); for (const c of Object.keys(a) as (keyof Tel)[]) o[c] = mix(a[c], b[c], k); o.z -= recul * s; o.ry += tour * s; o.anneaux = k < 0.5 ? a.anneaux : b.anneaux; return o; };
const teinte = (a: string, b: string, k: number) => '#' + [1, 3, 5].map((i) => Math.round(mix(parseInt(a.slice(i, i + 2), 16), parseInt(b.slice(i, i + 2), 16), k)).toString(16).padStart(2, '0')).join('');
/** L'image vue dans un miroir : pour lire de droite à gauche. */
const miroirVue = (v: Vue): Vue => ({ ...v, x: page.L - v.x, az: -v.az, tx: -v.tx, ry: -v.ry, rz: -v.rz, roul: -v.roul });
const miroirTel = (t: Tel): Tel => ({ ...t, x: -t.x, ry: -t.ry, rz: -t.rz });

export function mettreEnScene(s: Scene3D, besoin: Besoin, dt: number) {
  Object.assign(s.papier.salle, { avant: null, apres: null, front: 1, defaire: 0 });
  Object.assign(s.papier, { titreActif: '', zoom: 1, monte: 0, alpha: 1, lettres: 0, ombre: 0, decalage: 0, sols: [], zoneCalme: '' });
  void besoin('nkul');
  const h = zones.get('heros-cadre'), fin = zones.get('finale-cadre');
  if (!h || !fin || page.v < -0.5) { for (const a of [s.nkul, s.tels, s.portable]) if (a) a.cible = null; return; }
  const L = page.L, H = page.H, p = portrait(), v = page.v, t = entre, M = page.rtl;
  if (v > 0.15) void besoin('tels');

  // La frappe du départ : c'est elle qui lance l'onde que l'on va suivre.
  if (v > T.plonge && v < 1.2 && !frappe) { frappe = true; frapper({ voix: 'grave', force: 1 }); }
  if (v < 0.1) frappe = false;

  // ── Le tambour : dehors, par l'ouïe, dedans, puis de très loin ──
  const nk = s.nkul;
  if (nk) {
    if (v < T.passage) {
      const dep = dansCadre(h, 'heros');
      const bord = oeil([0.86, 0.5, p ? 0.1 : 0.16], [0.34, 0.12, 0], p ? 1.15 : 0.95);
      const seuil = oeil([0.47, 0.42, 0.01], [0.40, 0.10, 0], 1.35);
      const ouie = oeil([0.425, 0.105, 0.002], [0.24, 0.0, 0], 1.5);
      const entree = oeil([0.33, 0.012, 0], [0.09, 0.0, 0], 1.5);
      const milieu = oeil([0.06, 0.016, 0.014], [-0.18, 0.004, 0], 1.45);
      const bout = oeil([-0.2, 0.004, 0], [-0.43, 0, 0], 1.4);
      const porte = oeil([-0.4, 0, 0], [-0.43, 0, 0], 1.3);
      nk.cible = cles(v, [[T.plonge * 0.6, dep], [1.02, bord], [1.36, seuil], [1.58, ouie], [T.dedans, entree], [3.1, milieu], [T.lumiere, bout], [T.nuit, porte]]);
      nk.dedans = t(v, 1.2, T.dedans); nk.bout = Math.max(0.12, t(v, 2.2, T.lumiere)) * nk.dedans; nk.seuil = t(v, 4.5, T.passage - 0.03); nk.vif = v > 0.3;
    } else if (v > T.recul[0]) {
      const c = dansCadre(p ? cadreFin(fin) : fin, 'finale'), k = doux(t(v, T.recul[0], T.fin));
      nk.cible = { ...c, s: c.s * mix(0.2, 1, k), az: mix(M ? 170 : -170, 0, k), roul: mix(M ? 24 : -24, c.roul, k), el: mix(58, c.el, k) }; nk.dedans = nk.bout = 0; nk.vif = true;
    } else nk.cible = null;
  }

  // ── « Coupez le réseau » : le noir tombe d'un coup, la vague le relève ──
  if (coupure.etat && (v < T.coupe[0] - 0.3 || v > T.coupe[1] + 0.15)) { coupure.etat = 0; coupure.t = 0; }
  if (coupure.etat === 2) { coupure.t += dt / DUREE; if (coupure.t >= 1) { coupure.t = 1; coupure.etat = 3; } }
  const joue = coupure.etat > 0, tc = coupure.t;
  coupure.noir += ((joue ? 1 : 0) - coupure.noir) * (1 - Math.exp(-dt * (joue ? 16 : 3)));

  // ── La nuit : le réseau tombe, le message passe quand même ──
  const te = s.tels, l = page.langue, enForces = v > T.zoom[1] - 0.045 && v < T.trame[1];
  let entrant: Pose | null = null;
  if (te) {
    if (v < T.passage || v > T.trame[0] + 0.1) te.cible = null;
    else if (!enForces) {
      const [A, B, C] = (p ? LIEUX_V : LIEUX) as Tel[];
      const pres = (q: Tel, d: number, az: number, x: number, y: number, el = 3) => vue({ x: L * x, y: H * y, d, s: H / (0.86 * d), az, el, tx: q.x, ty: q.y, tz: q.z });
      const loinV = p
        ? vue({ x: L * 0.5, y: H * 0.5, d: 1.5, s: Math.min(L / 0.41, H / 1.02), az: 3, el: 27, tx: 0.0, ty: 0.01, tz: -0.36 })
        : vue({ x: L * 0.5, y: H * 0.6, d: 0.7, s: H / (0.86 * 0.7), az: 21, el: 8, tx: -0.01, ty: 0.02, tz: -0.26 });
      // Un pas en arrière, le temps de jouer : le premier téléphone reste entier, loin du bord.
      const largeV = { ...loinV, x: L * 0.51, d: 0.86, s: H / (0.86 * 0.86) };
      const face = (d: number, dy: number): Vue => ({ ...pres(C, d, C.ry, 0.5, 0.5, 0), roul: 2, ty: C.y + dy });
      te.cible = cles(v, [
        // La lumière du tunnel se contracte : c'était l'écran du premier téléphone.
        [T.passage, { ...pres(A, p ? 0.05 : 0.045, A.ry, 0.5, 0.5, 0), roul: 5, ty: A.y - 0.026 }], [4.86, { ...pres(A, 0.12, A.ry, p ? 0.5 : 0.54, 0.52, 0), roul: 2, ty: A.y - 0.012 }], [5.22, pres(A, p ? 0.44 : 0.33, 13, p ? 0.5 : 0.7, p ? 0.6 : 0.54)], [T.chute[1] - 0.1, pres(A, p ? 0.42 : 0.315, 20, p ? 0.5 : 0.71, p ? 0.6 : 0.54)],
        // Le plan large : les trois téléphones, le temps de couper le réseau.
        ...(p ? [[6.55, pres(B, 0.66, 8, 0.5, 0.47)], [7.0, pres(B, 0.7, 4, 0.5, 0.46)], [T.coupe[0] + 0.2, loinV]] : [[6.75, loinV], [T.coupe[0] + 0.25, largeV]]) as [number, Vue][],
        [T.coupe[1] - 0.05, p ? { ...loinV, az: loinV.az - 3 } : { ...largeV, az: largeV.az - 3 }],
        [T.zoom[0], pres(C, 0.30, C.ry - 6, 0.5, 0.52)], [T.zoom[0] + 0.18, face(0.21, -0.006)], [T.zoom[0] + 0.33, face(0.19, -0.006)], [T.zoom[1], face(0.034, -0.036)],
      ]);
      te.vif = true; te.immobile = false;
      let a1 = doux(t(v, T.a1[0] + 0.12, T.a1[1])), a2 = doux(t(v, T.a2[0], T.a2[1])), e1 = t(v, T.a1[1] - 0.04, T.a1[1] + 0.6), e2 = t(v, T.a2[1] - 0.04, T.a2[1] + 0.5), pose2 = t(v, T.a2[1] - 0.03, T.a2[1] + 0.12);
      if (joue) { a1 = doux(t(tc, 0.06, 0.42)); e1 = t(tc, 0.40, 0.64); a2 = doux(t(tc, 0.50, 0.86)); e2 = t(tc, 0.85, 1); pose2 = t(tc, 0.86, 0.96); }
      te.poser(0, `env-${l}`); te.poser(1, `env-${l}`); te.poser(2, `rec-${l}`, `vide-${l}`);
      te.couleur(1, '#0a6cff');
      te.etats[0] = tel({ ...A }); te.etats[1] = tel({ ...B, lum: joue ? 1 : t(a1, 0.94, 1), anneaux: 1 }); te.etats[2] = tel({ ...C, lum: joue ? 1 : t(a2, 0.94, 1), fondu: v > T.zoom[0] ? 1 : 0 }); te.etats[3] = te.etats[4] = tel({ z: -9 });
      te.passer(joue ? 1 : t(v, T.a1[0], T.a1[0] + 0.15), pose2, true); if (!joue) te.envoler(t(v, T.zoom[0], T.zoom[0] + 0.18), t(v, T.zoom[0] + 0.33, T.zoom[1]), p); else te.envoler(0, 0, p);
      te.arc = [a1, a2]; te.eclat = [e1, e2];
    } else {
      // Les forces : face à la salle, chaque appareil arrive du fond, se pose, puis nous dépasse.
      const D = 0.9, base = H / (0.86 * D); te.cible = vue({ x: L / 2, y: H / 2, d: D, s: base }); te.vif = te.immobile = true; te.arc = [0, 0]; te.eclat = [0, 0]; te.passer(1, 0, false); te.envoler(0, 0, p);
      const hors = tel({ z: -9 }), place = (q: Pose | null, dx = 0, dy = 0, dry = 0, gr = 1): Tel => { if (!q) return hors; const k = (q.h * gr) / (0.163 * base); return tel({ x: (q.x + dx * q.k - L / 2) / (base * k), y: (H / 2 - q.y - dy * q.k) / (base * k), z: D * (1 - 1 / k), ry: q.ry + dry, rz: q.rz }); };
      const hT = H * 0.81, ht = (i: number, k: number) => (p ? libre(i).h * k : hT * k), m = pose(0, v, ht(0, 1), p), ch = pose(1, v, ht(1, 0.93), p), ap = pose(2, v, ht(2, 0.93), p), so = pose(3, v, ht(3, 0.83), p), id = pose(4, v, hT, p), ec = p ? L * 0.21 : Math.min(L * 0.1, H * 0.18);
      te.poser(3, `appel-${l}`); te.poser(4, `appel2-${l}`); te.poser(2, `complet-${l}`); te.poser(0, `complet-${l}`);
      te.etats[2] = place(m);
      const d1 = debutForce(1), d2 = debutForce(2), d4 = debutForce(4);
      // Chiffré : celui qui écrit lit tout ; celui qui relaie ne voit que l'onde.
      te.etats[0] = place(ch, -ec, 0, 8); te.etats[1] = { ...place(ch, ec, H * (p ? 0.015 : 0.045), -14, 0.88), anneaux: 1 }; te.couleur(1, '#4d9bff');
      te.etats[3] = place(ap, -ec, H * 0.01, 16); te.etats[4] = place(ap, ec, H * (p ? 0.012 : 0.045), -20, 0.92);
      // Sans réseau → Chiffré : le même téléphone glisse à sa place, et le relais sort de derrière lui.
      if (m && ch && v > d1 - LIEN) {
        const seul = place(m); te.etats[2] = hors;
        te.etats[0] = passeTel(seul, te.etats[0], doux(t(v, d1 - LIEN, d1 + 0.12)), 0.16, -30);
        const q = te.etats[0]; te.etats[1] = passeTel({ ...q, z: q.z - 0.02, anneaux: 1 }, te.etats[1], doux(t(v, d1 - LIEN + 0.1, d1 + 0.12)), 0.04);
      }
      // Chiffré → Appels : les deux téléphones font un tour, l'un après l'autre, et l'écran a changé.
      if (ch && ap && v > d2 - LIEN) for (const n of [0, 1]) {
        const k = doux(t(v, d2 - LIEN + n * 0.08, d2 + 0.04 + n * 0.08)), de = te.etats[n], a = te.etats[n + 3], q = passeTel(de, a, k, 0.2);
        te.etats[n] = k < 0.5 ? { ...q, ry: mix(de.ry, 90, k * 2) } : hors; te.etats[n + 3] = k < 0.5 ? hors : { ...q, ry: mix(-90, a.ry, k * 2 - 1) };
      }
      if (so) {
        // SOS : l'appel part du téléphone du milieu, les voisins le reprennent.
        te.couleur(0, ACCENTS[3]); te.couleur(1, '#ffffff'); te.couleur(2, ACCENTS[3]);
        te.etats[0] = { ...place(so, -ec * (p ? 1.32 : 1.7), -H * 0.06, 22, 0.52), anneaux: 1 }; te.etats[1] = { ...place(so, 0, 0, 0, 1), anneaux: 1 }; te.etats[2] = { ...place(so, ec * (p ? 1.32 : 1.7), H * (p ? 0.06 : 0.10), -24, 0.52), anneaux: 1 };
        const d = v - debutForce(3), n = performance.now() / 1000; if (d > 0.1 && d < 0.85 && n - sosAvant > 2.3) { sosAvant = n; frapper({ voix: 'aigu', force: 0.62, x: M ? L - so.x : so.x, y: so.y }); }
      }
      // SOS → Droplet ID : le téléphone du milieu reste, se tourne et vient se poser à côté de l'ordinateur.
      if (!p && v > d4 - LIEN) {
        const pret = pose(4, Math.max(v, d4 + 0.12), hT, p), avant = pose(3, v, ht(3, 0.83), p, true), k = doux(t(v, d4 - LIEN, d4 + 0.12));
        if (pret) { const la = { ...place(pret, L * 0.155, H * 0.015, -20, 0.5), anneaux: 1 }; te.etats[1] = avant && k < 1 ? passeTel({ ...place(avant), anneaux: 1 }, la, k, 0.1, 40) : la; te.couleur(1, teinte('#ffffff', '#0a6cff', k)); }
      }
      entrant = [m, ch, ap, so, id].filter((q): q is Pose => !!q).pop() ?? null;
    }
    if (M && te.cible) { te.cible = miroirVue(te.cible); te.etats = te.etats.map(miroirTel); }
  }
  const po = s.portable; if (v > debutForce(1)) void besoin('portable');
  if (po) {
    const q = v < T.trame[1] ? pose(4, v, 1, p) : null;
    if (!q) po.cible = null;
    else { const large = (p ? Math.min(L * 0.94, libre(4).h * 1.35) : L * 0.47) * q.k; po.vif = true; po.cible = vue({ x: q.x, y: q.y + large * 0.06, s: large / 0.36, d: 1.05, el: 14, ty: 0.085 }); po.etats[0] = tel({ ry: q.ry * 1.5 }); po.ouverture(doux(t(v, debutForce(4) - 0.2, debutForce(4) + 0.18))); if (M) { po.cible = miroirVue(po.cible); po.etats[0] = miroirTel(po.etats[0]); } }
  }

  // ── Le papier : le titre du moment, l'onde, la lumière du lieu ──
  const pa = s.papier, i = Math.min(4, Math.max(0, Math.floor((v + 0.25 - T.forces) / (debutForce(1) - T.forces)))), dp = v - debutForce(i), enNom = v > T.zoom[1] - 0.05 && v < T.trame[1], finale = v > T.recul[0] + 0.3;
  pa.titreActif = v < 1.3 ? 'heros' : enNom ? `f${i}` : finale ? 'fin' : '';
  const dive = t(v, T.plonge * 0.8, 1.15), sort1 = t(dp, 0.88, 1.06), fi = t(v, T.recul[0] + 0.3, T.fin + 0.05);
  pa.zoom = v < 2 ? 1 + dive * dive * 2.6 : enNom ? (i ? mix(0.35, 1, doux(t(dp, -0.25, 0.15))) : mix(0.8, 1, doux(t(dp, -0.05, 0.15)))) * (1 + 0.04 * t(dp, 0.15, 0.86) + (i < 4 ? 0.5 * sort1 ** 2 : 0)) : finale ? mix(0.6, 1, doux(fi)) : 1;
  pa.alpha = finale ? t(fi, 0, 0.35) : v < 2 ? 1 - t(v, 0.95, 1.25) : enNom ? (i ? t(dp, -0.22, -0.08) : 1) * (i < 4 ? 1 - t(dp, 0.88, 1.02) : 1) : 0;
  pa.epais = v < 1.4 ? Math.max(46, Math.min(L, H) * 0.115) : v > T.recul[0] ? 56 : enForces ? 30 : 20;
  pa.flaque = 1; pa.zoneCalme = v < 0.7 ? 'heros-texte' : enNom ? `texte-${i}` : v > T.fin - 0.3 ? 'finale-texte' : '';
  // La lumière du lieu : elle précède le message.
  // Le réseau tombe : la salle s'éteint en clignotant ; l'onde du relais la rallume.
  const tt = performance.now() / 1000, c0 = 5.0, noir = v < c0 ? 1 : v < c0 + 0.03 ? 0.25 : v < c0 + 0.055 ? 0.6 : v < c0 + 0.08 ? 0.15 : v < c0 + 0.1 ? 0.3 : 0.1;
  pa.nuitVif = v > c0 - 0.1 && v < T.a1[1] + 0.2; pa.nuit = v < T.passage - 0.02 ? 0 : v < T.a1[0] ? noir : mix(0.1, 1, doux(t(v, T.a1[0], T.a1[1])));
  // Les salles des forces.
  const j = Math.min(4, Math.max(0, Math.floor((v + 0.3 - T.forces) / (debutForce(1) - T.forces)))), dJ = debutForce(j), sort = j ? pose(j - 1, v, 1, p) : null;
  const sa = pa.salle; sa.apres = v > T.zoom[1] - 0.05 && v < T.trame[1] ? ACCENTS[j] : null; sa.avant = sa.apres && j ? ACCENTS[j - 1] : null; sa.front = j ? doux(t(v, dJ - 0.3, dJ + 0.1)) : 1; sa.defaire = sa.apres ? t(v, T.trame[0], T.trame[1]) : 0;
  if (sort && v < dJ + 0.1) { sa.x = Math.min(L * 0.9, sort.x); sa.y = Math.max(H * 0.2, sort.y); if (M) sa.x = L - sa.x; }
  const lampeX = v < T.a1[0] ? (p ? 0.5 : 0.7) : joue ? mix(0.15, 0.9, tc) : mix(0.15, 0.95, t(v, T.a1[0], T.zoom[0])) + Math.sin(tt * 0.4) * 0.05;
  pa.lampe = sa.apres ? { x: (entrant?.x ?? L * (p ? 0.5 : 0.7)) / L, y: (entrant?.y ?? H * 0.5) / H } : v < T.a1[0] ? { x: lampeX, y: 0.6 } : v < T.forces ? { x: lampeX, y: 0.46 } : { x: 0.8 + 0.3 * Math.sin(tt * 0.42), y: 0.36 + 0.12 * Math.sin(tt * 0.31) };
  if (M) pa.lampe.x = 1 - pa.lampe.x;
  const dep = te?.visible && !enForces ? te.place(0) : null;
  if (dep) { pa.eveil.x = dep.x; pa.eveil.y = dep.y; }
  pa.eveil.r = joue ? borne(tc * 1.25) ** 1.15 * Math.hypot(L, H * 1.35) * 1.05 : 0; pa.eveil.force = v > T.relais[0] && v < T.forces ? coupure.noir : 0;
  pa.sols = te?.visible && (v < T.zoom[0] + 0.3 || enForces) ? te.sols(0.075, 0.0815).filter((q) => q.x > -L && q.x < 2 * L).slice(-3) : [];
  if (enForces && s.portable?.cible) { const q = s.portable.cible; pa.sols = [...pa.sols, { x: q.x, y: q.y + q.s * 0.10, l: q.s * 0.33, h: 0, lum: 0.6 }].slice(-3); }
  pa.decalage = v > 2 ? -page.px * Math.min(16, L * 0.011) : 0;
  if (nk?.visible && (v < 1.1 || v > T.recul[0] + 0.3)) { const a = nk.axe(), e = nk.cible!.s, dx = 0.075 * e, dy = 0.125 * e; pa.seg = { a: { x: a.a.x + dx, y: a.a.y + dy }, b: { x: a.b.x + dx, y: a.b.y + dy }, r: 0.2 * e }; pa.ombre = v < 2 ? 1 - t(v, 0.4, 0.95) : 0.75 * t(v, T.fin - 0.4, T.fin); }
  s.air.avance = v < T.plonge ? v * 0.3 : v; s.air.force = page.ton === 'nuit' ? 1 : 0;
}
