// Tout ce qui se règle à la main pour la table. Les caméras, les lumières et
// l'étalonnage viennent de l'artiste : public/table/scene.json, jamais recopiés ici.
export const R = {
  dossier: '/table',
  /** Gros plan du départ : point de la frise visé (repère du tambour), avance vers lui, champ vertical (degrés). */
  depart: { K: { cible: [-0.5, 0.06, 0.17], avance: 0.42, champ: 20.5, dx: 0.02 }, M: { cible: [-0.5, -0.02, 0.17], avance: 0.3, champ: 34, dx: 0 } },
  triangles: { K: 12, M: 8 },
  minimum: 2.2, minimumRetour: 0.8, recul: 1.95, lettre: 0.045, titreA: 1.3, texteA: 2.25,
  coupure: 0.85, retour: 1.1,
  frappe: { grave: [-0.32, 0.137, 0.052], aigu: [0.32, 0.137, 0.052] },
};
export type Cam = { oeil: number[]; cible: number[]; focale: number; ratio: number };
export type Etat = { ciel: number; porte: number; lampe: number; ville: number[]; lueurs: number[] };
export type SceneJ = { K: Cam; M: Cam; sur: number; nkul: number[]; m0: number[]; m1: number[]; flamme: number[]; ZT: number; tel: number[]; etats: { courant: Etat; coupure: Etat }; etal: { EXPO: number; PUISS: number; SAT: number; VIGN: number; GRAIN: number } };
