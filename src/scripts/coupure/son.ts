// Le son de la coupure, synthétisé en direct (aucun fichier à télécharger) :
// le bourdonnement du réseau, le craquement, les éclats qui tintent, et une
// note claire chaque fois que le message saute. Coupé tant qu'on ne l'active pas.

export class Son {
  private ctx: AudioContext | null = null;
  private maitre!: GainNode;
  private hum: { osc: OscillatorNode[]; gain: GainNode } | null = null;
  actif = false;

  async activer(reseau: boolean) {
    this.ctx ??= new AudioContext();
    if (this.ctx.state === 'suspended') await this.ctx.resume();
    if (!this.maitre) {
      this.maitre = this.ctx.createGain();
      const comp = this.ctx.createDynamicsCompressor();
      this.maitre.connect(comp);
      comp.connect(this.ctx.destination);
    }
    this.maitre.gain.setTargetAtTime(0.9, this.ctx.currentTime, 0.1);
    this.actif = true;
    if (reseau) this.bourdonner();
  }

  couper() {
    if (!this.ctx) return;
    this.maitre.gain.setTargetAtTime(0, this.ctx.currentTime, 0.08);
    this.actif = false;
  }

  /** Le réseau qui vit : un bourdonnement électrique, bas et doux. */
  bourdonner() {
    if (!this.ctx || this.hum) return;
    const c = this.ctx;
    const gain = c.createGain();
    gain.gain.value = 0;
    const filtre = c.createBiquadFilter();
    filtre.type = 'lowpass';
    filtre.frequency.value = 420;
    const osc = [55, 110.4, 165.2].map((f, i) => {
      const o = c.createOscillator();
      o.type = i ? 'sine' : 'sawtooth';
      o.frequency.value = f;
      const g = c.createGain();
      g.gain.value = i ? 0.25 : 0.5;
      o.connect(g).connect(filtre);
      o.start();
      return o;
    });
    filtre.connect(gain).connect(this.maitre);
    gain.gain.setTargetAtTime(0.05, c.currentTime, 0.4);
    this.hum = { osc, gain };
  }

  /** La coupure : le bourdonnement s'effondre, la vitre craque. */
  casser() {
    if (!this.ctx || !this.actif) return;
    const c = this.ctx;
    const t = c.currentTime;
    if (this.hum) {
      for (const o of this.hum.osc) o.frequency.exponentialRampToValueAtTime(o.frequency.value * 0.3, t + 0.7);
      this.hum.gain.gain.setTargetAtTime(0, t + 0.1, 0.18);
      const h = this.hum;
      this.hum = null;
      setTimeout(() => h.osc.forEach((o) => o.stop()), 2000);
    }
    // Le craquement : un bruit bref, filtré haut.
    this.bruit(t + 0.02, 0.32, 2600, 0.7, 0.9);
    this.bruit(t + 0.05, 0.12, 6000, 2, 0.5);
    // Le choc sourd.
    const o = c.createOscillator();
    const g = c.createGain();
    o.frequency.setValueAtTime(90, t);
    o.frequency.exponentialRampToValueAtTime(32, t + 0.5);
    g.gain.setValueAtTime(0.6, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.6);
    o.connect(g).connect(this.maitre);
    o.start(t);
    o.stop(t + 0.7);
    // Les éclats qui tintent en tombant.
    for (let i = 0; i < 26; i++) this.tinter(t + 0.35 + Math.pow(Math.random(), 1.6) * 1.9, 0.05 + Math.random() * 0.1);
  }

  /** Le message saute : une note claire, comme une goutte. */
  saut() {
    if (!this.ctx || !this.actif) return;
    const c = this.ctx;
    const t = c.currentTime;
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = 'sine';
    const f = [1318.5, 1568, 1760, 2093][Math.floor(Math.random() * 4)];
    o.frequency.setValueAtTime(f * 0.85, t);
    o.frequency.exponentialRampToValueAtTime(f, t + 0.03);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.12, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.5);
    o.connect(g).connect(this.maitre);
    o.start(t);
    o.stop(t + 0.55);
  }

  private tinter(t: number, force: number) {
    const c = this.ctx!;
    const o = c.createOscillator();
    const g = c.createGain();
    const p = c.createStereoPanner();
    o.type = 'triangle';
    o.frequency.value = 2400 + Math.random() * 4200;
    p.pan.value = Math.random() * 1.6 - 0.8;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(force, t + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.08 + Math.random() * 0.25);
    o.connect(g).connect(p).connect(this.maitre);
    o.start(t);
    o.stop(t + 0.4);
  }

  private bruit(t: number, duree: number, freq: number, q: number, force: number) {
    const c = this.ctx!;
    const n = Math.floor(c.sampleRate * duree);
    const tampon = c.createBuffer(1, n, c.sampleRate);
    const d = tampon.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 3);
    const s = c.createBufferSource();
    s.buffer = tampon;
    const f = c.createBiquadFilter();
    f.type = 'bandpass';
    f.frequency.value = freq;
    f.Q.value = q;
    const g = c.createGain();
    g.gain.value = force;
    s.connect(f).connect(g).connect(this.maitre);
    s.start(t);
  }
}
