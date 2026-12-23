// La porte : placement, sécurités et minutage, d'après equipe/portrait.md. Aucun chiffre ailleurs.
export type Vue = 'K' | 'M';

/** Le fichier public de la photo : un recadrage de la photo de trois quarts, zone du logo vidée. Repères en pixels de la photo d'origine. */
export const PHOTO = {
  fichier: '/portrait/effi-porte.webp', l: 1040, h: 1240, origine: [440, 560],
  axe: 905, yeux: 870,
  /** Tout ce qui est à droite et dessous est transparent : le premier plan doit être opaque à cet endroit. */
  coupe: [985, 1470],
};

/** Cadre de référence de chaque vue : échelle de la photo, axe du corps et hauteur des yeux à l'écran. `pres` : ouverture de la page Fondateur. */
export const CADRE: Record<Vue, { l: number; h: number; echelle: number; pres: number; axe: number; yeux: number }> = {
  K: { l: 1920, h: 1080, echelle: 0.53, pres: 0.68, axe: 1060, yeux: 297 },
  M: { l: 780, h: 1688, echelle: 0.62, pres: 0.75, axe: 440, yeux: 705 },
};

/** Déplacement de chaque plan au pointeur, en pixels d'écran (moitié moins au téléphone). */
export const PARALLAXE = { mur: 4, lui: 10, devant: 16 };
/** Écart maximal entre lui et le tambour, quoi qu'il arrive : au-delà, la coupe pourrait se voir. */
export const ECART_MAX = 8;

/** Dosage des trois lumières. Le ciel n'est qu'une trace sur la table. À confirmer sur l'image de contrôle. */
export const DOSE = { ciel: 0.38, porte: 0.95, lampe: 0.95 };

/** Le mouvement, en écrans défilés depuis `depart`. NON BRANCHÉ : il attend l'accord du fondateur sur l'image de contrôle. */
export const TEMPS = {
  depart: 13.2, tourne: [0, 0.5], ouvre: [0.5, 1.1], apparait: [0.9, 1.5], avance: [1.5, 2.4], texte: 1.7, noms: [2.4, 3.4],
  /** Avancée lente de la caméra. */
  approche: 0.06,
};
