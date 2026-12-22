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
/** Images-clés : [[0, vueA], [0.5, vueB], …] lues à p. */
export function cles(p: number, etapes: [number, Vue][]): Vue {
  if (p <= etapes[0][0]) return etapes[0][1];
  for (let i = 1; i < etapes.length; i++) if (p < etapes[i][0]) return melange(etapes[i - 1][1], etapes[i][1], doux(entre(p, etapes[i - 1][0], etapes[i][0])));
  return etapes[etapes.length - 1][1];
}
