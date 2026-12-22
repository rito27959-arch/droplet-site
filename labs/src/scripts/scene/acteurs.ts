import {
  AdditiveBlending, AnimationMixer, Box3, BufferAttribute, BufferGeometry, CanvasTexture, Color, DirectionalLight, DoubleSide, Group, LoopOnce, Mesh, MeshStandardMaterial, PerspectiveCamera,
  PlaneGeometry, PointLight, Points, QuadraticBezierCurve3, Scene, ShaderMaterial, Texture, TextureLoader, TubeGeometry, Vector3, Vector4,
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
  vif = false; jourContre = 0.9;
  cle = new DirectionalLight('#fff1dc', 2.2); contre = new DirectionalLight('#7db0ff', 0.8);
  constructor(env: Texture) {
    this.scene.environment = env; this.scene.add(this.pivot, this.cle, this.contre);
    this.cle.position.set(1.4, 2.2, 1.6); this.contre.position.set(-1.8, 0.9, -1.6);
  }
  get visible() { return !!this.cible; }
  oublier() { this.v = null; this.cible = null; }
  /** Projette un point du monde en pixels d'écran. */
  ecran(p: Vector3) { const q = p.clone().project(this.cam); return { x: ((q.x + 1) / 2) * page.L, y: ((1 - q.y) / 2) * page.H, devant: q.z < 1 }; }

  rendre(r: WebGLRenderer, dt: number, souffle: number) {
    if (!this.cible) { this.v = null; return; }
    const t = this.cible;
    // Les angles glissent ; la place à l'écran suit la page de près.
    // En voyage, tout suit la page ensemble ; ailleurs, l'objet glisse d'une pose à l'autre.
    if (this.v) { const a = this.v, k = 1 - Math.exp(-dt * (this.vif ? 30 : 18)); this.v = melange(a, t, 1 - Math.exp(-dt * (this.vif ? 30 : 7))); this.v.x = a.x + (t.x - a.x) * k; this.v.y = a.y + (t.y - a.y) * k; this.v.s = Math.exp(Math.log(a.s) + (Math.log(t.s) - Math.log(a.s)) * k); }
    else this.v = { ...t };
    const v = this.v; souffle *= Math.min(1, Math.max(0, (v.d - 0.06) / 0.24));
    const temps = performance.now() / 1000;
    const az = v.az * RAD, el = v.el * RAD;
    this.pivot.rotation.set(v.rx * RAD + (Math.sin(temps * 0.62) * 1.3 * souffle + page.py * 4 * souffle) * RAD, v.ry * RAD + (Math.sin(temps * 0.44 + 1) * 2.4 * souffle + page.px * 6 * souffle) * RAD, v.rz * RAD + Math.sin(temps * 0.53) * 0.5 * souffle * RAD);
    // Il respire autour du point regardé : le sujet ne dérive pas dans le cadre.
    this.pivot.position.set(0, 0, 0); if (v.d < 1) { const g = new Vector3(v.tx, v.ty, v.tz); this.pivot.position.copy(g).sub(g.clone().applyEuler(this.pivot.rotation)); }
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
    this.contre.intensity += ((nuit ? 3.2 : this.jourContre) - this.contre.intensity) * (1 - Math.exp(-dt * 4));
    r.clearDepth(); r.render(this.scene, c);
  }
}

const mats = (o: Object3D) => { const l: MeshStandardMaterial[] = []; o.traverse((m) => { if ((m as Mesh).isMesh) l.push((m as Mesh).material as MeshStandardMaterial); }); return l; };

