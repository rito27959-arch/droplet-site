// Deux cas seulement : l'expérience complète, la même sur tous les appareils,
// ou la page fixe (pas de WebGL, ou réglage « réduire les animations »).
// La fluidité vient de la définition du rendu, qui s'ajuste seule (stage.ts).
export type Niveau = 0 | 2;
export const calme = () => {
  try { const m = localStorage.getItem('droplet-mouvement'); if (m) return m === 'non'; } catch {}
  return matchMedia('(prefers-reduced-motion: reduce)').matches;
};
export function niveau(): Niveau {
  if (calme()) return 0;
  const gl = document.createElement('canvas').getContext('webgl2');
  if (!gl) return 0;
  gl.getExtension('WEBGL_lose_context')?.loseContext();
  return 2;
}
