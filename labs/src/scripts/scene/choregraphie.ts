// Qui est en scène, où, et comment, sur chaque page.
import { frapper, page, zones, type Zone } from '../bus';
import { cles, doux, entre, melange, mix, vue, type Vue } from './vue';
import { tel, type Tel } from './acteurs';
import { PAGES } from './pages';
import type { Nom, Scene3D } from './stage';
import { debutProjet, F, T } from '../../trajet';
import { products } from '../../products';

type Besoin = (n: Nom) => Promise<void>;
const haut = (z: Zone) => (z.colle ? z.haut + page.decal : z.haut - page.y);
const portrait = () => page.L < page.H * 0.85;

/** Poses du tambour dans un cadre du DOM (attribut data-pose). */
const POSES: Record<string, (p: boolean) => Partial<Vue> & { k: number }> = {
  heros: (p) => p ? { k: 1.14, d: 2.5, az: 34, el: 26, roul: 38 } : { k: 1.0, d: 2.5, az: 30, el: 24, roul: 9 },
  profil: () => ({ k: 0.94, d: 2.8, az: 0, el: 9 }),
  troisquarts: () => ({ k: 1.0, d: 2.5, az: -32, el: 20, roul: -6 }),
  dessus: (p) => ({ k: p ? 1.02 : 0.94, d: 2.4, az: 0, el: 74, roul: 20 }),
  finale: (p) => ({ k: p ? 1.18 : 1.3, d: 2.4, az: 0, el: 66, roul: 14 }),
  bout: () => ({ k: 1.35, d: 1.9, az: 66, el: 13, roul: 0 }),
};
function dansCadre(z: Zone, pose: string): Vue {
  const { k, ...v } = POSES[pose](portrait());
  return vue({ ...v, x: z.gauche + z.largeur / 2, y: haut(z) + z.hauteur / 2, s: (z.largeur * k) / 1.36 });
}
const loin = (z: Zone) => haut(z) > page.H * 1.25 || haut(z) + z.hauteur < -page.H * 0.35;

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

/** La trajectoire commune des appareils de projet : du fond de la salle jusqu'à nous dépasser. */
type Pose = { x: number; y: number; h: number; k: number; ry: number; rz: number };
function pose(i: number, v: number, h: number, p: boolean): Pose | null {
  const d = debutProjet(i), a = d - (i ? 0.3 : 0.05), fin = d + 1.12; if (v < a || v > fin) return null;
  const L = page.L, H = page.H, c = (x: number, y: number, k: number, ry: number, rz = 0) => vue({ x, y, s: k, ry, rz });
  const X = L * (p ? 0.5 : i === 4 ? 0.71 : i === 3 ? 0.735 : 0.8), Y = H * (p ? 0.47 : i === 4 ? 0.70 : 0.56);
  const q = cles(v, [[a, c(L * 0.5, H * 0.5, 0.22, -28)], [d + 0.12, c(X, Y, 1, -14, 3)], [d + 0.72, c(X, Y, 1.04, 6, -2)], [fin, p ? c(L * 0.5, -H * 0.75, 2.2, 24, -6) : c(L * 1.85, Y, 3, 24, -6)]]);
  // Même à l'arrêt, il respire et suit un peu le pointeur.
  const tt = performance.now() / 1000; return { x: q.x + page.px * 10, y: q.y + Math.sin(tt * 0.9 + i) * H * 0.008, h: h * q.s, k: q.s, ry: q.ry + Math.sin(tt * 0.5 + i) * 3 + page.px * 6, rz: q.rz };
}

