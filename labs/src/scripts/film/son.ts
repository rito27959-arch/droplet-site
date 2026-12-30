// La bande son, entièrement synthétisée : aucun fichier. Le même code joue en direct et calcule la piste de la vidéo, donc le son est calé par construction.
// Deux sortes de gestes : des nappes que l'on règle en continu d'après s, et des coups lancés quand s franchit un instant.
import { S } from './reglages';
import { doux, part } from './scene';
type C = BaseAudioContext;
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

export function creerBande(c: C, sortie: AudioNode) {
  let g0 = 9; const al = () => (g0 = (g0 * 16807) % 2147483647) / 2147483647, sr = c.sampleRate;
  const tampon = (d: number, f: (i: number, n: number) => number, voies = 1) => { const n = Math.round(d * sr), b = c.createBuffer(voies, n, sr); for (let v = 0; v < voies; v++) { const x = b.getChannelData(v); for (let i = 0; i < n; i++) x[i] = f(i, n); } return b; };
  const G = (v: number, vers: AudioNode) => { const g = c.createGain(); g.gain.value = v; g.connect(vers); return g; }, F = (type: BiquadFilterType, f: number, q: number, vers: AudioNode) => { const b = c.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; b.connect(vers); return b; };
  // Sortie : un limiteur doux. Une seule pièce résonne, la véranda ; dans le bois, une résonance courte et sourde.
  const lim = c.createDynamicsCompressor(); lim.threshold.value = -12; lim.ratio.value = 12; lim.attack.value = 0.003; lim.release.value = 0.18; const maitre = G(1.05, lim); lim.connect(sortie);
  const salle = c.createConvolver(); salle.buffer = tampon(2.4, (i, n) => (al() * 2 - 1) * (1 - i / n) ** 3.2 * Math.exp((-i / sr) * 2.1), 2); const rs = G(0.32, maitre); salle.connect(rs); const coffre = c.createConvolver(); coffre.buffer = tampon(0.5, (i, n) => (al() * 2 - 1) * (1 - i / n) ** 4 * (0.6 + 0.4 * Math.sin((i / sr) * 6.2832 * 96)), 2); const cf = G(0.9, F('lowpass', 520, 0.8, maitre)); coffre.connect(cf);
  const bruit = tampon(4, () => al() * 2 - 1), boucle = (vers: AudioNode, v = 1) => { const s = c.createBufferSource(); s.buffer = bruit; s.loop = true; s.playbackRate.value = v; s.connect(vers); s.start(); return s; }, osc = (f: number, vers: AudioNode, type: OscillatorType = 'sine') => { const o = c.createOscillator(); o.type = type; o.frequency.value = f; o.connect(vers); o.start(); return o; };
  // ── Dehors : la nuit et la ville, derrière un filtre qui se ferme quand on entre dans le bois ──
  const mur = F('lowpass', 16000, 0.6, maitre), dehors = G(1, mur), vent = G(0.05, F('lowpass', 420, 0.3, dehors)); boucle(vent, 0.7); const villeG = G(0.03, F('bandpass', 210, 0.5, dehors)); boucle(villeG, 0.43);
  const gril = tampon(3.2, (i) => { const t = i / sr; let y = 0; for (const [f, p, d, a] of [[4350, 0.62, 0.05, 1], [4820, 0.81, 0.11, 0.55], [3900, 1.07, 0.4, 0.4]]) { const u = ((t + d) % (3.2 / Math.round(3.2 / p))), q = u < 0.24 ? Math.sin(Math.PI * (u / 0.24)) * (0.5 + 0.5 * Math.sin(u * 6.2832 * 38)) : 0; y += a * q * Math.sin(6.2832 * f * t); } return y * 0.3; }), grG = G(0.02, dehors), gs = c.createBufferSource(); gs.buffer = gril; gs.loop = true; gs.connect(grG); gs.start();
  // ── Dedans : le bois gronde, très bas ──
  const boisG = G(0, maitre); for (const [f, v] of [[61, 0.6], [89, 0.5], [90.3, 0.35], [178, 0.12]]) osc(f, G(v, boisG)); boucle(G(0.35, F('lowpass', 170, 1.2, boisG)), 0.5);
  // ── Le souffle de la caméra ──
  const souG = G(0, maitre), souF = F('bandpass', 500, 0.8, souG); boucle(souF, 1.1);
  // ── La nuit d'après : une quinte très basse qui respire, comme un tambour qu'on n'entend plus ──
  const apresG = G(0, maitre), souffleG = G(1, apresG), lfo = c.createOscillator(), lfoG = G(0.35, souffleG.gain); lfo.frequency.value = 0.09; lfo.connect(lfoG); lfo.start(); for (const [f, v] of [[73.4, 0.6], [110, 0.42], [110.4, 0.3], [146.8, 0.16], [220.5, 0.06]]) osc(f, G(v, souffleG));
  // ── Le courant : cent hertz et ses harmoniques. Son absence s'entendra. ──
  const couG = G(0, dehors); for (const [f, v] of [[100, 1], [200, 0.42], [300, 0.2], [500, 0.07]]) osc(f, G(v, couG)); boucle(G(0.05, F('highpass', 3000, 0.5, couG)));
  // ── La mèche ──
  const mechG = G(0, maitre); boucle(G(0.5, F('bandpass', 900, 0.6, mechG)), 0.6); const cr = tampon(3.7, (i) => 0 * i), cx = cr.getChannelData(0); for (let k = 0; k < 34; k++) { const p = Math.floor(al() * (cx.length - 900)), a = al() ** 2.2; for (let i = 0; i < 420; i++) cx[p + i] += (al() * 2 - 1) * a * Math.exp(-i / 38); } const cs = c.createBufferSource(); cs.buffer = cr; cs.loop = true; cs.connect(G(1.3, F('highpass', 1100, 0.4, mechG))); cs.start();

  const env = (g: AudioParam, w: number, v: number, a: number, d: number) => { g.setValueAtTime(0, w); g.linearRampToValueAtTime(v, w + a); g.exponentialRampToValueAtTime(0.0001, w + a + d); };
  /** Le nkul : une lèvre de bois épaisse. Partiels non harmoniques, choc sec de la mailloche, corps creux qui répond. */
  function nkul(w: number, aigu: boolean, force: number, vers: AudioNode, clair = 1) {
    const f0 = aigu ? 262 : 178; for (const [r, v, d] of [[1, 1, aigu ? 0.42 : 0.62], [1.503, 0.22, 0.3], [2.42, 0.34 * clair, 0.22], [3.31, 0.14 * clair, 0.13], [4.86, 0.10 * clair, 0.07]]) { const o = c.createOscillator(), g = c.createGain(); o.frequency.setValueAtTime(f0 * r * 1.06, w); o.frequency.exponentialRampToValueAtTime(f0 * r, w + 0.035); env(g.gain, w, v * force * 0.42, 0.0016, d); o.connect(g).connect(vers); o.start(w); o.stop(w + d + 0.1); }
    const s = c.createBufferSource(), g = c.createGain(), b = F('bandpass', f0 * 7, 0.7, g); s.buffer = bruit; env(g.gain, w, force * 0.55 * clair, 0.0008, 0.028); s.connect(b); g.connect(vers); s.start(w, al() * 3, 0.1);
    const o = c.createOscillator(), h = c.createGain(); o.frequency.setValueAtTime(f0 * 0.62, w); o.frequency.exponentialRampToValueAtTime(f0 * 0.36, w + 0.16); env(h.gain, w, force * 0.5, 0.004, 0.24); o.connect(h).connect(vers); o.start(w); o.stop(w + 0.4);
  }
  const claque = (w: number, f: number, v: number, d: number, vers: AudioNode) => { const s = c.createBufferSource(), g = c.createGain(), b = F('bandpass', f, 1.4, g); s.buffer = bruit; env(g.gain, w, v, 0.0006, d); s.connect(b); g.connect(vers); s.start(w, al() * 3, d + 0.1); };
  const balaye = (w: number, a: number, b: number, d: number, v: number) => { const s = c.createBufferSource(), g = c.createGain(), q = F('bandpass', a, 1.1, g); s.buffer = bruit; q.frequency.setValueAtTime(a, w); q.frequency.exponentialRampToValueAtTime(b, w + d); g.gain.setValueAtTime(0, w); g.gain.linearRampToValueAtTime(v, w + d * 0.75); g.gain.linearRampToValueAtTime(0, w + d); s.connect(q); g.connect(maitre); s.start(w, al(), d + 0.05); };
  const grand = (w: number) => { const b = G(1, maitre); b.connect(salle); nkul(w, false, 1, b); const o = c.createOscillator(), h = c.createGain(); o.frequency.setValueAtTime(74, w); o.frequency.exponentialRampToValueAtTime(41, w + 0.5); env(h.gain, w, 0.5, 0.006, 0.9); o.connect(h).connect(maitre); o.start(w); o.stop(w + 1); };
  const sourd = (w: number, i: number) => { const f = F('lowpass', 620, 0.9, maitre), e = G(0.55, coffre), b = G(0.95, f); b.connect(e); nkul(w, i === 1, 0.8, b, 0.4); };
  const loin = (w: number, i: number) => { const f = F('lowpass', [2400, 1700, 1200, 850, 600][i], 0.5, G(0.42 * 0.8 ** i, maitre)), e = c.createDelay(0.6), eg = G(0.3, maitre), sl = G(0.5 + 0.12 * i, salle), b = G(1, f); e.delayTime.value = 0.19 + 0.03 * i; f.connect(e); e.connect(eg); f.connect(sl); nkul(w, i % 2 === 1, 0.8, b, 0.7); };
  const relais = (w: number, i: number) => { claque(w, 1500 + i * 260, 0.16 + 0.035 * i, 0.02, dehors); claque(w + 0.012, 330, 0.10 + 0.02 * i, 0.05, dehors); };
  const chute = (w: number) => { const b = G(1, maitre); b.connect(salle); claque(w, 1900, 0.7, 0.018, b); claque(w + 0.016, 760, 0.55, 0.05, b); const o = c.createOscillator(), h = c.createGain(); o.frequency.setValueAtTime(100, w); o.frequency.exponentialRampToValueAtTime(28, w + 0.7); env(h.gain, w, 0.42, 0.004, 0.75); o.connect(h).connect(maitre); o.start(w); o.stop(w + 0.9); };
  // La suite : un message reçu, les blocs qui passent, un moteur au loin, la question, la porte.
  const note = (w: number, f: number, v: number, d: number, vv: AudioNode) => { const o = c.createOscillator(), g = c.createGain(); o.type = 'sine'; o.frequency.value = f; env(g.gain, w, v, 0.004, d); o.connect(g).connect(vv); o.start(w); o.stop(w + d + 0.1); }, tic = (w: number, k: number) => { const b = G(1, maitre); b.connect(salle); note(w, 720 + 60 * (k % 5), 0.10, 0.07, b); claque(w, 2600, 0.07, 0.01, b); }, recu = (w: number) => { const b = G(1, maitre); b.connect(salle); note(w, 587, 0.2, 0.22, b); note(w + 0.09, 880, 0.18, 0.4, b); };
  const coups: { s: number; f: (w: number) => void }[] = [
    { s: 0.9, f: (w) => balaye(w, 260, 700, 0.35, 0.03) }, { s: S.contact - 0.14, f: (w) => balaye(w, 500, 2400, 0.14, 0.12) }, { s: S.contact, f: grand },
    ...S.battements.map((s, i) => ({ s, f: (w: number) => sourd(w, i) })), ...[0, 1, 2, 3, 4].map((i) => ({ s: S.message[0] + 0.15 + i * 0.3, f: (w: number) => loin(w, i) })),
    { s: S.coupe, f: (w) => { relais(w, 0); relais(w + 0.13, 1); } }, ...[4, 3, 2, 1, 0].map((h, k) => ({ s: S.collines + k * S.ecart, f: (w: number) => relais(w, 4 - h) })), { s: S.maison, f: chute }, { s: 13.9, f: (w) => loin(w, 3) }, { s: 14.4, f: (w) => loin(w, 4) }, { s: 16.75, f: (w) => claque(w, 1700, 0.14, 0.02, maitre) }, { s: 17.45, f: recu }, { s: 17.92, f: recu }, ...Array.from({ length: 12 }, (_, i) => ({ s: 18.95 + i * 0.12, f: (w: number) => tic(w, i) })), { s: 20.5, f: recu }, { s: 26.2, f: (w) => claque(w, 420, 0.4, 0.05, maitre) }, { s: 29.2, f: (w) => note(w, 494, 0.16, 0.5, maitre) }, ...[15.6, 21.7, 24.7, 28.2].map((s, i) => ({ s, f: (w: number) => { loin(w, 1 + (i % 2)); loin(w + 0.34, 3); } })), { s: 31.2, f: (w) => { loin(w, 0); loin(w + 0.42, 1); } }, { s: 38.5, f: (w) => { loin(w, 1); loin(w + 0.3, 3); } }];
  const vers = (p: AudioParam, v: number, w: number, k = 0.03) => p.setTargetAtTime(v, w, k);
  /** Règle tout pour s, à l'instant audio w ; lance les coups franchis depuis s0, en avant seulement. allure : vitesse de l'image, 0 à 1. */
  return { regler(s: number, s0: number, allure: number, w: number) {
    const bois = doux(part(s, 2.55, 3.15)) * (1 - doux(part(s, 5.95, 6.55))), ouvre = doux(part(s, 5.9, 6.7)), prise = doux(part(s, 0.95, 1.32)) * (1 - doux(part(s, 1.42, 2.2))), nuit = s < S.maison ? 0 : 1, silence = nuit * (1 - doux(part(s, S.maison + 0.7, S.maison + 2.6)));
    vers(mur.frequency, 16000 * (260 / 16000) ** bois, w, 0.05); vers(dehors.gain, mix(1, 0.12, Math.max(prise * 0.75, silence)), w, silence > 0.9 ? 0.01 : 0.06); vers(vent.gain, 0.05 + 0.03 * ouvre, w); vers(villeG.gain, (0.03 + 0.05 * ouvre) * (1 - 0.9 * nuit), w); vers(grG.gain, 0.02 + 0.012 * ouvre, w);
    vers(boisG.gain, 0.075 * bois, w, 0.05); vers(souG.gain, 0.26 * allure ** 1.4, w); vers(souF.frequency, 240 + 1500 * allure * (1 - 0.6 * bois), w);
    const c0 = s - S.coupe, hoq = c0 < 0 ? 1 : c0 < 0.05 ? 0.3 : c0 < 0.13 ? 1.3 : c0 < 0.19 ? 0.4 : 0.85; vers(couG.gain, nuit ? 0 : 0.05 * doux(part(s, 6.2, 7.4)) * hoq, w, nuit ? 0.004 : 0.015); vers(mechG.gain, nuit * 0.10 * doux(part(s, S.maison + 0.35, 14)), w, 0.08);
    if (s > s0) for (const k of coups) if (k.s > s0 && k.s <= s) k.f(w);
    vers(apresG.gain, 0.055 * doux(part(s, 14.5, 17)) * (1 - 0.35 * doux(part(s, 40, 42))), w, 0.2);
    if (s > 15.5) { vers(vent.gain, 0.10, w); vers(grG.gain, 0.05, w); vers(dehors.gain, mix(1.5, 0.7, doux(part(s, 25, 27)) * (1 - doux(part(s, 39.5, 41)))), w, 0.1); const d = doux(part(s, 30, 32)) * (1 - doux(part(s, 38.6, 40.5))); vers(mechG.gain, 0.16 * (1 - 0.55 * doux(part(s, 16, 18))) + 0.05 * d, w, 0.1); }
  }, coup: (i: number, force: number, f: number) => { const w = c.currentTime + 0.005; if (!f) { const b = G(force, maitre); b.connect(salle); nkul(w, i === 1, 0.9, b); } else { const q = F('lowpass', f, 0.5, G(force, maitre)), sl = G(0.7, salle), b = G(1, q); q.connect(sl); nkul(w, i === 1, 0.8, b, 0.7); } }, volume: (v: number, w: number) => vers(maitre.gain, v * 1.05, w, 0.08) };
}
