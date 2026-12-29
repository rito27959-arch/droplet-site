// Une frappe du tambour, et tout ce qui y répond (3D, onde, titre, son).
export type Voix = 'grave' | 'aigu';
export type Frappe = { voix: Voix; force: number; x?: number; y?: number };
type Oreille = (f: Frappe) => void;
const oreilles = new Set<Oreille>();
export const ecouter = (o: Oreille) => { oreilles.add(o); return () => oreilles.delete(o); };
export const frapper = (f: Frappe) => oreilles.forEach((o) => o(f));

/** L'état de la page, relu une fois par image par le mouvement et lu par la scène. */
export const page = { y: 0, L: 1, H: 1, /** Un pas du voyage (px) : la hauteur du cadre collant. */ U: 1, ton: 'jour', px: 0, py: 0, v: -1, decal: 0, rtl: false, langue: 'fr' };
export type Zone = { haut: number; gauche: number; largeur: number; hauteur: number; el: HTMLElement; colle: boolean };
export const zones = new Map<string, Zone>();

/** « Coupez le réseau » : 0 rien, 1 coupé (on attend le doigt), 2 la vague part, 3 le message est arrivé. */
export const coupure = { etat: 0 as 0 | 1 | 2 | 3, t: 0, noir: 0 };