function accueil(s: Scene3D, besoin: Besoin) {
  const h = zones.get('heros-cadre'), fin = zones.get('finale-cadre'); if (!h || !fin) return;
  const L = page.L, H = page.H, p = portrait(), v = page.v, t = entre;
  if (v > 0.15) void besoin('tels'); if (v > T.relais[0]) void besoin('effi');

  // La frappe du départ : c'est elle qui lance l'onde que l'on va suivre.
  if (v > T.plonge && v < 1.2 && !frappe) { frappe = true; frapper({ voix: 'grave', force: 1 }); }
  if (v < 0.1) frappe = false;

  // ── Le tambour : dehors, par l'ouïe, dedans, puis de très loin ──
  const nk = s.nkul;
  if (nk) {
    if (v < 4.85) {
      const dep = dansCadre(h, 'heros');
      const bord = oeil([0.86, 0.5, p ? 0.1 : 0.16], [0.34, 0.12, 0], p ? 1.15 : 0.95);
      const seuil = oeil([0.47, 0.42, 0.01], [0.40, 0.10, 0], 1.35);
      const ouie = oeil([0.425, 0.105, 0.002], [0.24, 0.0, 0], 1.5);
      const entree = oeil([0.33, 0.012, 0], [0.09, 0.0, 0], 1.5);
      const milieu = oeil([0.06, 0.016, 0.014], [-0.18, 0.004, 0], 1.45);
      const bout = oeil([-0.2, 0.004, 0], [-0.43, 0, 0], 1.4);
      const porte = oeil([-0.4, 0, 0], [-0.43, 0, 0], 1.3);
      nk.cible = cles(v, [[T.plonge * 0.6, dep], [1.02, bord], [1.36, seuil], [1.58, ouie], [T.dedans, entree], [3.1, milieu], [T.lumiere, bout], [T.nuit, porte]]);
      nk.dedans = t(v, 1.2, T.dedans); nk.bout = Math.max(0.12, t(v, 2.2, T.lumiere)) * nk.dedans; nk.seuil = t(v, 4.52, 4.8); nk.vif = v > 0.3;
    } else if (v > T.recul[0]) {
      const c = dansCadre(fin, 'finale'), k = doux(t(v, T.recul[0], T.fin));
      nk.cible = { ...c, s: c.s * mix(0.05, 1, k), az: mix(-46, 0, k), roul: mix(4, c.roul, k), el: mix(58, c.el, k) }; nk.dedans = nk.bout = 0; nk.vif = true;
    } else nk.cible = null;
  }

  // ── La nuit : le réseau tombe, le message passe quand même ──
  const te = s.tels, langue = document.documentElement.lang === 'fr' ? 'fr' : 'en', enProjets = v > T.zoom[1] && v < T.trame[1];
  let entrant: Pose | null = null;
  if (te) {
    if (v < 4.82 || v > T.trame[0]) te.cible = null;
    else if (!enProjets) {
      const [A, B, C] = (p ? LIEUX_V : LIEUX) as Tel[];
      const pres = (q: Tel, d: number, az: number, x: number, y: number, el = 3) => vue({ x: L * x, y: H * y, d, s: H / (0.86 * d), az, el, tx: q.x, ty: q.y, tz: q.z });
      const loinV = vue({ x: L * 0.5, y: H * (p ? 0.56 : 0.6), d: p ? 1.2 : 0.7, s: H / (0.86 * (p ? 1.2 : 0.7)), az: p ? 34 : 21, el: 8, tx: -0.01, ty: 0.02, tz: -0.26 });
      const face = (d: number, dy: number): Vue => ({ ...pres(C, d, C.ry, 0.5, 0.5, 0), roul: 2, ty: C.y + dy });
      te.cible = cles(v, [
        // La lumière du tunnel se contracte : c'était l'écran du premier téléphone.
        [4.82, { ...pres(A, 0.035, A.ry, 0.5, 0.5, 0), roul: 3, ty: A.y + 0.012 }], [4.93, { ...pres(A, 0.11, A.ry, p ? 0.5 : 0.54, 0.52, 0), roul: 2, ty: A.y + 0.008 }], [5.28, pres(A, p ? 0.44 : 0.33, 13, p ? 0.5 : 0.7, p ? 0.6 : 0.54)], [T.chute[1] - 0.1, pres(A, p ? 0.42 : 0.315, 20, p ? 0.5 : 0.71, p ? 0.6 : 0.54)],
        // En hauteur, le cadre est étroit : la caméra suit le message au lieu de tout montrer.
        ...(p ? [[6.55, pres(B, 0.55, 6, 0.5, 0.57)], [7.25, pres(B, 0.5, -10, 0.5, 0.57)]] : [[6.75, loinV], [T.relais[1] - 0.35, { ...loinV, az: loinV.az - 9, d: loinV.d * 0.96, s: loinV.s / 0.96 }]]) as [number, Vue][],
        [T.zoom[0], pres(C, 0.30, C.ry - 6, 0.5, 0.52)], [8.42, face(0.21, -0.006)], [8.62, face(0.19, -0.006)], [T.zoom[1], face(0.034, -0.036)],
      ]);
      te.vif = true;
      const a1 = doux(t(v, T.a1[0] + 0.12, T.a1[1])), a2 = doux(t(v, ...(T.a2 as [number, number])));
      te.poser(0, `msg-trois-${langue}`); te.poser(1, `msg-vide-${langue}`); te.poser(2, `msg-trois-${langue}`, `msg-vide-${langue}`);
      te.etats[0] = tel({ ...A }); te.etats[1] = tel({ ...B, lum: t(a1, 0.94, 1), anneaux: 1 }); te.etats[2] = tel({ ...C, lum: t(a2, 0.94, 1), fondu: v > T.zoom[0] ? 1 : 0 });
      te.passer(t(v, T.a1[0], T.a1[0] + 0.15), t(v, T.a2[1] - 0.03, T.a2[1] + 0.12), true); te.envoler(t(v, T.zoom[0], 8.42), t(v, 8.62, T.zoom[1]), p);
      te.arc = [a1, a2]; te.eclat = [t(v, T.a1[1] - 0.04, T.a1[1] + 0.6), t(v, T.a2[1] - 0.04, T.a2[1] + 0.5)];
    } else {
      // Les projets : face à la salle, chaque appareil arrive du fond, se pose, puis nous dépasse.
      const D = 0.9, base = H / (0.86 * D); te.cible = vue({ x: L / 2, y: H / 2, d: D, s: base }); te.vif = true; te.arc = [0, 0]; te.eclat = [0, 0]; te.passer(1, 0, false); te.envoler(0, 0, p);
      const hors = tel({ z: -9 }), place = (q: Pose | null, dx = 0, dy = 0, dry = 0, gr = 1): Tel => { if (!q) return hors; const k = (q.h * gr) / (0.163 * base); return tel({ x: (q.x + dx * q.k - L / 2) / (base * k), y: (H / 2 - q.y - dy * q.k) / (base * k), z: D * (1 - 1 / k), ry: q.ry + dry, rz: q.rz }); };
      const hT = p ? H * 0.5 : H * 0.86, m = pose(0, v, hT, p), dr = pose(1, v, hT, p), pa = pose(3, v, hT * (p ? 0.76 : 0.84), p), ec = p ? L * 0.2 : Math.min(L * 0.118, H * 0.2);
      te.poser(2, `msg-tout-${langue}`, 'parole-2'); te.poser(0, 'drop'); te.poser(1, 'parole-1');
      te.etats[0] = place(dr); te.etats[1] = place(pa, -ec, 0, 8); te.etats[2] = pa ? { ...place(pa, ec, H * 0.045, -14, 0.88), fondu: 1 } : place(m);
      entrant = [m, dr, pose(2, v, hT, p), pa, pose(4, v, hT, p)].filter((q): q is Pose => !!q).pop() ?? null;
    }
  }
  const po = s.portable; if (v > debutProjet(2)) void besoin('portable');
  if (po) {
    const q = v < T.trame[1] ? pose(4, v, 1, p) : null;
    if (!q) po.cible = null;
    else { const large = (p ? L * 0.94 : L * 0.5) * q.k; po.vif = true; po.cible = vue({ x: q.x, y: q.y + large * 0.06, s: large / 0.36, d: 1.05, el: 14, ty: 0.085 }); po.etats[0] = tel({ ry: q.ry * 1.5 }); po.ouverture(doux(t(v, debutProjet(4) - 0.28, debutProjet(4) + 0.14))); }
  }

  effi(s, v, T, p);
  const ip = Math.min(4, Math.max(0, Math.floor((v + 0.25 - T.projets) / (debutProjet(1) - T.projets)))), dp = v - debutProjet(ip), enNom = v > T.projets - 0.1 && v < T.trame[1];
  s.papier.titreActif = v < 1.3 ? 'heros' : enNom ? `p${ip}` : v > T.lettres[0] - 0.05 && v < T.recul[0] + 0.42 ? 'effi' : v > T.recul[0] + 0.42 ? 'fin' : '';
  const dive = t(v, T.plonge * 0.8, 1.15);
  s.papier.zoom = v < 2 ? 1 + dive * dive * 2.6 : enNom ? mix(0.35, 1, doux(t(dp, -0.25, 0.15))) * (1 + 0.06 * t(dp, 0.15, 0.7) + (ip < 4 ? 0.5 * t(dp, 0.7, 0.9) ** 2 : 0)) : 1 + t(v, T.photo[0], T.recul[0]) * 0.03;
  const fi = t(v, T.recul[0] + 0.45, T.fin + 0.1); if (v > T.recul[0] + 0.42) s.papier.zoom = mix(0.6, 1, doux(fi));
  s.papier.alpha = v > T.recul[0] + 0.42 ? t(fi, 0, 0.35) : v < 2 ? 1 - t(v, 0.95, 1.25) : enNom ? t(dp, -0.22, -0.08) * (ip < 4 ? 1 - t(dp, 0.7, 0.84) : 1) : 1 - 0.86 * doux(t(v, T.liens[0] - 0.25, T.liens[0] + 0.25)) - 0.14 * t(v, T.recul[0], T.recul[0] + 0.3);
  s.papier.monte = v < T.trame[1] || v > T.recul[0] + 0.42 ? 0 : 1 - doux(t(v, ...(T.lettres as [number, number])));
  s.papier.epais = v < 1.4 ? Math.max(46, Math.min(L, H) * 0.115) : v > T.recul[0] ? 56 : 20;
  s.papier.flaque = 1; s.papier.calmer = v < 0.7;
  // La lumière du lieu : elle précède le message, puis éclaire Effi par la droite.
  const tt = performance.now() / 1000;
  // Le réseau tombe : la salle s'éteint en clignotant ; l'onde du relais la rallume.
  const c0 = 5.05, noir = v < c0 ? 1 : v < c0 + 0.03 ? 0.25 : v < c0 + 0.055 ? 0.6 : v < c0 + 0.08 ? 0.15 : v < c0 + 0.1 ? 0.3 : 0.1;
  s.papier.nuitVif = v > c0 - 0.1 && v < T.a1[1] + 0.2; s.papier.nuit = v < 4.8 ? 0 : v < T.a1[0] ? noir : mix(0.1, 1, doux(t(v, T.a1[0], T.a1[1])));
  s.papier.lettres = v > T.trame[1] && v < T.recul[0] + 0.42 ? 1 : 0;
  // Les salles des projets.
  const i = Math.min(4, Math.max(0, Math.floor((v + 0.3 - T.projets) / (debutProjet(1) - T.projets)))), dI = debutProjet(i), sort = i ? [pose(i - 1, v, 1, p)][0] : null;
  const sa = s.papier.salle; sa.apres = v > T.zoom[1] - 0.03 && v < T.trame[1] ? products[i].accent : null; sa.avant = sa.apres && i ? products[i - 1].accent : null; sa.front = i ? doux(t(v, dI - 0.3, dI + 0.1)) : 1; sa.defaire = sa.apres ? t(v, T.trame[0], T.trame[1]) : 0;
  if (sort && v < dI + 0.1) { sa.x = Math.min(L * 0.9, sort.x); sa.y = Math.max(H * 0.2, sort.y); }
  s.papier.lampe = sa.apres ? { x: (entrant?.x ?? L * (p ? 0.5 : 0.7)) / L, y: (entrant?.y ?? H * 0.5) / H } : v < T.a1[0] ? { x: p ? 0.5 : 0.7, y: 0.6 } : v < T.projets ? { x: mix(0.15, 0.95, t(v, T.a1[0], T.zoom[0])) + Math.sin(tt * 0.4) * 0.05, y: 0.46 } : { x: 0.8 + 0.3 * Math.sin(tt * 0.42), y: 0.36 + 0.12 * Math.sin(tt * 0.31) };
  s.papier.sols = te?.visible && (v < T.zoom[0] + 0.3 || enProjets) ? te.sols(0.075, 0.0815).filter((q) => q.x > -L && q.x < 2 * L) : [];
  if (enProjets && s.portable?.cible) { const q = s.portable.cible; s.papier.sols = [...s.papier.sols, { x: q.x, y: q.y + q.s * 0.10, l: q.s * 0.33, h: 0, lum: 0.6 }].slice(-3); }
  s.papier.decalage = v > 2 ? -page.px * 20 : 0;
  if (nk?.visible && (v < 1.1 || v > T.recul[0] + 0.3)) { const a = nk.axe(), e = nk.cible!.s, dx = 0.075 * e, dy = 0.125 * e; s.papier.seg = { a: { x: a.a.x + dx, y: a.a.y + dy }, b: { x: a.b.x + dx, y: a.b.y + dy }, r: 0.2 * e }; s.papier.ombre = v < 2 ? 1 - t(v, 0.4, 0.95) : 0.75 * t(v, T.fin - 0.4, T.fin); } else s.papier.ombre = 0;
  s.air.avance = v < T.plonge ? v * 0.3 : v; s.air.force = page.ton === 'nuit' ? 1 : 0;
}

