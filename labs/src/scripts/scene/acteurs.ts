import {
  AnimationMixer, Box3, Color, DirectionalLight, DoubleSide, Group, LoopOnce, Mesh, MeshStandardMaterial, PerspectiveCamera,
  PlaneGeometry, PointLight, QuadraticBezierCurve3, Scene, ShaderMaterial, Texture, TextureLoader, TubeGeometry, Vector3,
  type AnimationAction, type Object3D, type WebGLRenderer,
} from 'three';
import type { GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { page, type Voix } from '../bus';
import { melange, type Vue } from './vue';

const RAD = Math.PI / 180;

/** Un objet, sa scène et sa caméra, posés n'importe où sur la toile commune. */
export class Acteur {
  scene = new Scene(); pivot = new Group();
  protected cam = new PerspectiveCamera(); protected v: Vue | null = null;
  cible: Vue | null = null;
  /** En voyage, le cadre suit les angles : tout avance ensemble. */
  vif = false;
  cle = new DirectionalLight('#fff1dc', 2.2); contre = new DirectionalLight('#7db0ff', 0.8);
  constructor(env: Texture) {
    this.scene.environment = env; this.scene.add(this.pivot, this.cle, this.contre);
    this.cle.position.set(1.4, 2.2, 1.6); this.contre.position.set(-1.8, 0.9, -1.6);
  }
  get visible() { return !!this.cible; }
  oublier() { this.v = null; this.cible = null; }
  /** Projette un point du monde en pixels d'écran. */
  ecran(p: Vector3) { const q = p.clone().project(this.cam); return { x: ((q.x + 1) / 2) * page.L, y: ((1 - q.y) / 2) * page.H }; }

  rendre(r: WebGLRenderer, dt: number, souffle: number) {
    if (!this.cible) { this.v = null; return; }
    const t = this.cible;
    // Les angles glissent ; la place à l'écran suit la page de près.
    if (this.v) { const a = this.v, k = 1 - Math.exp(-dt * 18); this.v = melange(a, t, 1 - Math.exp(-dt * 7)); this.v.x = a.x + (t.x - a.x) * k; this.v.y = a.y + (t.y - a.y) * k; this.v.s = Math.exp(Math.log(a.s) + (Math.log(t.s) - Math.log(a.s)) * (this.vif ? 1 - Math.exp(-dt * 7) : k)); }
    else this.v = { ...t };
    const v = this.v; souffle *= Math.min(1, Math.max(0, (v.d - 0.06) / 0.24));
    const temps = performance.now() / 1000;
    const az = v.az * RAD, el = v.el * RAD;
    this.pivot.rotation.set(v.rx * RAD + (Math.sin(temps * 0.62) * 1.3 * souffle + page.py * 4 * souffle) * RAD, v.ry * RAD + (Math.sin(temps * 0.44 + 1) * 2.4 * souffle + page.px * 6 * souffle) * RAD, v.rz * RAD + Math.sin(temps * 0.53) * 0.5 * souffle * RAD);
    const c = this.cam;
    const dir = new Vector3(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el));
    const tgt = new Vector3(v.tx, v.ty, v.tz);
    c.up.set(0, 1, 0); if (Math.abs(v.el) > 80) c.up.set(-Math.sin(az), 0, -Math.cos(az));
    c.position.copy(tgt).addScaledVector(dir, v.d); c.lookAt(tgt); c.rotateZ(v.roul * RAD);
    const n = Math.max(0.0015, v.d * 0.05), f = v.d + 4, pp = n / (v.d * v.s);
    const y = v.y + Math.sin(temps * 0.7) * 5 * souffle;
    c.near = n; c.far = f; c.updateMatrixWorld(true);
    c.projectionMatrix.makePerspective(-v.x * pp, (page.L - v.x) * pp, y * pp, -(page.H - y) * pp, n, f, c.coordinateSystem);
    c.projectionMatrixInverse.copy(c.projectionMatrix).invert();
    const nuit = page.ton === 'nuit' ? 1 : 0;
    this.contre.intensity += ((nuit ? 2.4 : 0.9) - this.contre.intensity) * (1 - Math.exp(-dt * 4));
    r.clearDepth(); r.render(this.scene, c);
  }
}

const mats = (o: Object3D) => { const l: MeshStandardMaterial[] = []; o.traverse((m) => { if ((m as Mesh).isMesh) l.push((m as Mesh).material as MeshStandardMaterial); }); return l; };

