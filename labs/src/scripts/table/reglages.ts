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
  /** Remplissage du titre éteint, loin de la lampe. Son contour, lui, reste net. */
  titreEteint: 0.17,
  frappe: { grave: [-0.32, 0.137, 0.052], aigu: [0.32, 0.137, 0.052] },
};
export type Cam = { oeil: number[]; cible: number[]; focale: number; ratio: number };
export type Etat = { ciel: number; porte: number; lampe: number; ville: number[]; lueurs: number[] };
export type SceneJ = { K: Cam; M: Cam; sur: number; nkul: number[]; m0: number[]; m1: number[]; flamme: number[]; ZT: number; tel: number[]; ecran?: number[][]; verre?: number[]; etats: { courant: Etat; coupure: Etat }; etal: { EXPO: number; PUISS: number; SAT: number; VIGN: number; GRAIN: number } };