/** Effi, à l'accueil comme sur sa page : la même mécanique, deux minutages. */
type Minutage = { visage: number[]; photo: number[]; recul: number[]; liens?: number[]; cote?: number; tete?: number };
function effi(s: Scene3D, v: number, m: Minutage, p: boolean, z?: Zone) {
  const e = s.effi; if (!e) return; e.ombre = 1; e.vif = true;
  if (v < m.visage[0] - 0.05 || v > m.recul[1]) { e.cible = null; return; }
  const L = page.L, H = page.H, lent = entre(v, m.visage[1], m.recul[0]);
  const ech = (p ? Math.min(L * 1.86, H * 0.92) : H * 1.03) * mix(1, 1.045, lent), tete = H * (m.tete ?? (p ? 0.25 : 0.125));
  const r = doux(entre(v, ...(m.recul as [number, number])));
  // Sur téléphone, il remonte pour laisser la place aux projets, sous le portrait.
  const monte = p && m.liens ? doux(entre(v, m.liens[0] - 0.35, m.liens[0] + 0.1)) : 0, cote = m.cote ?? 0;
  e.cible = vue({ x: L * ((p || z || m.cote !== undefined ? 0.5 : 0.566) + cote * (p ? 0 : 0.285)) + (p ? L * 0.02 : 0) + page.px * 9, y: -H * Math.max(0.13 * monte, p ? 0.085 * cote : 0) + tete + ech * (0.5 - 0.074) + (z ? haut(z) : 0), s: ech * mix(1, 0.45, r) * (1 - 0.06 * monte), d: 2.8 });
  e.forme = entre(v, ...(m.visage as [number, number])); e.revele = entre(v, ...(m.photo as [number, number])); e.depart = entre(v, m.recul[0], m.recul[0] + 0.7);
  // Il se tourne vers nous pendant que les points se posent.
  e.cible.ry = mix(-46, 0, doux(entre(e.forme, 0.2, 0.86)));
}

