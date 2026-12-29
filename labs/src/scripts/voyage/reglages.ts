// Le voyage, d'après equipe/veranda.md. Tout se mesure en v : écrans défilés depuis la table au repos.
export const T = {
  /** La table : une frappe part seule, le titre s'efface, on plonge dans l'ouïe jusqu'au noir. */
  frappe: 0.1, efface: [0.2, 0.55], plonge: [0.4, 1.06], noir: [0.66, 0.97],
  /** Dans le tambour. */
  tunnel: [1.1, 1.34], phrases: [[1.3, 1.86], [1.98, 2.56], [2.7, 3.36]], monte: [3.3, 3.95], sort: [3.56, 3.86],
  /** La véranda, puis la coupure : le défilement la déclenche au passage, il ne la dose pas. */
  nette: [3.45, 4.1], ici: [4.2, 4.92], avance: [3.4, 6.3], coupe: 5, rend: 4.8, nuit: [5, 6.22],
  /** Le noir à la lampe : on se retourne. La flamme ne reste jamais seule plus d'un demi-écran. */
  eteint: [6.2, 6.42], glisse: [6.38, 6.62], porte: [6.57, 6.71],
  /** La porte : [v, secondes de la scène]. */
  effi: [[6.55, 1.5], [6.66, 2.1], [6.9, 3.2], [7.6, 6.2], [8.4, 13]],
  fin: 8.5,
};
/** Une seule scène lourde à la fois : au-delà ou en deçà de ces v, l'une rend ses textures avant que l'autre charge les siennes. */
export const MEMOIRE = { tableDort: 1.75, tableRevient: 2.6, prechauffe: 2.4, porteVient: 5.3, porteDort: 5 };
/** La coupure, en secondes : baisse de tension, collines de loin en près, la maison, puis l'œil s'habitue. */
export const C = { baisse: 0.12, creux: 0.55, collines: 0.35, ecart: 0.16, chute: 0.08, maison: 1.5, fin: 2.6, texte: 2, retour: 1.1 };
/** La véranda de l'artiste : où se trouve la flamme (0 à 1), sa taille face à celle de la porte, et le point gardé quand l'écran est plus étroit (0 gauche, 1 droite). */
export const VERANDA = { K: { ratio: 1714 / 964, flamme: [0.37, 0.83], taille: 0.38, garde: 0.5 }, M: { ratio: 858 / 1428, flamme: [0.21, 0.7], taille: 0.4, garde: 0.42 } };
