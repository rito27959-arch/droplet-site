// Le niveau de qualité, décidé une fois par visite.
//   0 : aucune 3D, aucun mouvement (images fixes, défilement natif)
//   1 : téléphones et petites machines
//   2 : bureau
// « ?niveau=0|1|2 » force un niveau pour les essais.
export type Niveau = 0 | 1 | 2;
const CLE = 'niveau';

export const calme = () => {
  try { const m = localStorage.getItem('mouvement'); if (m) return m === 'non'; } catch {}
  return matchMedia('(prefers-reduced-motion: reduce)').matches;
};

function detecter(): Niveau {
  const nav = navigator as Navigator & { connection?: { saveData?: boolean }; deviceMemory?: number };
  if (nav.connection?.saveData) return 0;
  const c = document.createElement('canvas');
  const gl = c.getContext('webgl2', { failIfMajorPerformanceCaveat: true });
  if (!gl) return 0;
  const info = gl.getExtension('WEBGL_debug_renderer_info');
  const carte = info ? String(gl.getParameter(info.UNMASKED_RENDERER_WEBGL)) : '';
  gl.getExtension('WEBGL_lose_context')?.loseContext();
  if (/swiftshader|llvmpipe|software/i.test(carte)) return 0;
  const tactile = matchMedia('(pointer: coarse)').matches;
  return tactile || (nav.deviceMemory ?? 8) <= 4 || (nav.hardwareConcurrency ?? 8) < 6 ? 1 : 2;
}

export function niveau(): Niveau {
  if (calme()) return 0;
  const force = new URLSearchParams(location.search).get('niveau');
  try {
    if (force && /^[012]$/.test(force)) sessionStorage.setItem(CLE, force);
    const garde = sessionStorage.getItem(CLE);
    if (garde) return Number(garde) as Niveau;
  } catch {}
  const n = detecter();
  retenir(n);
  return n;
}
export function retenir(n: Niveau) { try { sessionStorage.setItem(CLE, String(n)); } catch {} }