function fondateur(s: Scene3D, besoin: Besoin) {
  void besoin('effi'); const v = page.v, p = portrait(), t = page.temps, tt = performance.now() / 1000;
  if (!s.effi) return;
  // Quatre cadrages d'une même photo : le côté, la taille et la lumière changent, jamais son visage.
  const cl = (x: number, k: number, b: number) => vue({ x, s: k, y: b });
  const c = cles(v, [[0.2, cl(1, 1, 1)], [1.4, cl(1, 1, 1)], [1.75, cl(1, p ? 1.12 : 1.22, 0.55)], [2.35, cl(1, p ? 1.12 : 1.22, 0.55)], [2.7, cl(1, 1.08, 0.9)], [3.3, cl(1, 1.08, 0.9)], [3.65, cl(-1, 1, 1)], [6.15, cl(-1, 1.05, 1)], [6.5, cl(0, p ? 1.18 : 1.25, 0.8)], [7.5, cl(0, p ? 1.2 : 1.28, 0.8)]]);
  effi(s, v, { visage: [-9, -8], photo: [-9, -8], recul: F.recul, cote: c.x, tete: p ? mix(0.325, 0.2, entre(v, 0.2, 0.7)) : undefined }, p);
  const e = s.effi;
  if (e.cible) {
    const b = e.cible; b.y += b.s * (c.s - 1) * 0.30; b.s *= c.s; e.forme = entre(t, 0.1, 1.7); e.revele = entre(t, 1.5, 2.6); e.ombre = 0.6; e.cote = c.x < -0.3 ? -1 : 1;
    b.ry = mix(-46, 0, doux(entre(e.forme, 0.2, 0.86)));
  }
  s.papier.titreActif = v < 1 ? 'nom' : ''; s.papier.monte = 1 - doux(entre(t, 1.2, 2)); s.papier.alpha = 1 - doux(entre(v, 0.25, 0.62)); s.papier.zoom = 1 + entre(v, 0, 1) * 0.4;
  s.papier.lettres = 0.5; s.papier.nuit = v < F.total + 0.6 ? c.y : 0.34; s.papier.decalage = -page.px * 20;
  s.papier.lampe = { x: (c.x < -0.3 ? 0.42 : c.x < 0.3 ? 0.62 : 0.7) + 0.22 * Math.sin(tt * 0.42), y: 0.38 };
  s.papier.epais = 16; s.papier.flaque = 1;
}

