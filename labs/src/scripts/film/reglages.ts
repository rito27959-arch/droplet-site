// La séquence de 15 secondes : une seule caméra, une seule courbe. Tout se règle ici ; rien n'est aléatoire, s suffit à retrouver une image.
// Repère de Blender passé en Y vers le haut (mètres), le même pour la table et la véranda : c'est ce qui permet le plan unique.
import { Matrix4, Quaternion, Vector3 } from 'three';

export type Vue = 'K' | 'M';
export const DUREE = 15;
/** Entrée (chargement, sur la frise) et fin du voyage complet, en secondes de film. */
export const ENTREE = -2.4, FIN = 42, /** Le pied de page glisse sur la table : la caméra redescend vers la lampe. */ APRES = 45;
/** Instants, en secondes de la séquence. */
export const S = {
  leve: [0.1, 0.98], contact: 1.4, retourMain: [1.62, 2.3],
  /** La frappe et la coupure se jouent en entier, à l'horloge, dès qu'on les touche. */
  forts: [[1.0, 1.95], [10.95, 13.1]],
  /** Le décor passe de la table à la véranda quand la caméra est au cœur du bois : aucune des deux n'est à l'écran. */
  bascule: 3.3,
  /** L'intérieur : trois battements, puis le message file et sort par la fente. */
  battements: [3.72, 4.32, 4.92],
  message: [8.5, 10.6], ici: [7.9, 10.95],
  coupe: 11, collines: 11.38, ecart: 0.15, chute: 0.09, maison: 12.15, nuit: [13.35, 15],
};
/** La lampe de la véranda n'est pas exactement où elle est sur la table : décalage et rotation, d'après veranda_plan.py. */
export const LAMPE = { K: { d: [0.00759, 0, 0.0234], flamme: [-0.554, 1.0088, 0.092] }, M: { d: [-0.11541, 0, 0.0124], flamme: [-0.677, 1.0088, 0.081] }, tour: -8 };
/** Les deux caméras du rendu de la véranda. champ : vertical, en degrés. */
export const PROJ = { K: { oeil: [-0.55, 1.72, 2.05], cible: [0.25, 1.42, -2], champ: 45.75, ratio: 16 / 9 }, M: { oeil: [-0.45, 1.8, 2.15], cible: [0.12, 1.42, -2], champ: 70, ratio: 0.6 }, sur: 1.12 };
/** Le dernier cadre a sa propre image de Cycles (lumière de la lampe seule), projetée depuis la caméra d'arrivée. Mêmes valeurs dans outils/film/pres.py. */
export const PRES = { K: { oeil: [-0.499, 1.352, 1.055], d: [13.1, -5.6], champ: 41, ratio: 16 / 9 }, M: { oeil: [-0.532, 1.41, 1.105], d: [2.3, -9.4], champ: 60, ratio: 9 / 16 }, sur: 1.08 };
export const ECH = { ciel: 0.06, maison: 0.08, lampe: 0.35, ville: 0.12, feux: 0.35 };
/** Dosage des lumières de la véranda, du plan de l'artiste. */
export const VER = { soir: { ciel: 1, maison: 0.85, lampe: 0.66, ville: [0.86, 0.8, 0.86], feux: 1.5 }, nuit: { ciel: 0.15, maison: 0, lampe: 1, ville: [0.085, 0.115, 0.18], feux: 0 } };

// ── La caméra ──
/** s, place, direction (lacet et site en degrés, 0 = vers la ville, positif à droite et vers le haut), roulis, champ vertical, point (m), ouverture (flou). « b » : place dans le repère du tambour. */
export type Cle = { s: number; p: number[]; b?: boolean; d: [number, number]; r?: number; c: number; f: number; o: number; /** Point visé, repère du tambour : remplace d. */ v?: number[] };
export type Pose = { p: Vector3; q: Quaternion; champ: number; point: number; ouv: number };

const cap = (o: number[], c: number[]): [number, number] => { const x = c[0] - o[0], y = c[1] - o[1], z = c[2] - o[2]; return [Math.atan2(x, -z) * 57.29578, Math.atan2(y, Math.hypot(x, z)) * 57.29578]; };
export { cap };

