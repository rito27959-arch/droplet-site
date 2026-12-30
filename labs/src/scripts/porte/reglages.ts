// La porte : placement, sécurités et minutage, d'après equipe/portrait.md et equipe/porte-scene.md. Aucun chiffre ailleurs.
export type Vue = 'K' | 'M';

/** Le fichier public de la photo : un recadrage de la photo de trois quarts, zone du logo vidée. Repères en pixels de la photo d'origine. */
export const PHOTO = {
  fichier: '/portrait/effi-porte.webp', l: 1040, h: 1540, origine: [440, 560],
  axe: 905, yeux: 870,
  /** Tout ce qui est à droite et dessous est transparent : le premier plan doit être opaque à cet endroit. */
  coupe: [985, 1470],
};

/**
 * Cadre de référence de chaque vue, en pixels de référence : photo (échelle, axe du corps, yeux), centre optique, flamme.
 * large : départ plus large que l'image validée, dans la marge des rendus. Sur ordinateur, avec un léger glissement (glisse), la lampe reste entière
 * à la fin ; sur téléphone, le prénom reste sous le logo. dx : décalage constant. bouge : part de la parallaxe. bas : dessous du tambour.
 */
export const CADRE: Record<Vue, { l: number; h: number; echelle: number; axe: number; yeux: number; cx: number; cy: number; flamme: [number, number]; portee: number; large: number; glisse: number; dx: number; bouge: number; bas: number }> = {
  K: { l: 1920, h: 1080, echelle: 0.53, axe: 1060, yeux: 297, cx: 947, cy: 381, flamme: [106, 872], portee: 2100, large: 0.965, glisse: 20, dx: 0, bouge: 1, bas: 960 },
  M: { l: 780, h: 1688, echelle: 0.492, axe: 419, yeux: 642, cx: 314, cy: 720, flamme: [119, 1372], portee: 1450, large: 0.925, glisse: 0, dx: 5, bouge: 0.5, bas: 1290 },
};

/** Déplacement de chaque plan au pointeur ou à l'inclinaison, en pixels de référence : l'écart ne dépend donc pas de l'écran. */
export const PARALLAXE = { mur: 4, lui: 11, devant: 16 };
/** Avancée de la caméra : agrandissement de chaque plan à la fin, d'après sa distance (0,122 m sur 2,04 m jusqu'à lui, soit 6 %). */
export const AVANCE = { mur: 1.0435, lui: 1.0638, devant: 1.074 };
/** Écart maximal entre lui et le tambour, avancée comprise, en pixels de référence : au-delà, la coupe pourrait se voir. */
export const ECART_MAX = 8;

/** Le décor en retrait, à l'écran (rouge, vert, bleu) : le mur baisse et refroidit très peu, le tambour baisse davantage. La flamme garde son éclat, sa photo ne change pas. */
export const RETRAIT = { mur: [0.835, 0.85, 0.88], devant: [0.8, 0.8, 0.81] };

/** Le mouvement, en secondes [début, fin]. `pose(t)` ne dépend que de t : le voyage pourra le conduire au défilement. */
export const TEMPS = {
  /** Une petite flamme seule, dans le noir. */
  braise: [0.2, 1.4],
  /** La lampe se lève : la lumière part d'elle et gagne le mur, lettre après lettre. */
  leve: [1.6, 6],
  /** Lui, du noir à la photo exacte, quand la lumière l'atteint. */
  lui: [2.9, 4.9],
  /** Une fois lui révélé, le décor se retire un peu pour que l'œil aille à son visage. */
  retrait: [6, 9],
  avance: [4.5, 13], texte: 6.4,
  /** Téléphone court : après le prénom et lui, la vue descend vers la table, où le texte a sa place. */
  descend: [5, 8.8], texteBas: 7.8,
};