function projet(s: Scene3D, besoin: Besoin) {
  const c = zones.get('appareil-1'), c2 = zones.get('appareil-2'); if (!c) return;
  const genre = c.el.dataset.appareil!, captures = c.el.dataset.captures!.split(',');
  const portable = genre === 'portable';
  void besoin(portable ? 'portable' : 'tel');
  const a = portable ? s.portable : s.tel; if (!a) return;
  if (a !== dernier.a || dernier.k !== captures.join()) {
    dernier.a = a; dernier.k = captures.join(); if (!portable) { a.cible = null; a.oublier(); pret = false; void a.montrer(0, captures[0], captures[1] ?? captures[0]).then(() => { pret = true; }); } else pret = true;
  }
  if (!pret) return;
  const p = portrait();
  const enCadre = (z: Zone): Vue => portable
    ? vue({ x: z.gauche + z.largeur / 2, y: haut(z) + z.hauteur * 0.5, s: Math.min(z.largeur / 0.4, z.hauteur / 0.3), d: 1.05, el: 16, ty: 0.085 })
    : vue({ x: z.gauche + z.largeur / 2, y: haut(z) + z.hauteur / 2, s: Math.min(z.hauteur / 0.176, z.largeur / 0.1), d: 0.52, el: 3 });
  const v1 = enCadre(c), y = page.y;
  let v = v1, t = 0;
  if (c2) { t = doux(entre(y, c2.haut - page.H * 1.05, c2.haut + c2.hauteur / 2 - page.H * 0.5)); v = melange(v1, enCadre(c2), t); }
  const tour = c2 ? entre(y, 0, c2.haut + c2.hauteur) : 0;
  a.cible = haut(c2 ?? c) + (c2 ?? c).hauteur < -page.H * 0.2 ? null : v;
  a.etats[0] = portable ? tel({ ry: mix(p ? -18 : -30, 26, tour) }) : tel({ ry: mix(-26, 24, tour), rz: mix(p ? 5 : 7, -4, tour), rx: mix(4, -3, tour), fondu: doux(entre(t, 0.55, 0.85)) });
  if (portable) { ouvert += (1 - ouvert) * 0.06; a.ouverture(ouvert); }
}
const dernier: { a: unknown; k: string } = { a: null, k: '' }; let pret = false, ouvert = 0;

