// Qui est en scène, où, et comment, sur chaque page.
import { page, zones, type Zone } from '../bus';
import { cles, doux, entre, melange, mix, vue, type Vue } from './vue';
import { tel, type Tel } from './acteurs';
import type { Scene3D } from './stage';

type Besoin = (n: 'nkul' | 'tels' | 'tel' | 'portable') => Promise<void>;
const haut = (z: Zone) => z.haut - page.y;
/** Avancement d'une section épinglée : 0 à l'accroche, 1 au départ. */
const epingle = (z: Zone) => entre(page.y, z.haut, z.haut + z.hauteur - page.H);
const portrait = () => page.L < page.H * 0.85;

/** Poses du tambour dans un cadre du DOM (attribut data-pose). */
const POSES: Record<string, (p: boolean) => Partial<Vue> & { k: number }> = {
  heros: (p) => p ? { k: 1.14, d: 2.5, az: 34, el: 26, roul: 38 } : { k: 1.0, d: 2.5, az: 30, el: 24, roul: 9 },
  profil: () => ({ k: 0.94, d: 2.8, az: 0, el: 9 }),
  troisquarts: () => ({ k: 1.0, d: 2.5, az: -32, el: 20, roul: -6 }),
  dessus: (p) => ({ k: p ? 1.02 : 0.94, d: 2.4, az: 0, el: 74, roul: 20 }),
  bout: () => ({ k: 1.35, d: 1.9, az: 66, el: 13, roul: 0 }),
};
function dansCadre(z: Zone, pose: string): Vue {
  const { k, ...v } = POSES[pose](portrait());
  return vue({ ...v, x: z.gauche + z.largeur / 2, y: haut(z) + z.hauteur / 2, s: (z.largeur * k) / 1.36 });
}
const loin = (z: Zone) => haut(z) > page.H * 1.25 || haut(z) + z.hauteur < -page.H * 0.35;

