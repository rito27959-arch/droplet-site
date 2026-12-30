// Ce que l'appareil peut porter : taille des images, définition au repos et en mouvement. Puis le temps de calcul réel, mesuré sur la carte.
import type { Vue } from './reglages';

export type Gamme = { nom: 'haut' | 'moyen' | 'leger'; /** Part gardée des grandes images. */ image: number; ville: number; /** Définition, caméra posée : départ et plancher. */ repos: number; reposMin: number; /** Définition en mouvement : départ, plafond, plancher. */ vif: number; vifMax: number; vifMin: number };
export function gamme(vue: Vue): Gamme {
  const n = navigator as Navigator & { deviceMemory?: number }, d = devicePixelRatio || 1, l = Math.max(innerWidth, 1), h = Math.max(innerHeight, 1), force = new URLSearchParams(location.search).get('gamme') ?? (() => { try { return sessionStorage.getItem('gamme'); } catch { return null; } })();
  // Safari et Firefox ne disent pas leur mémoire : niveau du milieu. Chrome la dit, plafonnée à 8 Go.
  const nom: Gamme['nom'] = force === 'haut' || force === 'moyen' || force === 'leger' ? force : (n.deviceMemory ?? 6) >= 8 ? 'haut' : (n.deviceMemory ?? 6) >= 4 ? 'moyen' : 'leger';
  // Jamais plus de 4,8 millions de points : un Pixel 6 Pro entier, ou un écran d'ordinateur en 2880 × 1620.
  const cap = Math.sqrt((nom === 'haut' ? 4.8e6 : nom === 'moyen' ? 2.9e6 : 1.1e6) / (l * h)), b = (x: number) => Math.min(d, cap, x);
  if (nom === 'leger') return { nom, image: vue === 'M' ? 1 : 0.6, ville: 0.6, repos: b(1.75), reposMin: b(1), vif: b(1.4), vifMax: b(1.6), vifMin: b(0.9) };
  if (vue === 'K') return { nom, image: nom === 'haut' ? 1 : 0.75, ville: nom === 'haut' ? 1 : 0.8, repos: b(3), reposMin: b(1), vif: b(1.5), vifMax: b(2), vifMin: b(0.9) };
  return nom === 'haut' ? { nom, image: 1, ville: 1, repos: b(3.5), reposMin: b(2.6), vif: b(2), vifMax: b(2.6), vifMin: b(1.5) } : { nom, image: 0.72, ville: 0.75, repos: b(2.6), reposMin: b(1.75), vif: b(1.75), vifMax: b(2.2), vifMin: b(1.25) };
}

/** Le temps de calcul d'une image, en millisecondes, sans l'attente de l'écran : horloge de la carte si elle existe, sinon l'instant où elle a fini. */
export function chronometre(gl: WebGL2RenderingContext) {
  const ext = gl.getExtension('EXT_disjoint_timer_query_webgl2') as { TIME_ELAPSED_EXT: number; GPU_DISJOINT_EXT: number } | null; let q: WebGLQuery | null = null, ouvert = false, t0 = 0, cpu = 0, libre = true, k = 0;
  const canal = new MessageChannel(); let suite: (() => void) | null = null; canal.port1.onmessage = () => suite?.();
  return {
    source: ext ? 'carte' : 'fin de calcul',
    debut() { t0 = performance.now(); if (ext && !q) { q = gl.createQuery(); if (q) { gl.beginQuery(ext.TIME_ELAPSED_EXT, q); ouvert = true; } } },
    /** dit(ms) est appelé quand la mesure arrive. */
    fin(dit: (ms: number) => void) {
      cpu = performance.now() - t0;
      if (ext) { if (ouvert) { gl.endQuery(ext.TIME_ELAPSED_EXT); ouvert = false; } if (q && gl.getQueryParameter(q, gl.QUERY_RESULT_AVAILABLE)) { const ms = gl.getQueryParameter(q, gl.QUERY_RESULT) / 1e6; if (!gl.getParameter(ext.GPU_DISJOINT_EXT) && ms > 0) dit(Math.max(ms, cpu)); gl.deleteQuery(q); q = null; } return; }
      if (!libre || ++k % 5) return; const s = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0); if (!s) return; libre = false; gl.flush(); const d = t0;
      const voir = () => { const e = gl.clientWaitSync(s, 0, 0); if (e === gl.TIMEOUT_EXPIRED && performance.now() - d < 400) { suite = voir; canal.port2.postMessage(0); return; } suite = null; gl.deleteSync(s); libre = true; if (e !== gl.WAIT_FAILED) dit(performance.now() - d); }; suite = voir; canal.port2.postMessage(0);
    },
  };
}

/** Une définition qui suit le temps de calcul, et pas l'intervalle entre deux images : elle baisse vite, remonte dès qu'il y a de la place. */
export function reglette(depart: number, max: number, min: number, budget: number) {
  let d = depart, moy = 0, n = 0, attente = 0; return {
    get d() { return d; }, get ms() { return moy; },
    /** Rend vrai si la définition vient de changer. */
    noter(ms: number, t: number) { moy = n ? moy + (Math.min(ms, 120) - moy) * 0.12 : ms; if (++n < (moy > budget * 1.8 ? 5 : 14)) return false; const a = d;
      if (moy > budget && d > min) { d = Math.max(min, d * Math.max(0.8, Math.sqrt((budget * 0.85) / moy))); attente = t + 2500; }
      else if (t > attente && d < max && moy * (1.1 * 1.1) < budget * 0.82) d = Math.min(max, d * 1.1);
      else return false; n = 0; return d !== a; },
  };
}