export function mettreEnScene(s: Scene3D, besoin: Besoin, _dt: number) {
  Object.assign(s.papier.salle, { avant: null, apres: null, front: 1, defaire: 0 }); s.papier.nuitVif = false;
  Object.assign(s.papier, { epais: 13, flaque: 0, titreActif: '', zoom: 1, monte: 0, alpha: 1, calmer: true, nuit: page.nom === 'perdu' ? 1 : 0.34, lettres: 0, ombre: 0, decalage: 0, sols: s.tel?.visible ? s.tel.sols(0.075, 0.0815) : [], lampe: { x: 0.78 + 0.1 * Math.sin(performance.now() / 2600), y: 0.4 } });
  s.air.avance = page.y / page.H; s.air.force = page.ton === 'nuit' ? 0.7 : 0;
  s.foule.actif = s.blocs.actif = false; if (s.nkul) s.nkul.jour = 1;
  const garder = new Set<unknown>();
  if (page.nom === 'accueil') { accueil(s, besoin); garder.add(s.nkul).add(s.tels).add(s.effi).add(s.portable); }
  else if (page.nom === 'projet') { projet(s, besoin); garder.add(s.tel).add(s.portable); if (zones.get('appareil-1')?.el.dataset.appareil !== 'portable') garder.delete(s.portable); else garder.delete(s.tel); if (!zones.get('appareil-1')) garder.clear(); }
  else if (page.nom === 'fondateur') { fondateur(s, besoin); garder.add(s.effi); }
  else if (page.v >= -0.5 && PAGES[page.nom]) { for (const a of PAGES[page.nom](s, besoin)) garder.add(a); }
  if (page.nom !== 'projet') { dernier.k = ''; ouvert = 0; }
  if (page.nom !== 'accueil') {
    // Pages simples : le tambour se range dans le cadre [data-pose] visible.
    const c = [...zones.values()].find((z) => z.el.dataset.pose && !loin(z));
    if (c) { void besoin('nkul'); if (s.nkul) { s.nkul.dedans = s.nkul.bout = 0; s.nkul.vif = false; s.nkul.cible = dansCadre(c, c.el.dataset.pose!); garder.add(s.nkul); } s.papier.epais = Number(c.el.dataset.epais ?? 26); }
    if ([...zones.values()].some((z) => z.el.dataset.pose)) void besoin('nkul');
  } else void besoin('nkul');
  for (const a of [s.nkul, s.tels, s.tel, s.portable, s.effi, s.quatre]) if (a && !garder.has(a)) a.cible = null;
}