/** Ombre de contact calculée : un rectangle arrondi, très flou, plus deux cales. */
const ombre = () => new ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uO: { value: 0.5 } },
  vertexShader: 'varying vec2 v;void main(){v=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: `varying vec2 v;uniform float uO;
  float b(vec2 p,vec2 t,float f){vec2 q=abs(p)-t;float d=length(max(q,0.))+min(max(q.x,q.y),0.);float k=1.-smoothstep(-f,f,d);return k*k;}
  void main(){float a=b(v,vec2(.56,.07),.17)*.8;vec2 w=v-vec2(.03,-.02);a=max(a,b(w-vec2(.40,0.),vec2(.045,.22),.035)*1.25);a=max(a,b(w+vec2(.40,0.),vec2(.045,.22),.035)*1.25);a=min(a,1.);gl_FragColor=vec4(.07,.045,.03,a*uO);}` });

export class Nkul extends Acteur {
  private mixeur: AnimationMixer; private act = new Map<string, AnimationAction>();
  private tunnel = { uDedans: { value: 0 }, uTemps: { value: 0 }, uOndes: { value: new Vector4() } };
  private vib = { value: new Vector3() }; private age = { grave: 9, aigu: 9 };
  private sol = new Mesh(new PlaneGeometry(2.4, 1.6), ombre());
  constructor(g: GLTF, env: Texture, ombres: boolean) {
    super(env);
    const o = g.scene;
    o.traverse((m) => {
      const x = m as Mesh; if (!x.isMesh) return;
      const lev = x.geometry.attributes.color; x.geometry.deleteAttribute('color');
      const mat = (x.material as MeshStandardMaterial).clone(); mat.vertexColors = false; mat.envMapIntensity = 0.62; x.material = mat;
      for (const t of [mat.map, mat.normalMap, mat.roughnessMap]) if (t) t.anisotropy = 8;
      x.castShadow = x.receiveShadow = ombres;
      if (lev && lev.count > 6000 && /nkul/i.test(x.name + (x.parent?.name ?? ''))) {
        x.geometry.setAttribute('aLevres', lev);
        mat.onBeforeCompile = (s) => {
          s.uniforms.uVib = this.vib; Object.assign(s.uniforms, this.tunnel);
          s.vertexShader = 'attribute vec4 aLevres;uniform vec3 uVib;varying vec3 vLieu;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed+=normal*aLevres.r*mix(uVib.x,uVib.y,step(.5,aLevres.g));vLieu=(modelMatrix*vec4(transformed,1.)).xyz;');
          // Dans la caisse : le jour qui tombe de la fente, et l'onde qui court sur les fibres.
          s.fragmentShader = `varying vec3 vLieu;uniform float uDedans,uTemps;uniform vec4 uOndes;
          float hT(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
          float nT(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hT(i),hT(i+vec2(1.,0.)),f.x),mix(hT(i+vec2(0.,1.)),hT(i+vec2(1.,1.)),f.x),f.y);}
          // Le fil du bois dans la caisse, et les coups d'outil qui l'ont creusée.
          float filT(vec3 v,out float gouge){float th=atan(v.z,-v.y);vec2 u=vec2(v.x,th);float dev=nT(u*vec2(5.,2.5))*.5;
            float a=nT(vec2(u.x*7.,(u.y+dev)*46.)),b=nT(vec2(u.x*16.,(u.y+dev)*118.)),c=nT(vec2(u.x*2.2,(u.y+dev)*13.));
            float g1=nT(vec2(u.x*11.,u.y*6.)),g2=nT(vec2(u.x*26.+3.,u.y*13.));gouge=smoothstep(.15,.85,g1*.7+g2*.3);
            return a*.45+b*.3+c*.25;}\n` + s.fragmentShader.replace('#include <opaque_fragment>', `
          float pres=smoothstep(.55,.25,length(vLieu-cameraPosition));
          if(pres>.0&&length(vLieu.yz)>.145){float g0;float f0=filT(vLieu*vec3(1.4,1.,1.),g0);outgoingLight*=mix(1.,mix(.62,1.26,f0),pres);}
          if(uDedans>.001){
            float gouge;float fil=filT(vLieu,gouge);float r=length(vLieu.yz);float dans=smoothstep(.17,.135,r)*uDedans;
            vec3 bois=mix(vec3(.085,.034,.014),vec3(.46,.235,.105),smoothstep(.22,.78,fil))*(.55+.75*gouge);bois=mix(bois,bois*(.4+diffuseColor.rgb*3.),.35);
            float sol=smoothstep(.02,-.09,vLieu.y);float bande=exp(-pow(vLieu.z/.030,2.))*sol+exp(-pow(vLieu.z/.085,2.))*.30*sol;
            float coupe=.55+.45*sin(vLieu.x*23.+sin(vLieu.x*9.)*2.);float levre=smoothstep(.03,.12,vLieu.y)*exp(-pow(vLieu.z/.05,2.));
            vec3 chaud=vec3(1.,.70,.40)*(bande*2.6*coupe+levre*1.0+.22+.14*smoothstep(.12,-.12,vLieu.y));
            float o=0.;for(int i=0;i<3;i++){float e=vLieu.x-uOndes[i];o+=exp(-e*e*1500.)*1.5+.55*exp(-e*e*160.)*step(0.,e)+.16*exp(-e*e*40.);}
            vec3 froid=vec3(.02,.30,1.)*(o*2.3+uOndes.w*exp((-.43-vLieu.x)*6.)*2.6);
            float prof=.25+.75*smoothstep(.60,.06,abs(vLieu.x-cameraPosition.x));
            outgoingLight=mix(outgoingLight,bois*(chaud*prof*(1.-uOndes.w*.45)+froid*1.7)+vec3(.004,.09,.36)*o*.20*(.3+fil),dans);
          }
          #include <opaque_fragment>`);
        };
      }
    });
    // Lumière principale rasante, contre-jour chaud, et presque pas de remplissage.
    this.cle.position.set(-1.9, 1.15, 1.05); this.cle.intensity = 5.2; this.cle.color.set('#ffe2bd'); this.contre.position.set(1.7, 1.5, -1.7); this.contre.color.set('#cfe0ff'); this.jourContre = 3.4;
    this.pivot.add(o);
    const b = new Box3().setFromObject(o);
    this.sol.rotation.x = -Math.PI / 2; this.sol.position.y = b.min.y - 0.002; this.sol.renderOrder = -1; this.pivot.add(this.sol);
    if (ombres) {
      this.cle.castShadow = true; const s = this.cle.shadow; s.mapSize.set(1024, 1024); s.bias = -0.0006; s.normalBias = 0.012; s.radius = 5;
      Object.assign(s.camera, { left: -0.8, right: 0.8, top: 0.6, bottom: -0.6, near: 0.5, far: 5 });
    }
    this.porte.position.set(-0.43, 0, 0); this.porte.rotation.y = Math.PI / 2; this.porte.renderOrder = 2;
    this.lueur.position.set(-0.36, 0.01, 0); this.pivot.add(this.porte, this.lampe, this.lueur);
    // Les rayons : des nappes de lumière qui descendent de la fente, et la poussière qui y danse.
    for (let i = 0; i < 9; i++) {
      const m = new Mesh(new PlaneGeometry(0.24, 0.30), new ShaderMaterial({ transparent: true, depthWrite: false, side: DoubleSide, blending: AdditiveBlending, premultipliedAlpha: true, uniforms: { uT: { value: 0 }, uA: { value: 0 } },
        vertexShader: 'varying vec2 q;void main(){q=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
        fragmentShader: `varying vec2 q;uniform float uT,uA;void main(){float l=mix(.10,.30,1.-q.y);float r=smoothstep(l,l*.25,abs(q.x-.5));float s=.55+.45*sin(q.x*46.+uT*.5+sin(q.y*4.+uT*.3)*1.2)*sin(q.x*17.-uT*.3);
        float v=smoothstep(0.,.22,q.y)*smoothstep(1.,.86,q.y);gl_FragColor=vec4(vec3(1.,.70,.40)*r*s*v*.13*uA,0.);}` }));
      m.position.set(0.32 - i * 0.082, 0, 0); m.rotation.y = Math.PI / 2; m.renderOrder = 3; this.rais.push(m); this.pivot.add(m);
    }
    const ng = 420, gg = new BufferGeometry(), gp = new Float32Array(ng * 3); for (let i = 0; i < ng; i++) gp.set([Math.random() * 0.85 - 0.43, Math.random() * 0.26 - 0.13, (Math.random() - 0.5) * 0.18], i * 3);
    gg.setAttribute('position', new BufferAttribute(gp, 3));
    this.grains = new Points(gg, new ShaderMaterial({ transparent: true, depthWrite: false, blending: AdditiveBlending, premultipliedAlpha: true, uniforms: { uT: { value: 0 }, uA: { value: 0 }, uPx: { value: 1 } },
      vertexShader: 'uniform float uT,uPx;varying float vL;void main(){vec3 p=position;float k=position.x*91.+position.z*300.;p+=vec3(sin(uT*.21+k),sin(uT*.17+k*1.3),cos(uT*.19+k*.7))*.014;vL=exp(-pow(p.z/(.02+.05*smoothstep(.13,-.13,p.y)),2.));vec4 m=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*m;gl_PointSize=min(7.*uPx,(.55+fract(k)*.7)*uPx/-m.z);}',
      fragmentShader: 'uniform float uA;varying float vL;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(vec3(1.,.80,.55)*smoothstep(.5,.05,d)*vL*uA*.9,0.);}' }));
    this.grains.frustumCulled = false; this.grains.renderOrder = 4; this.pivot.add(this.grains);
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
  /** 1 : éclairé ; 0 : seul le contre-jour reste. */ jour = 1; dedans = 0; bout = 0; seuil = 0; private rais: Mesh[] = []; private grains?: Points;
  private lampe = new PointLight('#ffc78f', 0, 0, 1.6); private lueur = new PointLight('#2f7dff', 0, 0, 1.5);
  private porte = new Mesh(new PlaneGeometry(0.5, 0.5), new ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uT: { value: 0 }, uB: { value: 0 }, uN: { value: 0 } },
    vertexShader: 'varying vec2 q;void main(){q=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    // Une lumière, pas une cible : cœur blanc bleuté, bord bleu, aucun contour.
    fragmentShader: `varying vec2 q;uniform float uT,uB,uN;void main(){float d=length(q);float c=exp(-d*d*18.*(1.-.6*uB)),h=exp(-d*d*4.5);float b=uB*(.92+.08*sin(uT*2.));
    vec3 col=mix(vec3(.04,.42,1.),vec3(.93,.965,1.),smoothstep(.12,.75,c));float a=clamp(max(c*1.25,h*.55)*b*smoothstep(.52,.2,d),0.,1.);
    float n=clamp(uN*2.2-d*.35,0.,1.);gl_FragColor=vec4(mix(col,vec3(.955,.965,.975),n),max(a,n));}` }));
  /** L'axe du tambour à l'écran, pour porter son ombre sur le mur. */
  axe() { const m = this.pivot.matrixWorld, f = (x: number) => this.ecran(new Vector3(x, -0.02, 0).applyMatrix4(m)); return { a: f(-0.6), b: f(0.6) }; }
  centre() { return this.ecran(new Vector3(0, 0.05, 0)); }
  rendre(r: WebGLRenderer, dt: number, souffle: number) {
    this.mixeur.update(dt);
    this.cle.intensity = 5.2 * this.jour; this.scene.environmentIntensity = 0.12 + 0.88 * this.jour;
    const f = (k: 'grave' | 'aigu') => { this.age[k] += dt; return Math.sin(this.age[k] * 113) * Math.exp(-this.age[k] * 6) * 0.009; };
    this.vib.value.set(f('grave'), f('aigu'), 0);
    const u = (this.sol.material as ShaderMaterial).uniforms.uO; u.value += ((page.ton === 'nuit' ? 0.9 : page.ton === 'bleu' ? 0.55 : 0.5) - u.value) * 0.1;
    const pu = (this.porte.material as ShaderMaterial).uniforms; pu.uT.value += dt; pu.uB.value = this.bout; pu.uN.value = this.seuil; this.porte.visible = this.bout > 0.01;
    this.lampe.intensity = 0.05 * this.dedans; this.lueur.intensity = 0.12 * this.bout;
    const tu = this.tunnel; tu.uDedans.value = this.dedans; tu.uTemps.value += dt; const x = (k: number) => -0.45 + (((tu.uTemps.value * 0.34 + k) % 1) * 1.05);
    tu.uOndes.value.set(x(0), x(0.33), x(0.67), this.bout);
    this.rais.forEach((m, i) => { const w = m.material as ShaderMaterial; m.visible = this.dedans > 0.05; w.uniforms.uT.value = tu.uTemps.value + i * 3; w.uniforms.uA.value = this.dedans; });
    if (this.grains) { this.grains.visible = this.dedans > 0.05; const w = (this.grains.material as ShaderMaterial).uniforms; w.uT.value = tu.uTemps.value; w.uA.value = this.dedans; w.uPx.value = page.H * 0.0016; }
    this.lampe.position.copy(this.cam.position); this.lampe.position.y -= 0.015;
    super.rendre(r, dt, souffle * (1 - this.dedans));
  }
}