/** Courbe d'Hermite, tangentes de Catmull bornées : elle passe par chaque clé sans jamais revenir en arrière entre deux clés égales. */
function piste(t: number[], v: number[]) {
  const n = t.length, h = t.slice(1).map((x, i) => x - t[i]), e = h.map((x, i) => (v[i + 1] - v[i]) / x), m = v.map((_, i) => { if (!i || i === n - 1) return 0; const a = e[i - 1], b = e[i]; if (a * b <= 0) return 0; const w1 = 2 * h[i] + h[i - 1], w2 = h[i] + 2 * h[i - 1]; return (w1 + w2) / (w1 / a + w2 / b); });
  return (x: number) => { if (x <= t[0]) return v[0]; if (x >= t[n - 1]) return v[n - 1]; let i = 0; while (x > t[i + 1]) i++; const k = (x - t[i]) / h[i], k2 = k * k, k3 = k2 * k; return (2 * k3 - 3 * k2 + 1) * v[i] + (k3 - 2 * k2 + k) * h[i] * m[i] + (3 * k2 - 2 * k3) * v[i + 1] + (k3 - k2) * h[i] * m[i + 1]; };
}
/** La caméra a une masse : la courbe est lissée sur un quart de seconde, donc ni départ ni arrêt net. */
export function camera(cles: Cle[], tambour: Matrix4, lisse = 0.13) {
  const w = cles.map((c) => { const p = new Vector3(...(c.p as [number, number, number])); return c.b ? p.applyMatrix4(tambour) : p; }), t = cles.map((c) => c.s);
  const dirs = cles.map((c, i) => (c.v ? cap(w[i].toArray(), new Vector3(...(c.v as [number, number, number])).applyMatrix4(tambour).toArray()) : c.d));
  const P = [0, 1, 2].map((i) => piste(t, w.map((p) => p.getComponent(i)))), D = [0, 1].map((i) => piste(t, dirs.map((d) => d[i]))), R = piste(t, cles.map((c) => c.r ?? 0)), C = piste(t, cles.map((c) => Math.log(Math.tan(c.c / 114.59156)))), F = piste(t, cles.map((c) => Math.log(c.f))), O = piste(t, cles.map((c) => c.o));
  const N = 9, poids = Array.from({ length: N }, (_, i) => { const x = (i / (N - 1)) * 2 - 1; return Math.exp(-3 * x * x); }), tot = poids.reduce((a, b) => a + b, 0), moy = (f: (x: number) => number, s: number, l: number) => poids.reduce((a, q, i) => a + q * f(s + ((i / (N - 1)) * 2 - 1) * l), 0) / tot;
  const X = new Vector3(1, 0, 0), Y = new Vector3(0, 1, 0), Z = new Vector3(0, 0, 1), a = new Quaternion();
  return (s: number, out: Pose) => {
    out.p.set(moy(P[0], s, lisse), moy(P[1], s, lisse), moy(P[2], s, lisse)); out.q.setFromAxisAngle(Y, -moy(D[0], s, lisse * 1.3) / 57.29578).multiply(a.setFromAxisAngle(X, moy(D[1], s, lisse * 1.3) / 57.29578)).multiply(a.setFromAxisAngle(Z, moy(R, s, lisse * 1.6) / 57.29578));
    out.champ = 2 * Math.atan(Math.exp(moy(C, s, lisse * 1.5))); out.point = Math.exp(moy(F, s, 0.1)); out.ouv = Math.max(0, moy(O, s, 0.1)); return out;
  };
}
/** La porte est derrière nous, à gauche : son cap, celui de l'ouverture dans la maison. */
export const CAP = -158;
const dT = { K: cap([0.36, 1.6, 1.4], [-0.03, 1.178, -0.25]), M: cap([-0.98, 1.95, 0.62], [-0.085, 1.262, -0.355]) }, dV = { K: cap(PROJ.K.oeil, PROJ.K.cible), M: cap(PROJ.M.oeil, PROJ.M.cible) };
/** De la lampe à la porte, puis aux collines. Toujours dans le repère de la véranda. */
const Q0 = [-0.35, 1.5, 1.25];
/** cap de la porte, écrit ici pour la courbe */
const SUITE: Record<Vue, Cle[]> = {
  M: [
    { s: 15.5, p: [-0.47, 1.405, 1.03], d: [8, -13], c: 60, f: 1.05, o: 13 },
    // Le long de la table, jusqu'au téléphone.
    { s: 16.9, p: [0.232, 1.215, 0.225], d: [42, -71], r: 0, c: 60, f: 0.32, o: 4 },
    { s: 18.6, p: [0.24, 1.205, 0.215], d: [42, -71], r: 0, c: 58.5, f: 0.31, o: 3 },
    // Les blocs partent : on se relève et on les suit jusqu'au portable.
    { s: 19.6, p: [0.24, 1.3, 0.28], d: [50, -36], c: 60, f: 0.6, o: 8 },
    { s: 20.6, p: [0.46, 1.17, 0.27], d: [56.5, -21], c: 52, f: 0.72, o: 8 },
    { s: 21.1, p: [0.48, 1.17, 0.26], d: [56.5, -21], c: 51.5, f: 0.7, o: 8 },
    // Par-dessus la table, vers le garde-corps et la ville noire.
    { s: 22.1, p: [0.7, 1.42, -0.5], d: [32, -8], r: 1.5, c: 60, f: 2, o: 8 },
    { s: 23.4, p: [0.945, 1.25, -1.43], d: [7, -15], c: 56, f: 0.62, o: 9 },
    { s: 24.2, p: [0.95, 1.245, -1.445], d: [6.7, -15], c: 55, f: 0.6, o: 9 },
    // On se retourne vers le mur de la maison.
    { s: 25.6, p: [0.35, 1.62, 0.35], d: [-28, -9], r: -3, c: 66, f: 2, o: 8 },
    { s: 26.9, p: Q0, d: [-63, -1], c: 62, f: 1.9, o: 7 },
    { s: 27.7, p: Q0, d: [-63.4, -1.5], c: 61, f: 1.9, o: 7 },
    { s: 29.0, p: [-0.42, 1.46, 1.21], d: [-62.3, -35.6], c: 21, f: 1.36, o: 10 },
    { s: 29.8, p: [-0.425, 1.458, 1.207], d: [-62.4, -35.7], c: 20, f: 1.35, o: 10 },
    // On continue de tourner, sur place : la porte est là.
    { s: 30.7, p: Q0, d: [-92, -7], r: -1, c: 50, f: 1.7, o: 5 },
    { s: 32.1, p: Q0, d: [CAP, 0], c: 46, f: 2, o: 0 },
    { s: 38.65, p: Q0, d: [CAP, 0], c: 46, f: 2, o: 0 },
    { s: 39.5, p: Q0, d: [-75, -3], r: 1.5, c: 60, f: 2, o: 6 },
    { s: 41, p: [-0.43, 1.775, 2.05], d: [6, -5.6], c: 67.5, f: 40, o: 8 },
    { s: 42, p: [-0.43, 1.77, 2.03], d: [6.3, -5.7], c: 67.2, f: 40, o: 8 },
    { s: 44.6, p: [-0.54, 1.412, 0.86], d: [-2, -12.9], c: 60, f: 0.95, o: 9 },
    { s: 45, p: [-0.54, 1.41, 0.85], d: [-2, -13], c: 60, f: 0.95, o: 9 },
  ],
  K: [
    { s: 15.5, p: [-0.44, 1.34, 0.98], d: [20, -10], c: 41, f: 1, o: 13 },
    { s: 16.9, p: [0.2, 1.2, 0.27], d: [17, -57], r: 0, c: 42, f: 0.34, o: 4 },
    { s: 18.6, p: [0.212, 1.185, 0.255], d: [17, -57.5], r: 0, c: 40.5, f: 0.32, o: 3 },
    { s: 19.6, p: [0.2, 1.3, 0.36], d: [48, -30], c: 44, f: 0.7, o: 9 },
    { s: 20.6, p: [0.45, 1.16, 0.3], d: [43, -13], c: 38, f: 0.7, o: 9 },
    { s: 21.1, p: [0.47, 1.158, 0.29], d: [43, -13], c: 37.5, f: 0.68, o: 9 },
    { s: 22.1, p: [0.66, 1.42, -0.45], d: [30, -7], r: 1.2, c: 45, f: 2, o: 8 },
    { s: 23.4, p: [0.86, 1.2, -1.36], d: [-4, -5.5], c: 40, f: 0.7, o: 9 },
    { s: 24.2, p: [0.865, 1.198, -1.375], d: [-4.3, -5.5], c: 39.5, f: 0.69, o: 9 },
    { s: 25.6, p: [0.35, 1.62, 0.35], d: [-28, -8], r: -2, c: 48, f: 2, o: 8 },
    { s: 26.9, p: Q0, d: [-58, -3], c: 44, f: 2.1, o: 7 },
    { s: 27.7, p: Q0, d: [-58.4, -3.2], c: 43.5, f: 2.1, o: 7 },
    { s: 29.0, p: [-0.42, 1.46, 1.21], d: [-70, -31], c: 21, f: 1.36, o: 10 },
    { s: 29.8, p: [-0.425, 1.458, 1.207], d: [-70.3, -31.1], c: 20.5, f: 1.35, o: 10 },
    { s: 30.7, p: Q0, d: [-95, -6], r: -1, c: 34, f: 1.7, o: 5 },
    { s: 32.1, p: Q0, d: [CAP, 0], c: 30, f: 2, o: 0 },
    { s: 38.65, p: Q0, d: [CAP, 0], c: 30, f: 2, o: 0 },
    { s: 39.5, p: Q0, d: [-75, -2], r: 1.5, c: 42, f: 2, o: 6 },
    { s: 41, p: [-0.53, 1.7, 1.96], d: [11, -4.4], c: 44.6, f: 40, o: 8 },
    { s: 42, p: [-0.53, 1.697, 1.94], d: [11.2, -4.4], c: 44.4, f: 40, o: 8 },
    { s: 44.6, p: [-0.42, 1.4, 0.95], d: [14.5, -16], c: 41, f: 1.0, o: 9 },
    { s: 45, p: [-0.418, 1.396, 0.94], d: [14.5, -16.2], c: 41, f: 1.0, o: 9 },
  ],
};
export const CLES: Record<Vue, Cle[]> = {
  M: [
    // La table : on avance à peine, on retient son souffle, le coup tombe.
    { s: 0, p: [-0.98, 1.95, 0.62], d: dT.M, c: 66.5, f: 1.25, o: 5 },
    { s: 1.05, p: [-0.945, 1.905, 0.575], d: [dT.M[0] - 0.6, dT.M[1] - 0.4], c: 65, f: 1.12, o: 7 },
    { s: 1.5, p: [-0.935, 1.89, 0.56], d: [dT.M[0] - 1, dT.M[1] - 1], c: 64.5, f: 1.08, o: 9 },
    // La chute vers l'ouïe, dans l'axe.
    { s: 2.35, p: [-0.7, 0.44, 0.1], v: [-0.385, 0.12, 0], b: true, d: [47, -44], r: -3, c: 62, f: 0.5, o: 16 },
    { s: 2.95, p: [-0.415, 0.15, 0.006], v: [-0.35, 0.02, 0], b: true, d: [58, -40], r: -7, c: 64, f: 0.22, o: 12 },
    // Dans le bois : la caméra se redresse et suit la fente, derrière le message.
    { s: 3.4, p: [-0.315, 0.03, 0.02], b: true, d: [72, -4], r: -18, c: 70, f: 0.3, o: 6 },
    // Chaque battement nous pousse d'une quinzaine de centimètres, puis on glisse presque à l'arrêt.
    { s: 3.72, p: [-0.30, -0.01, 0.028], b: true, d: [75, 4], r: -23, c: 71, f: 0.40, o: 5 },
    { s: 4.12, p: [-0.175, -0.035, 0.032], b: true, d: [76, 6], r: -25, c: 74, f: 0.42, o: 5 },
    { s: 4.32, p: [-0.16, -0.035, 0.033], b: true, d: [76, 7], r: -25, c: 73, f: 0.42, o: 5 },
    { s: 4.72, p: [-0.03, -0.03, 0.038], b: true, d: [75, 8], r: -24, c: 75, f: 0.41, o: 5 },
    { s: 4.92, p: [-0.015, -0.03, 0.04], b: true, d: [74, 9], r: -23, c: 73, f: 0.4, o: 5 },
    { s: 5.3, p: [0.07, -0.005, 0.038], b: true, d: [62, 14], r: -18, c: 70, f: 0.38, o: 5 },
    // Le pivot vers la ville, la montée : la lèvre de la fente descend devant l'objectif.
    { s: 5.72, p: [0.085, 0.05, 0.02], b: true, d: [26, 30], r: -7, c: 64, f: 0.35, o: 5 },
    { s: 6.15, p: [0.09, 0.13, 0.008], b: true, d: [7, 25], r: 0, c: 58, f: 1.6, o: 7 },
    { s: 6.6, p: [0.03, 0.23, 0.1], b: true, d: [5, 17], c: 57, f: 1.9, o: 9 },
    // La grue recule jusqu'à la place du rendu ; le tambour rentre par le bas.
    { s: 7.6, p: [-0.19, 1.555, 1.13], d: [6.6, 3], c: 63, f: 4, o: 12 },
    { s: 8.7, p: [-0.445, 1.795, 2.13], d: [dV.M[0], dV.M[1] + 0.2], c: 69, f: 60, o: 10 },
    { s: 10.9, p: [-0.405, 1.735, 1.84], d: [dV.M[0] + 0.3, dV.M[1] - 0.6], c: 67, f: 60, o: 10 },
    // Le noir a un centre : on va vers la lampe.
    { s: 12.2, p: [-0.41, 1.715, 1.77], d: [dV.M[0], dV.M[1] - 1.2], c: 66.4, f: 12, o: 10 },
    { s: 14.3, p: [-0.53, 1.42, 1.13], d: [2.4, -9.3], c: 60, f: 1.14, o: 14 },
    { s: 15, p: [-0.532, 1.41, 1.105], d: [2.3, -9.4], c: 60, f: 1.12, o: 14 },
    ...SUITE.M,
  ],
  K: [
    { s: 0, p: [0.36, 1.6, 1.4], d: dT.K, c: 31.2, f: 1.75, o: 5 },
    { s: 1.05, p: [0.325, 1.575, 1.32], d: [dT.K[0] - 0.4, dT.K[1] - 0.2], c: 30.6, f: 1.62, o: 8 },
    { s: 1.5, p: [0.315, 1.565, 1.3], d: [dT.K[0] - 0.9, dT.K[1] - 0.3], c: 30.4, f: 1.58, o: 10 },
    { s: 1.95, p: [-0.24, 0.93, 0.93], b: true, v: [-0.27, 0.137, 0.01], d: [0, 0], r: 1, c: 33, f: 1.1, o: 13 },
    { s: 2.35, p: [-0.335, 0.47, 0.42], b: true, v: [-0.375, 0.13, 0], d: [-14, -39], r: 3, c: 36, f: 0.62, o: 18 },
    { s: 2.95, p: [-0.4, 0.15, 0.03], v: [-0.385, 0.02, -0.03], b: true, d: [10, -48], r: 2, c: 46, f: 0.22, o: 12 },
    { s: 3.4, p: [-0.345, 0.035, 0.01], b: true, d: [58, -16], r: -16, c: 52, f: 0.3, o: 6 },
    { s: 3.72, p: [-0.31, 0.0, 0.02], b: true, d: [74, 1], r: -23, c: 53, f: 0.40, o: 5 },
    { s: 4.12, p: [-0.18, -0.03, 0.03], b: true, d: [77, 4], r: -25, c: 57, f: 0.42, o: 5 },
    { s: 4.32, p: [-0.165, -0.03, 0.03], b: true, d: [77, 5], r: -25, c: 56, f: 0.42, o: 5 },
    { s: 4.72, p: [-0.03, -0.025, 0.035], b: true, d: [76, 6], r: -24, c: 58, f: 0.41, o: 5 },
    { s: 4.92, p: [-0.015, -0.025, 0.037], b: true, d: [75, 7], r: -23, c: 56, f: 0.4, o: 5 },
    { s: 5.3, p: [0.07, -0.005, 0.036], b: true, d: [63, 10], r: -18, c: 53, f: 0.38, o: 5 },
    { s: 5.72, p: [0.085, 0.05, 0.02], b: true, d: [28, 20], r: -7, c: 47, f: 0.35, o: 5 },
    { s: 6.15, p: [0.09, 0.13, 0.008], b: true, d: [8, 11], r: 0, c: 42, f: 1.6, o: 7 },
    { s: 6.6, p: [0.03, 0.23, 0.1], b: true, d: [6, 9], c: 41, f: 1.9, o: 9 },
    { s: 7.6, p: [-0.254, 1.515, 1.1], d: [9, 0.5], c: 43, f: 4, o: 12 },
    { s: 8.7, p: [-0.545, 1.716, 2.03], d: [dV.K[0], dV.K[1] + 0.1], c: 45.2, f: 60, o: 10 },
    { s: 10.9, p: [-0.46, 1.655, 1.74], d: [dV.K[0] + 0.3, dV.K[1] - 0.3], c: 44.2, f: 60, o: 10 },
    { s: 12.2, p: [-0.455, 1.635, 1.67], d: [dV.K[0] + 0.2, dV.K[1] - 0.5], c: 43.8, f: 12, o: 10 },
    { s: 14.3, p: [-0.5, 1.36, 1.08], d: [13, -5.5], c: 41, f: 1.05, o: 14 },
    { s: 15, p: [-0.499, 1.352, 1.055], d: [13.1, -5.6], c: 41, f: 1.03, o: 14 },
    ...SUITE.K,
  ],
};

