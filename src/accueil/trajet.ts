// Le voyage de l'accueil, en hauteurs d'écran depuis le haut.
// Un seul endroit pour les durées : la page, la 3D et les liens s'y réfèrent.
export const PROJ = 1.3;
const F0 = 10.28, FIN = F0 + 5 * PROJ;
export const T = {
  plonge: 0.45, dedans: 1.75, phrases: [[1.85, 2.72], [2.82, 3.62], [3.66, 4.44]], lumiere: 4.15, nuit: 4.74,
  /** La lumière du tunnel devient l'écran du premier téléphone. */ passage: 4.68,
  chute: [4.98, 6.0], relais: [6.2, 9.25], a1: [5.75, 6.7], a2: [6.9, 7.55],
  /** Entre ces deux points, on peut couper le réseau. */
  coupe: [7.2, 9.2],
  zoom: [9.7, 10.25], forces: F0, trame: [FIN - 0.42, FIN + 0.06], recul: [FIN - 0.12, FIN + 0.7], fin: FIN + 0.78, total: FIN + 1.35,
};
export const debutForce = (i: number) => T.forces + i * PROJ;
/** Le fond du monde : ivoire, puis nuit, puis bleu. */
export const tonVoyage = (v: number) => (v < 1.05 ? 'jour' : v >= T.zoom[1] - 0.05 && v < T.trame[0] + 0.25 ? 'accent' : v < T.recul[0] + 0.34 ? 'nuit' : 'bleu');
/** Les cinq forces, dans l'ordre des textes `voyage.forces`. */
export const ACCENTS = ['#ff4d6d', '#4d9bff', '#2fcf83', '#ff7a1f', '#ffcb2e'];
