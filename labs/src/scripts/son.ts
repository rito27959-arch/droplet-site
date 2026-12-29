// Les deux voix du tambour, synthétisées : aucun fichier, muet par défaut.
import type { Voix } from './bus';
let ctx: AudioContext | null = null;
let actif = false;
try { actif = localStorage.getItem('son') === 'oui'; } catch {}

export const sonActif = () => actif;
export function reglerSon(oui: boolean) {
  actif = oui;
  try { localStorage.setItem('son', oui ? 'oui' : 'non'); } catch {}
  if (oui) { ctx ??= new AudioContext(); void ctx.resume(); jouer('grave', 0.8); }
}
/** loin : fréquence de coupure (Hz) d'une réponse entendue de loin ; 0 = tout près. */
export function jouer(voix: Voix, force = 1, loin = 0) {
  if (!actif || document.hidden) return;
  // Avant tout geste, le navigateur refuse le son : on n'essaie pas.
  if (!ctx) { if (!navigator.userActivation?.hasBeenActive) return; ctx = new AudioContext(); }
  if (ctx.state !== 'running') { void ctx.resume(); return; }
  const c = ctx, t = c.currentTime, f = voix === 'grave' ? 178 : 262;
  const sortie = c.createGain(); sortie.gain.value = 0.32 * force; if (loin) { const pb = c.createBiquadFilter(); pb.type = 'lowpass'; pb.frequency.value = loin; const ec = c.createDelay(0.5), eg = c.createGain(); ec.delayTime.value = 0.17; eg.gain.value = 0.35; sortie.connect(pb).connect(c.destination); pb.connect(ec).connect(eg).connect(c.destination); } else sortie.connect(c.destination);
  for (const [rapport, gain, duree] of [[1, 1, 0.62], [2.42, 0.32, 0.26], [4.1, 0.12, 0.12]]) {
    const o = c.createOscillator(), g = c.createGain();
    o.frequency.setValueAtTime(f * rapport * 1.05, t); o.frequency.exponentialRampToValueAtTime(f * rapport, t + 0.05);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(gain, t + 0.002); g.gain.exponentialRampToValueAtTime(0.0001, t + duree);
    o.connect(g).connect(sortie); o.start(t); o.stop(t + duree + 0.02);
  }
  const n = c.createBuffer(1, c.sampleRate * 0.03, c.sampleRate), d = n.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 3;
  const b = c.createBufferSource(), fl = c.createBiquadFilter(), g = c.createGain();
  b.buffer = n; fl.type = 'bandpass'; fl.frequency.value = f * 5; g.gain.value = 0.5; b.connect(fl).connect(g).connect(sortie); b.start(t);
}

/** Le ronflement du courant, très bas. 0 : il s'arrête net, et c'est ce silence qu'on entend. */
let ronron: { g: GainNode } | null = null;
export function ronfler(force: number) {
  if (!ronron) { if (!force || !actif || !ctx || ctx.state !== 'running') return; const c = ctx, g = c.createGain(); g.gain.value = 0; g.connect(c.destination); for (const [f, v] of [[100, 1], [200, 0.35], [300, 0.12]]) { const o = c.createOscillator(), q = c.createGain(); o.frequency.value = f; q.gain.value = v; o.connect(q).connect(g); o.start(); } ronron = { g }; }
  ronron.g.gain.setTargetAtTime(actif && !document.hidden ? 0.035 * force : 0, ctx!.currentTime, force ? 0.25 : 0.008);
}
