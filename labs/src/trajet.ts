// Le plan-séquence de l'accueil, en hauteurs d'écran depuis le haut.
// Un seul endroit pour les durées : la page, la 3D et les liens s'y réfèrent.
export const PROJ = 1.12;
export const T = {
  plonge: 0.45, dedans: 1.75, phrases: [[1.85, 2.72], [2.82, 3.62], [3.72, 4.5]], lumiere: 4.15, nuit: 4.9,
  chute: [4.95, 5.95], relais: [6.35, 7.75], a1: [5.75, 6.7], a2: [7.15, 7.95], zoom: [8.12, 8.93],
  projets: 9.0, trame: [14.15, 14.95], visage: [14.35, 16.2], lettres: [15.35, 16.15], photo: [16.2, 16.95], liens: [17.35, 18.1],
  recul: [19.2, 20.1], fin: 20.15, total: 20.9,
};
export const debutProjet = (i: number) => T.projets + i * PROJ;
/** Le fond du monde : ivoire, puis nuit, puis bleu. */
export const tonVoyage = (v: number) => (v < 1.05 ? 'jour' : v < T.recul[0] + 0.45 ? 'nuit' : 'bleu');

/** La page du fondateur : la formation se joue seule, puis on avance avec lui. */
export const F = { bio: [[0.75, 1.75], [1.85, 2.85], [2.95, 3.95]], recul: [4.0, 4.9], total: 4.7 };
