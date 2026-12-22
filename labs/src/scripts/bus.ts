// Une frappe du tambour, et tout ce qui y répond (3D, onde, titre, son).
export type Voix = 'grave' | 'aigu';
export type Frappe = { voix: Voix; force: number; x?: number; y?: number };
type Oreille = (f: Frappe) => void;
const oreilles = new Set<Oreille>();
export const ecouter = (o: Oreille) => { oreilles.add(o); return () => oreilles.delete(o); };
export const frapper = (f: Frappe) => oreilles.forEach((o) => o(f));

/** L'état de la page, relu une fois par image par le mouvement et lu par la scène. */
export const page = { nom: '', y: 0, L: 1, H: 1, ton: 'jour', accent: '#0a6cff', px: 0, py: 0, v: -1, decal: 0, elan: 0, temps: 0 };
export type Zone = { haut: number; gauche: number; largeur: number; hauteur: number; el: HTMLElement; colle: boolean };
export const zones = new Map<string, Zone>();