/** Ombre de contact calculée : un rectangle arrondi, très flou, plus deux cales. */
const ombre = () => new ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uO: { value: 0.5 } },
  vertexShader: 'varying vec2 v;void main(){v=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: `varying vec2 v;uniform float uO;
  float b(vec2 p,vec2 t,float f){vec2 q=abs(p)-t;float d=length(max(q,0.))+min(max(q.x,q.y),0.);float k=1.-smoothstep(-f,f,d);return k*k;}
  void main(){float a=b(v,vec2(.56,.07),.17)*.8;a=max(a,b(v-vec2(.40,0.),vec2(.05,.2),.06)*.75);a=max(a,b(v+vec2(.40,0.),vec2(.05,.2),.06)*.75);gl_FragColor=vec4(.07,.045,.03,a*uO);}` });

export class Nkul extends Acteur {
  private mixeur: AnimationMixer; private act = new Map<string, AnimationAction>();
  private vib = { value: new Vector3() }; private age = { grave: 9, aigu: 9 };
  private sol = new Mesh(new PlaneGeometry(2.4, 1.6), ombre());
  constructor(g: GLTF, env: Texture, ombres: boolean) {
    super(env);
    const o = g.scene;
    o.traverse((m) => {
      const x = m as Mesh; if (!x.isMesh) return;
      const lev = x.geometry.attributes.color; x.geometry.deleteAttribute('color');
      const mat = (x.material as MeshStandardMaterial).clone(); mat.vertexColors = false; mat.envMapIntensity = 1.15; x.material = mat;
      for (const t of [mat.map, mat.normalMap, mat.roughnessMap]) if (t) t.anisotropy = 8;
      x.castShadow = x.receiveShadow = ombres;
      if (lev && lev.count > 6000 && /nkul/i.test(x.name + (x.parent?.name ?? ''))) {
        x.geometry.setAttribute('aLevres', lev);
        mat.onBeforeCompile = (s) => {
          s.uniforms.uVib = this.vib;
          s.vertexShader = 'attribute vec4 aLevres;uniform vec3 uVib;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed+=normal*aLevres.r*mix(uVib.x,uVib.y,step(.5,aLevres.g));');
        };
      }
    });
    this.pivot.add(o);
    const b = new Box3().setFromObject(o);
    this.sol.rotation.x = -Math.PI / 2; this.sol.position.y = b.min.y - 0.002; this.sol.renderOrder = -1; this.pivot.add(this.sol);
    if (ombres) {
      this.cle.castShadow = true; const s = this.cle.shadow; s.mapSize.set(1024, 1024); s.bias = -0.0006; s.normalBias = 0.012; s.radius = 5;
      Object.assign(s.camera, { left: -0.8, right: 0.8, top: 0.6, bottom: -0.6, near: 0.5, far: 5 });
    }
    this.porte.position.set(-0.43, 0, 0); this.porte.rotation.y = Math.PI / 2; this.porte.renderOrder = 2;
    this.lueur.position.set(-0.36, 0.01, 0); this.pivot.add(this.porte, this.lampe, this.lueur);
    this.mixeur = new AnimationMixer(o);
    for (const c of g.animations) { const a = this.mixeur.clipAction(c); this.act.set(c.name, a); if (c.name !== 'idle') { a.setLoop(LoopOnce, 1); a.clampWhenFinished = false; } }
    this.act.get('idle')?.play(); this.mixeur.update(0);
  }
  frapper(voix: Voix) {
    const a = this.act.get(voix === 'grave' ? 'strike_low' : 'strike_high');
    if (a) { a.reset().setEffectiveWeight(1e4).play(); a.timeScale = 0.72; }
    setTimeout(() => { this.age[voix] = 0; }, 160);
  }
  /** Lumière du voyage à l'intérieur : 0 dehors, 1 dedans ; bout = l'onde qui attend à la sortie. */
  dedans = 0; bout = 0; seuil = 0;
  private lampe = new PointLight('#ffc78f', 0, 0, 1.6); private lueur = new PointLight('#2f7dff', 0, 0, 1.5);
  private porte = new Mesh(new PlaneGeometry(0.5, 0.5), new ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uT: { value: 0 }, uB: { value: 0 }, uN: { value: 0 } },
    vertexShader: 'varying vec2 q;void main(){q=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec2 q;uniform float uT,uB,uN;void main(){float d=length(q),w=fwidth(d);float a=fract(d*4.2-uT*.5);float an=smoothstep(0.,w*6.,a)*(1.-smoothstep(.34,.34+w*6.,a));
    float c=smoothstep(.16*uB+w,.16*uB-w,d);float bord=smoothstep(1.,.25,d);vec3 col=mix(vec3(.04,.42,1.),vec3(.75,.88,1.),c);float n=smoothstep(uN+w,uN-w,d)*step(.0005,uN),n2=smoothstep(uN*1.5+w,uN*1.5-w,d)*(1.-smoothstep(uN*1.25+w,uN*1.25-w,d))*step(.0005,uN);col=mix(col,vec3(.082,.067,.055),max(n,n2));gl_FragColor=vec4(col,max(max(c,an*bord)*uB,max(n,n2)));}` }));
  centre() { return this.ecran(new Vector3(0, 0.05, 0)); }
  rendre(r: WebGLRenderer, dt: number, souffle: number) {
    this.mixeur.update(dt);
    const f = (k: 'grave' | 'aigu') => { this.age[k] += dt; return Math.sin(this.age[k] * 113) * Math.exp(-this.age[k] * 6) * 0.009; };
    this.vib.value.set(f('grave'), f('aigu'), 0);
    const u = (this.sol.material as ShaderMaterial).uniforms.uO; u.value += ((page.ton === 'nuit' ? 0.9 : page.ton === 'bleu' ? 0.55 : 0.5) - u.value) * 0.1;
    const pu = (this.porte.material as ShaderMaterial).uniforms; pu.uT.value += dt; pu.uB.value = this.bout; pu.uN.value = this.seuil; this.porte.visible = this.bout > 0.01;
    this.lampe.intensity = 0.085 * this.dedans; this.lueur.intensity = 0.16 * this.bout;
    this.lampe.position.copy(this.cam.position); this.lampe.position.y -= 0.015;
    super.rendre(r, dt, souffle * (1 - this.dedans));
  }
}

