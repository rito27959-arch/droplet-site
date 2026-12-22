// Le plan-séquence de l'accueil, en hauteurs d'écran depuis le haut.
// Un seul endroit pour les durées : la page, la 3D et les liens s'y réfèrent.
export const PROJ = 1.12;
export const T = {
  plonge: 0.45, dedans: 1.75, phrases: [[1.85, 2.72], [2.82, 3.62], [3.72, 4.5]], lumiere: 4.15, nuit: 4.9,
  chute: [5.02, 5.95], relais: [6.35, 7.75], a1: [5.75, 6.7], a2: [7.15, 7.95], zoom: [8.2, 8.88],
  projets: 8.94, trame: [14.09, 14.69], visage: [14.29, 15.49], lettres: [15.36, 15.96], photo: [15.54, 16.14], liens: [16.84, 17.49],
  recul: [18.34, 19.24], fin: 19.29, total: 20.04,
};
export const debutProjet = (i: number) => T.projets + i * PROJ;
/** Le fond du monde : ivoire, puis nuit, puis bleu. */
export const tonVoyage = (v: number) => (v < 1.05 ? 'jour' : v >= T.projets - 0.02 && v < T.trame[0] + 0.25 ? 'accent' : v < T.recul[0] + 0.45 ? 'nuit' : 'bleu');

/** La page du fondateur : la formation se joue seule, puis on avance avec lui. */
export const F = {
  bio: [[0.6, 1.45], [1.55, 2.4], [2.5, 3.35]], dates: [[3.45, 4.15], [4.15, 4.85], [4.85, 5.55], [5.55, 6.25]], mot: [6.35, 7.35],
  recul: [7.5, 8.3], total: 8.1,
};
