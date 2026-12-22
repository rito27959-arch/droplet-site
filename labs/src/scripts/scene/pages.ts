// Les scènes de Vision, Innovation, À propos et Contact : même salle, même onde.
import { demo, frapper, page } from '../bus';
import { A as AP, C as CO, I as IN, V as VI } from '../../trajet';
import { tel, type Tel } from './acteurs';
import { cles, doux, entre, mix, vue } from './vue';
import type { Nom, Scene3D } from './stage';

type Besoin = (n: Nom) => Promise<void>;
type Scene = (s: Scene3D, besoin: Besoin) => unknown[];
const portrait = () => page.L < page.H * 0.85;
const D = 0.9;
/** Un appareil vu de face : place et hauteur en pixels. */
const base = () => page.H / (0.86 * D);
const camera = () => vue({ x: page.L / 2, y: page.H / 2, d: D, s: base() });
const face = (x: number, y: number, h: number, ry = 0, plus: Partial<Tel> = {}): Tel => { const k = h / (0.163 * base()), b = base() * k; return tel({ x: (x - page.L / 2) / b, y: (page.H / 2 - y) / b, z: D * (1 - 1 / k), ry, ...plus }); };

// ── Vision : chaque point est une personne ──
const vision: Scene = (s) => {
  const L = page.L, H = page.H, p = portrait(), v = page.v, f = s.foule, u = f.m.uniforms;
  f.actif = v < VI.total + 1;
  const q = entre(v, ...(VI.foule as [number, number])), e = Math.min(1, q * 1.06), fin = ((p ? H * 0.7 : L * 0.8) / 316);
  u.uNb.value = v < VI.foule[0] ? 1 : Math.max(1, Math.exp(Math.log(100000) * e)); u.uPas.value = Math.exp(mix(Math.log(H * 0.26), Math.log(fin), e));
  u.uTaille.value = Math.max(p ? 1.5 : 1.9, 12 * Math.pow(1 - e, 1.4)); u.uEtire.value.set(p ? 0.62 : 1, p ? 1 : 0.72);
  u.uAnneau.value = entre(v, ...(VI.anneau as [number, number])); u.uRayon.value = p ? L * 0.36 : H * 0.36; u.uCentre.value.set(0.5, mix(0.5, p ? 0.42 : 0.52, doux(u.uAnneau.value)));
  s.papier.nuit = v < 0.8 ? 0.12 : mix(0.12, 0.3, entre(v, 0.8, 2)); s.papier.lampe = { x: 0.5, y: 0.5 }; s.air.force = 0;
  return [];
};

// ── Innovation : le visiteur tient l'interrupteur de la salle ──
let salle = 0;
const innovation: Scene = (s, besoin) => {
  void besoin('quatre'); void besoin('portable');
  const L = page.L, H = page.H, p = portrait(), v = page.v, t = performance.now() / 1000;
  const claire = demo.reseau && v < IN.reprise[0]; salle += ((claire ? 1 : 0) - salle) * 0.1; page.tonForce = claire ? 'jour' : 'nuit';
  const sa = s.papier.salle; if (salle > 0.01) { sa.apres = '#e9edf5'; sa.avant = null; sa.front = Math.min(1, salle * 1.02); sa.x = L * 0.5; sa.y = H * 0.2; }
  s.papier.nuitVif = false; s.papier.nuit = v < IN.reprise[0] - 0.2 ? 0.22 + 0.5 * Math.max(0, ...demo.eclat.map((e) => (e > 0 && e < 1 ? 1 - e : 0))) : 0.75; s.papier.epais = 16;
  const lieux: [number, number, number, number][] = p ? [[0.26, 0.36, 0.17, 16], [0.7, 0.44, 0.17, -14], [0.28, 0.555, 0.17, 14], [0.72, 0.635, 0.17, -16]] : [[0.17, 0.60, 0.36, 24], [0.39, 0.53, 0.30, 9], [0.61, 0.53, 0.30, -9], [0.83, 0.60, 0.36, -24]];
  const a = s.quatre, o = entre(v, IN.reprise[0] - 0.55, IN.reprise[0] - 0.05), sort = doux(entre(v, IN.reprise[1] - 0.25, IN.reprise[1] + 0.25));
  const pA = { x: L * (p ? 0.24 : 0.16), y: H * (p ? 0.36 : 0.60) }, pB = { x: L * (p ? 0.66 : 0.73), y: H * (p ? 0.60 : 0.66) };
  if (a) {
    a.vif = true; a.cible = v < IN.reprise[1] + 0.3 ? camera() : null; const k = doux(o);
    lieux.forEach(([x, y, h, ry], i) => {
      const X = i === 0 ? mix(x * L, pA.x, k) : x * L + k * L * (i < 2 ? -1 : 1.2), Y = i === 0 ? mix(y * H, pA.y, k) : y * H;
      a.etats[i] = face(X - sort * L * 0.7, Y, H * (i === 0 ? mix(h, p ? 0.24 : 0.52, k) : h), ry, { lum: i === 0 && k > 0.5 ? 1 : 0.0 });
    });
    a.arc = demo.arc.map((x) => x * (1 - k)); a.eclat = demo.eclat; s.papier.sols = a.sols(0.075, 0.0815).slice(0, 3);
  }
  const b = s.portable, large = L * (p ? 0.62 : 0.36);
  if (b) { const e = doux(entre(v, IN.reprise[0] - 0.4, IN.reprise[0])); b.vif = true; b.cible = e > 0 && sort < 1 ? vue({ x: pB.x + (1 - e) * L * 0.8 + sort * L * 0.8, y: pB.y + large * 0.1, s: large / 0.36, d: 1.05, el: 15, ty: 0.085 }) : null; b.etats[0] = tel({ ry: -20 + Math.sin(t * 0.4) * 3 }); b.ouverture(1); }
  const u = s.blocs.m.uniforms; s.blocs.actif = o > 0.9 && sort < 0.5;
  u.uN.value = demo.blocs; u.uFige.value += (demo.fige - u.uFige.value) * 0.15; u.uCol.value = p ? 12 : 24; u.uCase.value = p ? L * 0.052 : L * 0.0158; u.uDe.value.set(pA.x, pA.y); u.uVers.value.set(p ? L * 0.62 : pB.x, H * (p ? 0.40 : 0.355));
  s.papier.lampe = v < IN.reprise[0] ? { x: 0.5, y: 0.4 } : { x: 0.5 + 0.3 * Math.sin(v * 2.1), y: 0.45 };
  return [a, b];
};