const chargeur = new TextureLoader();
const ecrans = new Map<string, Promise<Texture>>();
export const ecran = (nom: string) => {
  let p = ecrans.get(nom);
  if (!p) ecrans.set(nom, (p = chargeur.loadAsync(`/ecrans/${nom}.webp`).then((t) => { t.flipY = false; t.anisotropy = 8; return t; })));
  return p;
};
/** L'écran : la capture A, la capture B, leur fondu, la lumière et des anneaux de relais. */
const matEcran = () => new ShaderMaterial({
  uniforms: { uA: { value: null }, uB: { value: null }, uFondu: { value: 0 }, uLum: { value: 1 }, uAnneaux: { value: 0 }, uT: { value: 0 }, uC: { value: new Color().setStyle('#0a6cff', '') }, uR: { value: 0.45 }, uPlein: { value: 0 }, uCP: { value: new Color().setStyle('#ff3b5c', '') } },
  vertexShader: 'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: `varying vec2 vUv;uniform sampler2D uA,uB;uniform float uFondu,uLum,uAnneaux,uT,uR,uPlein;uniform vec3 uC,uCP;
  void main(){vec3 c=mix(texture2D(uA,vUv).rgb,texture2D(uB,vUv).rgb,uFondu);
  vec2 q=(vUv-.5)*vec2(uR,1.);float d=length(q);float a=fract(d*5.5-uT*.55);float w=fwidth(d*5.5);
  float an=smoothstep(.0,w*1.5,a)*(1.-smoothstep(.2,.2+w*1.5,a))*smoothstep(.75,.1,d);
  vec3 n=mix(vec3(.02,.025,.035),uC,max(an,1.-smoothstep(.028,.032,d)));
  c=mix(c,n,uAnneaux);
  c=mix(vec3(.018,.02,.026),c,uLum);float pl=smoothstep(uPlein*1.25-.02,uPlein*1.25-.05,d);c=mix(c,uCP,uPlein>0.?pl:0.);
  gl_FragColor=vec4(c,1.);}`,
});

export type Tel = { x: number; y: number; z: number; rx: number; ry: number; rz: number; lum: number; anneaux: number; fondu: number; plein: number };
export const tel = (t: Partial<Tel>): Tel => ({ x: 0, y: 0, z: 0, rx: 0, ry: 0, rz: 0, lum: 1, anneaux: 0, fondu: 0, plein: 0, ...t });

export class Appareils extends Acteur {
  private objets: Group[] = []; private ecr: ShaderMaterial[] = [];
  private arcs: { m: Mesh; u: ShaderMaterial['uniforms'] }[] = []; private ondes: { m: Mesh; u: ShaderMaterial['uniforms'] }[] = [];
  etats: Tel[] = []; arc = [0, 0]; private mixeur?: AnimationMixer; private ouvre?: AnimationAction;
  constructor(g: GLTF, env: Texture, n: number, ratio: number, relais = false) {
    super(env);
    this.cle.color.set('#ffffff'); this.cle.intensity = 1.6;
    for (let i = 0; i < n; i++) {
      const o = i ? g.scene.clone(true) : g.scene, e = matEcran(); e.uniforms.uR.value = ratio;
      o.traverse((m) => { if (m.name === 'Ecran' && (m as Mesh).isMesh) (m as Mesh).material = e; });
      for (const m of mats(o)) if (m.isMeshStandardMaterial) m.envMapIntensity = 1.3;
      const p = new Group(); p.add(o); this.pivot.add(p); this.objets.push(p); this.ecr.push(e); this.etats.push(tel({}));
    }
    if (g.animations[0]) { this.mixeur = new AnimationMixer(g.scene); this.ouvre = this.mixeur.clipAction(g.animations[0]); this.ouvre.setLoop(LoopOnce, 1); this.ouvre.clampWhenFinished = true; this.ouvre.play(); this.ouvre.paused = true; this.ouvre.time = g.animations[0].duration; this.mixeur.update(0); }
    if (relais) for (let i = 0; i < 2; i++) {
      const u = { uP: { value: 0 }, uT: { value: 0 }, uC: { value: new Color().setStyle('#4d8dff', '') } };
      const m = new Mesh(new PlaneGeometry(0.001, 0.001), new ShaderMaterial({ transparent: true, depthWrite: false, side: DoubleSide, uniforms: u,
        vertexShader: 'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
        fragmentShader: `varying vec2 vUv;uniform float uP,uT;uniform vec3 uC;void main(){float t=vUv.x;if(t>uP)discard;float tete=exp(-(uP-t)*16.);float fin=smoothstep(1.,.96,uP);
        float tiret=smoothstep(.45,.55,abs(fract(t*22.-uT*.9)-.5)*2.);vec3 c=mix(uC,vec3(1.),tete*fin*.8);gl_FragColor=vec4(c,max(tete*fin,.25+.75*tiret));}` }));
      this.pivot.add(m); this.arcs.push({ m, u });
      const v = { uP: { value: 0 }, uC: u.uC };
      const w = new Mesh(new PlaneGeometry(0.34, 0.34), new ShaderMaterial({ transparent: true, depthWrite: false, side: DoubleSide, uniforms: v,
        vertexShader: 'varying vec2 q;void main(){q=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
        fragmentShader: `varying vec2 q;uniform float uP;uniform vec3 uC;void main(){float d=length(q),a=0.,w=fwidth(d);for(int i=0;i<3;i++){float r=uP-float(i)*.2;if(r<=0.)continue;float e=.05*(1.-r);a=max(a,smoothstep(e+w,e,abs(d-r)));}gl_FragColor=vec4(uC,a*(1.-smoothstep(.7,1.,uP)));}` }));
      this.pivot.add(w); this.ondes.push({ m: w, u: v });
    }
  }
  async montrer(i: number, a: string, b = a) { const u = this.ecr[i].uniforms; u.uA.value = await ecran(a); u.uB.value = await ecran(b); }
  couleur(h: string) { this.ecr.forEach((e) => (e.uniforms.uC.value as Color).setStyle(h, '')); }
  ouverture(p: number) { if (this.ouvre && this.mixeur) { this.ouvre.time = p * this.ouvre.getClip().duration; this.mixeur.update(0); } }
  private cleArc = '';
  rendre(r: WebGLRenderer, dt: number, souffle: number) {
    const t = performance.now() / 1000;
    this.objets.forEach((o, i) => {
      const e = this.etats[i], u = this.ecr[i].uniforms; o.visible = e.z > -5;
      o.position.set(e.x, e.y + Math.sin(t * 0.8 + i * 1.7) * 0.0022, e.z); o.rotation.set(e.rx * RAD, e.ry * RAD, e.rz * RAD);
      u.uLum.value = e.lum; u.uAnneaux.value = e.anneaux; u.uFondu.value = e.fondu; u.uPlein.value = e.plein; u.uT.value = t;
    });
    if (this.arcs.length) {
      const cle = this.etats.map((e) => `${e.x.toFixed(3)},${e.y.toFixed(3)},${e.z.toFixed(3)}`).join();
      if (cle !== this.cleArc) {
        this.cleArc = cle;
        this.arcs.forEach(({ m }, i) => {
          const a = this.etats[i], b = this.etats[i + 1], A = new Vector3(a.x, a.y + 0.086, a.z), B = new Vector3(b.x, b.y + 0.086, b.z), M = A.clone().lerp(B, 0.5); M.y += 0.075;
          m.geometry.dispose(); m.geometry = new TubeGeometry(new QuadraticBezierCurve3(A, M, B), 48, 0.0011, 6); this.ondes[i].m.position.copy(B).setZ(B.z - 0.05);
        });
      }
      this.arcs.forEach(({ u, m }, i) => { u.uP.value = this.arc[i]; u.uT.value = t; m.visible = this.arc[i] > 0.001; });
      this.ondes.forEach(({ u, m }, i) => { u.uP.value = this.eclat[i]; m.visible = this.eclat[i] > 0 && this.eclat[i] < 1; });
    }
    super.rendre(r, dt, souffle);
  }
  eclat = [0, 0];
}