/** Instants de la suite. */
export const V = {
  tel: [17.3, 17.9], blocs: [18.75, 20.5], phare: [22.8, 24.6], kabi: [26.1, 28.3], parole: [28.4, 30.3],
  /** Le raccord avec la porte : l'image validée entre dans le cadre, puis prend toute la place à l'instant exact où les deux coïncident. */
  tourne: [30.2, 32.4], effi: [32.4, 38.4], retour: [38.4, 40.6], fin: 41,
};
/** La porte : [s, secondes de sa propre scène]. Elle s'éteint comme elle s'est allumée, puis on se retourne. */
export const PORTE = [[30, 2.3], [32.4, 2.3], [34.2, 5], [35.8, 7.6], [37.2, 13], [38.4, 2.3], [42, 2.3]];
/** Les vues de nuit : fenêtre d'entrée et de sortie de chaque image. */
export const NUITS: Record<'A' | 'B' | 'C' | 'D' | 'P', [number, number, number, number][]> = { A: [[15, 15.9, 21.8, 22.6]], C: [[21.5, 22.2, 24.4, 25.4]], B: [[24.6, 26, 30, 30.8], [38.5, 39.2, 39.8, 40.7]], D: [[28.1, 28.7, 29.9, 30.5]], P: [[24.6, 26, 34, 35], [37, 37.5, 39.8, 40.7]] };
/** Le défilement : [écrans, s, durée de lecture]. Pendant une phrase, le film avance à peine ; ailleurs il file. */
export const DEROULE: [number, number, number][] = [
  [0, 0, 0], [0.55, 0.9, 1.4], [1.5, 2.4, 1.5], [2.3, 4.17, 1.8], [3.2, 4.33, 3.6], [3.5, 4.75, 0.45], [4.4, 4.93, 3.6], [4.7, 5.2, 0.3], [5.6, 5.36, 3.6], [7, 8.3, 3], [7.9, 9.6, 1.6], [8.5, 10.9, 0.9], [9.3, 13.1, 2.3], [10.1, 15, 2.2],
  [11, 16.9, 2], [12, 17.3, 4], [12.9, 18.55, 3.6], [14, 20.5, 2.2], [14.9, 21.1, 3.4], [16, 23.4, 2.4], [17, 24.2, 3.6], [18.1, 26.9, 2.8], [19, 27.7, 3.6], [19.8, 29, 1.6], [20.7, 29.8, 3.6], [21.9, 32.4, 2.8], [23, 35, 2.6], [24.2, 37.2, 4], [25.4, 41, 4], [26.1, 42, 1.5],
];
export const ECRANS = DEROULE[DEROULE.length - 1][0];
const entre = (i: number, o: number) => (x: number) => { const D = DEROULE; let k = 0; while (k < D.length - 2 && x > D[k + 1][i]) k++; return D[k][o] + (D[k + 1][o] - D[k][o]) * Math.min(1, Math.max(0, (x - D[k][i]) / (D[k + 1][i] - D[k][i]))); };
/** Écrans vers film, et l'inverse. */
export const versS = entre(0, 1), versV = entre(1, 0);
/** Vitesse de lecture à l'instant s. */
export const cadence = (s: number) => { const D = DEROULE; let k = 0; while (k < D.length - 2 && s >= D[k + 1][1]) k++; return (D[k + 1][1] - D[k][1]) / D[k + 1][2]; };