const chargeur = new TextureLoader();
const ecrans = new Map<string, Promise<Texture>>(); const prets = new Map<string, Texture>();
export const ecran = (nom: string) => {
  let p = ecrans.get(nom);
  if (!p) ecrans.set(nom, (p = chargeur.loadAsync(`/ecrans/${nom}.webp`).then((t) => { t.flipY = false; t.anisotropy = 8; prets.set(nom, t); return t; })));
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
      for (const m of mats(o)) if (m.isMeshStandardMaterial) { m.envMapIntensity = 1.3; if (m.transparent) { m.opacity = 0.03; m.envMapIntensity = 0.35; } }
      const p = new Group(); p.add(o); this.pivot.add(p); this.objets.push(p); this.ecr.push(e); this.etats.push(tel({}));
    }
    if (g.animations[0]) { this.mixeur = new AnimationMixer(g.scene); this.ouvre = this.mixeur.clipAction(g.animations[0]); this.ouvre.setLoop(LoopOnce, 1); this.ouvre.clampWhenFinished = true; this.ouvre.play(); this.ouvre.paused = true; this.ouvre.time = g.animations[0].duration; this.mixeur.update(0); }
    if (relais) for (let i = 0; i < n - 1; i++) {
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
  /** Change d'écran tout de suite si la texture est là, sinon dès qu'elle arrive. */
  poser(i: number, a: string, b = a) { const u = this.ecr[i].uniforms, x = prets.get(a), y = prets.get(b); if (x) u.uA.value = x; else void ecran(a); if (y) u.uB.value = y; else void ecran(b); }
  /** Les bulles, dessinées nettes : elles quittent l'écran et passent de chaque côté. */
  private bulles: { g: Group; m: ShaderMaterial; x: number; y: number; l: number }[] = []; private messager?: { g: Group; m: ShaderMaterial; x: number; y: number };
  preparerBulles(i: number, de: number, fr: boolean) {
    const el = 0.0678, eh = 0.1506;
    const T = fr ? ['Le concert commence à 21 h', 'On se retrouve devant ?', 'T’es où ? Aucun réseau ici', 'Devant la grande scène.'] : ['The concert starts at 9 pm', 'Meet at the front?', 'Where are you? No signal at all here', 'In front of the main stage.'];
    const R = fr ? [[0.0515, 0.6177, 0.6695, 0.044], [0.3862, 0.6727, 0.5757, 0.044], [0.0515, 0.7276, 0.622, 0.044], [0.3819, 0.7926, 0.58, 0.044]] : [[0.0515, 0.6177, 0.6286, 0.044], [0.5141, 0.6727, 0.4478, 0.044], [0.0515, 0.7276, 0.7167, 0.068], [0.3494, 0.7926, 0.6125, 0.044]];
    const faire = (k: number, tel: number) => {
      const [x, y, l, h] = R[k], moi = k % 2 === 1, c = document.createElement('canvas'), px = 2.4; c.width = Math.round(l * 893 * px); c.height = Math.round(h * 2001 * px); const t = c.getContext('2d')!;
      t.scale(px, px); t.fillStyle = moi ? '#ff2d55' : '#e9eaed'; t.beginPath(); t.roundRect(0, 0, c.width / px, c.height / px, 44); t.fill(); t.font = '480 40px "Schibsted Grotesk Variable", sans-serif'; t.fillStyle = moi ? '#fff' : '#17181c'; t.textBaseline = 'middle';
      const deux = h > 0.05, mots = T[k].split(' '), q = deux ? [mots.slice(0, -2).join(' '), mots.slice(-2).join(' ')] : [T[k]]; q.forEach((z, j) => t.fillText(z, 34, c.height / px / 2 + (j - (q.length - 1) / 2) * 48 + 2));
      const tx = new CanvasTexture(c); tx.anisotropy = 8;
      const m = new ShaderMaterial({ transparent: true, depthWrite: false, side: DoubleSide, uniforms: { uX: { value: tx }, uA: { value: 0 }, uTx: { value: 1 }, uC: { value: new Color().setStyle(moi ? '#ff2d55' : '#e9eaed', '') }, uFin: { value: 0 } },
        vertexShader: 'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
        fragmentShader: 'varying vec2 vUv;uniform sampler2D uX;uniform float uA,uTx,uFin;uniform vec3 uC;void main(){vec4 c=texture2D(uX,vUv);vec3 k=mix(uC,vec3(1.,.231,.361),uFin);gl_FragColor=vec4(mix(k,c.rgb,uTx),c.a*uA);}' });
      const g = new Group(), mm = new Mesh(new PlaneGeometry(l * el, h * eh), m); mm.renderOrder = 5; g.add(mm); this.objets[tel].add(g); g.visible = false;
      return { g, m, x: (x + l / 2 - 0.5) * el, y: (0.5 - y - h / 2) * eh, l: l * el };
    };
    this.bulles = [0, 1, 2, 3].map((k) => faire(k, i)); this.messager = faire(3, de);
  }
  /** Le message quitte le premier téléphone (part 0→1) ; il se pose dans le dernier (pose 0→1). */
  passer(part: number, pose: number, nuit: boolean) {
    const m = this.messager; if (!m) return; if (!nuit) { m.g.visible = false; this.bulles.forEach((b) => { b.g.visible = false; }); return; } const z = part * part * (3 - 2 * part);
    m.g.visible = nuit && part < 1; m.m.uniforms.uA.value = 1; m.g.position.set(m.x * (1 - z), m.y + (0.086 - m.y) * z, 0.0052 + 0.014 * Math.sin(z * Math.PI)); m.g.scale.set(1 - 0.93 * z, 1 - 0.72 * z, 1);
    const b = this.bulles[3]; if (nuit && pose > 0) { const k = pose * pose * (3 - 2 * pose); b.g.visible = true; b.m.uniforms.uA.value = 1; b.m.uniforms.uTx.value = 1; b.g.rotation.set(0, 0, 0); b.g.position.set(b.x * k, b.y + (0.08 - b.y) * (1 - k), 0.0052 + 0.012 * (1 - k)); b.g.scale.setScalar(0.12 + 0.88 * k); }
  }
  /** Les quatre bulles s'avancent dans l'ordre de lecture ; la dernière emplit l'écran. */
  envoler(av: number, fin: number, etroit: boolean) {
    const t = performance.now() / 1000, Y = [0.036, 0.012, -0.012, -0.036], X = etroit ? [-0.004, 0.004, -0.003, 0] : [-0.030, 0.030, -0.030, 0], Z = etroit ? [0.030, 0.024, 0.018, 0.012] : [0.060, 0.048, 0.036, 0.024], rot = etroit ? 4 : 8;
    this.bulles.forEach((b, i) => {
      if (i < 3) b.g.visible = av > 0; if (av <= 0) return;
      const a = Math.min(1, Math.max(0, av * 1.45 - i * 0.15)), e = a * a * (3 - 2 * a), f = i === 3 ? fin : 0, s = i < 3 ? fin : 0; b.g.visible = true;
      b.m.uniforms.uA.value = 1 - Math.max(0, s * 2.2 - 1.2); b.m.uniforms.uTx.value = 1 - Math.min(1, Math.max(0, (f - 0.05) / 0.2)); b.m.uniforms.uFin.value = f;
      b.g.position.set(b.x + (X[i] - b.x) * e + Math.sign(X[i]) * s * s * (etroit ? 0.05 : 0.06), b.y + (Y[i] - b.y) * e + Math.sin(t * 1.1 + i * 2) * 0.0007 * e, 0.0052 + Z[i] * e);
      b.g.rotation.set(Math.sin(t * 0.8 + i) * 0.04 * e, (-Math.sign(X[i]) * rot * e * Math.PI) / 180, Math.sin(t * 0.7 + i * 2) * 0.02 * e); b.g.scale.setScalar(1 + f * f * f * 14);
    });
  }
  async montrer(i: number, a: string, b = a) { const u = this.ecr[i].uniforms; u.uA.value = await ecran(a); u.uB.value = await ecran(b); }
  couleur(h: string) { this.ecr.forEach((e) => (e.uniforms.uC.value as Color).setStyle(h, '')); }
  ouverture(p: number) { if (this.ouvre && this.mixeur) { this.ouvre.time = p * this.ouvre.getClip().duration; this.mixeur.update(0); } }
  /** Où chaque appareil touche le sol (px), pour son ombre et le reflet de son écran. */
  sols(largeur: number, demi: number) {
    if (!this.visible) return [];
    return this.etats.map((e, i) => { const c = Math.cos(e.ry * RAD), m = this.pivot.matrixWorld, f = (x: number, y: number) => this.ecran(new Vector3(e.x + x * c, e.y + y, e.z).applyMatrix4(m)); const g = f(-largeur / 2, -demi), d = f(largeur / 2, -demi), h = f(0, demi);
      return { x: (g.x + d.x) / 2, y: (g.y + d.y) / 2, l: Math.abs(d.x - g.x), h: Math.abs(g.y - h.y), lum: e.lum * (e.anneaux ? 0.5 : 1), vu: this.objets[i].visible && g.devant && h.devant }; }).filter((q) => q.vu);
  }
  private cleArc = '';
  rendre(r: WebGLRenderer, dt: number, souffle: number) {
    const t = performance.now() / 1000;
    this.objets.forEach((o, i) => {
      const e = this.etats[i], u = this.ecr[i].uniforms; o.visible = e.z > -5;
      o.position.set(e.x, e.y + (this.immobile ? 0 : Math.sin(t * 0.8 + i * 1.7) * 0.0022), e.z); o.rotation.set(e.rx * RAD, e.ry * RAD, e.rz * RAD);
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
      this.arcs.forEach(({ u, m }, i) => { u.uP.value = (this.arc[i] ?? 0); u.uT.value = t; m.visible = (this.arc[i] ?? 0) > 0.001; });
      this.ondes.forEach(({ u, m }, i) => { u.uP.value = this.eclat[i] ?? 0; m.visible = this.eclat[i] > 0 && this.eclat[i] < 1; });
    }
    super.rendre(r, dt, this.immobile ? 0 : souffle);
  }
  eclat = [0, 0];
  /** Vrai : l'appareil ne respire pas (une interface HTML est posée sur son écran). */
  immobile = false;
}