function accueil(s: Scene3D, besoin: Besoin) {
  const h = zones.get('heros-cadre'), avant = zones.get('avant'), relais = zones.get('relais'), fin = zones.get('finale-cadre');
  if (!h || !avant || !relais || !fin) return;
  const L = page.L, H = page.H, m = Math.min(L, H * 1.5), p = portrait();
  const y = page.y;
  if (y > H * 0.2) void besoin('tels');

  // ── Le tambour ──
  const nk = s.nkul;
  if (nk) {
    if (!loin(fin)) nk.cible = dansCadre(fin, 'dessus');
    else if (haut(relais) > 0) {
      const dep = dansCadre(h, 'heros');
      const arrivee = entre(y, avant.haut - H, avant.haut), q = epingle(avant);
      // Trois plans : la fente en enfilade, la gravure, puis le recul.
      const fente = vue({ x: L * (p ? 0.5 : 0.56), y: H * (p ? 0.44 : 0.55), s: m * (p ? 3.4 : 1.95), d: 0.82, az: 74, el: 33, roul: -5, tx: 0.16, ty: 0.12 });
      const fente2 = { ...fente, az: 58, el: 40, tx: 0.0, roul: -10, s: fente.s * 1.12 };
      const grave = vue({ x: L * (p ? 0.5 : 0.63), y: H * (p ? 0.36 : 0.45), s: m * (p ? 2.7 : 1.75), d: 0.95, az: 38, el: 20, roul: 8, tx: 0.47, ty: 0.03 });
      const grave2 = { ...grave, az: 62, el: 28, tx: 0.42, roul: 2 };
      const recul = vue({ x: L * 0.5, y: H * 0.62, s: m * 0.62, d: 2.6, az: -14, el: 14 });
      const sortie = { ...recul, y: H * 1.75, el: 34, s: m * 0.5 };
      if (arrivee < 1) nk.cible = melange(dep, { ...fente, y: fente.y + Math.max(0, haut(avant)) * 0.35 }, doux(entre(arrivee, 0.12, 1)));
      else nk.cible = cles(q, [[0, fente], [0.27, fente2], [0.42, grave], [0.62, grave2], [0.76, recul], [0.94, sortie]]);
    } else nk.cible = null;
  }

  // ── Les trois téléphones et le relais ──
  const t = s.tels;
  if (t) {
    const q2 = epingle(avant), q = epingle(relais), sort = entre(y, relais.haut + relais.hauteur - H, relais.haut + relais.hauteur);
    if (q2 < 0.68 || sort >= 1) { t.cible = null; }
    else {
      const seul = doux(entre(q2, 0.7, 0.92)), trio = doux(entre(q, 0.02, 0.2));
      const s1 = p ? L / 0.2 : H * 0.74 / 0.163;
      const s3 = p ? L / 0.345 : Math.min(H * 0.53 / 0.163, L / 0.6);
      const enUn = vue({ x: L * (p ? 0.5 : 0.72), y: mix(H * 1.75, H * (p ? 0.45 : 0.53), seul), s: s1, d: 0.62, az: 0, el: 0 });
      const tourne = mix(-9, 9, q);
      const enTrois = vue({ x: L * 0.5, y: H * (p ? 0.6 : 0.65) - sort * H, s: s3, d: 0.62, az: p ? tourne * 0.4 : tourne, el: 5 });
      t.cible = melange(enUn, enTrois, trio);
      const ec = p ? 0.105 : 0.182;
      const a1 = entre(q, 0.24, 0.46), a2 = entre(q, 0.54, 0.78);
      const lum = (a: number) => entre(a, 0.93, 1);
      const cotes = (sens: number, lumi: number, an: number): Tel => tel({ x: sens * mix(ec * 2.6, ec, trio), y: -0.006, z: mix(-0.3, p ? -0.02 : 0, trio), ry: sens * mix(-70, p ? -18 : -24, trio), lum: lumi, anneaux: an });
      t.etats[0] = tel({ x: mix(0, -ec, trio), ry: mix(mix(-60, -8, seul), p ? 18 : 24, trio), rx: mix(24, 0, seul), rz: mix(-14, 0, seul), lum: 1, z: mix(0, p ? -0.02 : 0, trio) });
      t.etats[1] = { ...cotes(0, lum(a1), 1), z: mix(-0.6, p ? 0.02 : 0.035, trio), y: mix(-0.35, 0.004, trio), ry: 0 };
      t.etats[2] = cotes(1, lum(a2), 0);
      if (trio < 0.01) { t.etats[1].z = t.etats[2].z = -9; }
      t.arc = [doux(a1), doux(a2)];
      t.eclat = [entre(q, 0.45, 0.62), entre(q, 0.77, 0.98)];
    }
  }
  s.papier.epais = y < H * 0.9 ? Math.max(46, Math.min(L, H) * 0.115) : loin(fin) ? 12 : 56;
  s.papier.flaque = 1;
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
  s.papier.epais = 13; s.papier.flaque = 0.0;
  const garder = new Set<unknown>();
  if (page.nom === 'accueil') { accueil(s, besoin); garder.add(s.nkul).add(s.tels); }
  else if (page.nom === 'projet') { projet(s, besoin); garder.add(s.tel).add(s.portable); if (zones.get('appareil-1')?.el.dataset.appareil !== 'portable') garder.delete(s.portable); else garder.delete(s.tel); if (!zones.get('appareil-1')) garder.clear(); }
  if (page.nom !== 'projet') { dernier.k = ''; ouvert = 0; }
  if (page.nom !== 'accueil') {
    // Pages simples : le tambour se range dans le cadre [data-pose] visible.
    const c = [...zones.values()].find((z) => z.el.dataset.pose && !loin(z));
    if (c) { void besoin('nkul'); if (s.nkul) { s.nkul.cible = dansCadre(c, c.el.dataset.pose!); garder.add(s.nkul); } s.papier.epais = Number(c.el.dataset.epais ?? 26); }
    if ([...zones.values()].some((z) => z.el.dataset.pose)) void besoin('nkul');
  } else void besoin('nkul');
  for (const a of [s.nkul, s.tels, s.tel, s.portable]) if (a && !garder.has(a)) a.cible = null;
}
