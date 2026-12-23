// Tout ce qui se règle à la main pour la table. Les caméras, les lumières et
// l'étalonnage viennent de l'artiste : public/table/scene.json, jamais recopiés ici.
export const R = {
  dossier: '/table',
  /** Gros plan du départ : point de la frise visé (repère du tambour), avance vers lui, champ vertical (degrés). */
  depart: { K: { cible: [-0.5, 0.06, 0.17], avance: 0.42, champ: 20.5, dx: 0.02 }, M: { cible: [-0.5, -0.02, 0.17], avance: 0.08, champ: 26, dx: 0 } },
  minimum: 2.2, minimumRetour: 0.8, recul: 2.4, lettre: 0.045, titreA: 1.6, texteA: 2.7,
  coupure: 0.85, retour: 1.1,
  /** Le jeu : silence qui clôt un rythme, trajet de l'onde jusqu'à la colline, éclat d'un coup, rythmes pour tout rallumer. */
  silence: 0.9, coupsMax: 6, trajet: 0.9, eclat: 0.18, rythmes: 5, texteReponse: 0.6,
  /** true : l'ouverture ne garde que la réponse de la colline la plus proche. À activer quand la fin sera en place. */
  uneReponse: false,
  /** Les mailloches pendant un rythme : hauteur au-dessus de la lèvre (m), attente après le dernier coup, durée et arc du seul retour.
   *  Vue du téléphone, la mailloche grave repose derrière le flanc du tambour : avec 5 cm elle traverserait le bois. */
  tenue: 0.06, attente: 0.9, retourM: 0.4, arcM: 0.05, arcGraveM: 0.13,
  /** « Bien reçu » en bulle : part visible de l'écran du téléphone sous laquelle elle remplace l'écran, et durée. */
  telVu: 0.7, bulle: 2.5,
  /** Remplissage du titre éteint, loin de la lampe. Son contour, lui, reste net. */
  titreEteint: 0.17,
  frappe: { grave: [-0.32, 0.137, 0.052], aigu: [0.32, 0.137, 0.052] },
};
/** La fin, « Les collines répondent ». Temps en secondes, filtres en hertz, une valeur par colline (la plus proche d'abord). */
export const F = {
  silence: 0.9, coupsMax: 6, reponse: 0.5, ecart: 0.55, force: 0.45, affaibli: 0.75, filtre: [2400, 1700, 1200, 850, 600], rythmes: 5,
  /** Si personne ne joue : le tambour bat la phrase du site. [instant, voix (0 grave, 1 aigu), force] */
  attente: 4, reprise: 9, phrase: [[0, 0, 1], [0.46, 1, 0.7], [0.72, 1, 0.7], [1.18, 0, 0.9]],
  eteindre: 1.2,
  /** La vague : durée de la traversée, épaisseur de la première bande (px pour 720 de haut), délai minimal entre deux, force à chaque rythme. */
  vague: 1.9, epais: 82, vagueMin: 0.5, forces: [0.9, 0.95, 1, 1.05, 1.75],
  /** Le relais : temps d'une colline du pied à la crête, et fin de course du front (feux, puis brume). */
  front: 0.62, frontFin: 1.6,
  /** Au téléphone : champ élargi dans la marge des passes, et décalage vers la droite (part de la largeur du cadre rendu). */
  largeM: 1.08, decaleM: 0.03,
};
export type Cam = { oeil: number[]; cible: number[]; focale: number; ratio: number };
export type Etat = { ciel: number; porte: number; lampe: number; ville: number[]; lueurs: number[] };
export type SceneJ = { K: Cam; M: Cam; sur: number; nkul: number[]; m0: number[]; m1: number[]; flamme: number[]; ZT: number; tel: number[]; ecran?: number[][]; verre?: number[]; etats: { courant: Etat; coupure: Etat }; etal: { EXPO: number; PUISS: number; SAT: number; VIGN: number; GRAIN: number } };