// ── À propos : chaque frappe éclaire un fait, puis l'ombre revient ──
let dernierFait = -1, eclat = 0;
const apropos: Scene = (s, besoin) => {
  void besoin('nkul'); const L = page.L, H = page.H, p = portrait(), v = page.v;
  const i = AP.faits.findIndex(([a, b]) => v >= a - 0.1 && v < b); 
  if (i !== dernierFait) { dernierFait = i; if (i >= 0) { frapper({ voix: i % 2 ? 'aigu' : 'grave', force: 1 }); eclat = 1; } }
  if (page.temps > 0.4 && page.temps < 0.5) eclat = 1;
  eclat = Math.max(0, eclat - 1 / 60 / 2.6); const lu = Math.max(0.25, doux(Math.min(1, eclat * 1.6)));
  s.papier.nuitVif = true; s.papier.nuit = 0.18 + lu * 0.75; s.papier.epais = Math.min(L, H) * 0.05; s.papier.lampe = { x: 0.5, y: p ? 0.3 : 0.6 };
  if (s.nkul) {
    const f = v > AP.total ? 0 : 1; s.nkul.vif = true; s.nkul.jour = Math.max(0.05, (lu - 0.25) / 0.75);
    s.nkul.cible = f || v < AP.total + 1 ? cles(v, [[0, vue({ x: L * 0.5, y: H * (p ? 0.44 : 0.64), s: L * (p ? 0.92 : 0.60) / 1.36, d: 2.6, az: 0, el: 8, roul: p ? 24 : 0 })], [0.8, vue({ x: L * 0.5, y: H * (p ? 0.27 : 0.70), s: L * (p ? 0.92 : 0.56) / 1.36, d: 2.4, az: -14, el: 13, roul: p ? 30 : 0 })], [AP.total - 0.5, vue({ x: L * 0.5, y: H * (p ? 0.27 : 0.72), s: L * (p ? 0.96 : 0.62) / 1.36, d: 2.2, az: 22, el: 18, roul: p ? 26 : -4 })], [AP.total + 1, vue({ x: L * 0.5, y: -H * 0.5, s: L * 0.5 / 1.36, d: 2.4, az: 30, el: 20 })]]) : null;
  }
  return [s.nkul];
};

// ── Contact : le mot part du téléphone et la salle s'éclaire sur Effi ──
const contact: Scene = (s, besoin) => {
  void besoin('tels').then(() => besoin('effi')); const L = page.L, H = page.H, p = portrait(), t = demo.envoi, v = page.v, parti = doux(entre(t, 0.1, 0.9));
  const c = s.tels, haut = -v * H;
  if (c && v < 1.1) {
    c.vif = true; c.immobile = true; c.cible = { ...camera(), y: H / 2 + haut }; c.passer(1, 0, false); c.poser(0, 'drop');
    const h = H * (p ? CO.hm : CO.h), x = L * mix(0.5, p ? 0.5 : 0.27, parti), y = H * (p ? CO.ym : CO.y) - demo.clavier * H * 0.18 - (p ? parti * H * 0.12 : 0);
    c.etats[0] = face(x, y, h, parti * 14, { lum: 0 });
    c.etats[1] = face(L * (p ? 0.22 : 0.49), H * (p ? 0.70 : 0.36), H * 0.17 * Math.max(0.05, parti), -10, { lum: entre(t, 0.8, 0.9), anneaux: 1 }); c.etats[2] = face(L * (p ? 0.42 : 0.62), H * (p ? 0.60 : 0.52), H * 0.13 * Math.max(0.05, parti), -18, { lum: entre(t, 1.4, 1.5), anneaux: 1 });
    c.arc = t < 0 ? [0, 0] : [doux(entre(t, 0.25, 0.85)), doux(entre(t, 0.85, 1.45))]; c.eclat = t < 0 ? [0, 0] : [entre(t, 0.82, 1.7), entre(t, 1.42, 2.4)]; s.papier.sols = c.sols(0.075, 0.0815);
  } else if (c) c.cible = null;
  const e = s.effi;
  if (e) { e.cote = 1; e.ombre = 0.7; e.vif = true; e.depart = 0; e.forme = entre(t, 1.2, 2.2); e.revele = entre(t, 1.9, 2.7); const h = H * (p ? 0.5 : 0.98); e.cible = t > 1.15 && v < 1.1 ? vue({ x: L * (p ? 0.74 : 0.8), y: H * (p ? 0.80 : 0.63) + haut, s: h, d: 2.8, ry: mix(-40, 0, doux(entre(e.forme, 0.2, 0.86))) }) : null; }
  const lu = t < 0 ? 0.55 : mix(0.3, 1, entre(t, 1.2, 2.1)); s.papier.nuit = lu; s.papier.lampe = { x: t < 1 ? 0.5 : 0.8, y: 0.45 }; s.papier.epais = 18;
  return [c, e];
};

export const PAGES: Record<string, Scene> = { vision, innovation, apropos, contact };
