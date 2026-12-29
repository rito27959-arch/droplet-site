// Une « vue » : où l'objet se trouve à l'écran, et sous quel angle.
//   x, y   point de l'écran (px) où tombe la cible
//   s      pixels par mètre, à la distance de la cible
//   d      distance de la caméra (m) : petite = perspective forte
//   az, el orbite de la caméra (degrés) ; roul = roulis
//   tx…    cible dans le repère de l'objet ; rx… = rotation de l'objet
export type Vue = { x: number; y: number; s: number; d: number; az: number; el: number; roul: number; tx: number; ty: number; tz: number; rx: number; ry: number; rz: number };
export const vue = (v: Partial<Vue>): Vue => ({ x: 0, y: 0, s: 500, d: 2.6, az: 0, el: 0, roul: 0, tx: 0, ty: 0, tz: 0, rx: 0, ry: 0, rz: 0, ...v });
const CLES = Object.keys(vue({})) as (keyof Vue)[];
export const borne = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const doux = (t: number) => { t = borne(t); return t * t * t * (t * (t * 6 - 15) + 10); };
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;
export const entre = (v: number, a: number, b: number) => borne((v - a) / (b - a));
export function melange(a: Vue, b: Vue, t: number): Vue {
  const o = {} as Vue;
  for (const k of CLES) o[k] = k === 's' || k === 'd' ? Math.exp(mix(Math.log(a[k]), Math.log(b[k]), t)) : mix(a[k], b[k], t);
  return o;
}
const LOG = (k: keyof Vue) => k === 's' || k === 'd';
/** Images-clés lues à p, sans arrêt entre elles : Hermite monotone (pente = moyenne
    harmonique des segments voisins), donc la caméra ne s'immobilise qu'aux deux bouts. */
export function cles(p: number, e: [number, Vue][]): Vue {
  const n = e.length; if (p <= e[0][0]) return e[0][1]; if (p >= e[n - 1][0]) return e[n - 1][1];
  let i = 1; while (p >= e[i][0]) i++;
  const h = e[i][0] - e[i - 1][0], u = (p - e[i - 1][0]) / h, u2 = u * u, u3 = u2 * u, o = {} as Vue;
  for (const k of CLES) {
    const f = LOG(k) ? Math.log : (x: number) => x, v = (j: number) => f(e[j][1][k]), seg = (j: number) => (v(j) - v(j - 1)) / (e[j][0] - e[j - 1][0]);
    const m = (j: number) => { if (j === 0 || j === n - 1) return 0; const a = seg(j), b = seg(j + 1); return a * b <= 0 ? 0 : (2 * a * b) / (a + b); };
    const r = (2 * u3 - 3 * u2 + 1) * v(i - 1) + (u3 - 2 * u2 + u) * h * m(i - 1) + (3 * u2 - 2 * u3) * v(i) + (u3 - u2) * h * m(i);
    o[k] = LOG(k) ? Math.exp(r) : r;
  }
  return o;
}
