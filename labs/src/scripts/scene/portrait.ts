// Effi : des milliers de points convergent et dessinent son visage, puis la
// vraie photo apparaît à travers la trame. La photo n'est jamais retouchée ;
// elle est seulement posée sur un volume très doux et tourne de peu.
import { BufferAttribute, BufferGeometry, Color, Mesh, PlaneGeometry, Points, ShaderMaterial, TextureLoader, Vector2, type Texture, type WebGLRenderer } from 'three';
import { page } from '../bus';
import { Acteur } from './acteurs';

const RATIO = 853 / 1280, COL = 128, RANGS = Math.round(COL / RATIO), RELIEF = 0.085;
const TRAME = /* glsl */ `
float taille(float l){return .13+.40*pow(l,.75);}
vec3 bleu(float l){return mix(vec3(.03,.27,.80),mix(vec3(.16,.50,1.),vec3(.86,.93,1.),smoothstep(.62,.95,l)),smoothstep(.12,.6,l));}`;

export class Portrait extends Acteur {
  private photo: ShaderMaterial; private pts: ShaderMaterial; private mp: Mesh; private pp: Points;
  forme = 0; revele = 0; depart = 0; sim: Texture | null = null; dpr = 1;
  constructor(env: Texture, photo: Texture, carte: Texture) {
    super(env);
    const communs = { uCarte: { value: carte }, uRelief: { value: RELIEF } };
    this.photo = new ShaderMaterial({ transparent: true, depthWrite: false,
      uniforms: { ...communs, uPhoto: { value: photo }, uSim: { value: null }, uEcran: { value: new Vector2() }, uRevele: { value: 0 }, uFond: { value: 0 }, uDepart: { value: 0 } },
      vertexShader: `varying vec2 vUv;uniform sampler2D uCarte;uniform float uRelief;void main(){vUv=uv;vec3 p=position;p.z+=(texture2D(uCarte,uv).r-.45)*uRelief;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`,
      fragmentShader: `varying vec2 vUv;uniform sampler2D uPhoto,uCarte,uSim;uniform vec2 uEcran;uniform float uRevele,uDepart,uFond;${TRAME}
      void main(){
        vec4 ph=texture2D(uPhoto,vUv);vec3 k=texture2D(uCarte,vUv).rgb;
        vec2 g=vec2(${COL}.,${RANGS}.);vec2 c=(fract(vUv*g)-.5);vec2 ci=(floor(vUv*g)+.5)/g;
        float lc=texture2D(uCarte,ci).b;float ac=texture2D(uPhoto,ci).a;
        vec4 s=texture2D(uSim,gl_FragCoord.xy/uEcran);float touche=smoothstep(.10,.42,s.b+s.r*.4);
        // La photo entre par l'intérieur de chaque point, qui grandit jusqu'à toucher ses voisins.
        float vague=clamp(uRevele*1.7-(vUv.x*.35+(1.-vUv.y)*.35),0.,1.)*(1.-touche);
        float d=length(c),w=fwidth(d)+.01,t=taille(lc);
        float net=smoothstep(d-w,d+w,mix(t*.2,.78,vague))*step(.001,vague);
        float point=smoothstep(t+w,t-w,d)*step(.5,ac)*step(.0001,uRevele);
        vec3 col=mix(bleu(lc),ph.rgb,net);float a=max(point,net*ph.a);a=mix(a,ph.a,step(.999,vague));col=mix(col,ph.rgb,step(.999,vague));
        // Entre les points : l'ombre, jamais les lettres. Le visage reste lisible.
        float fo=ph.a*uFond;col=mix(vec3(.082,.067,.055),col,a/max(a+fo*(1.-a),.001));a=a+fo*(1.-a);
        // Le contour de lumière est derrière lui, du côté d'où vient l'onde.
        float halo=smoothstep(.04,.62,k.g)*(1.-ph.a)*smoothstep(.98,.1,vUv.x)*smoothstep(0.,.25,vUv.y)*uRevele;
        col=mix(vec3(.04,.42,1.),col,a/max(a+halo*(1.-a),.001));a=a+halo*.85*(1.-a);
        gl_FragColor=vec4(col,a*(1.-uDepart));}` });
    this.mp = new Mesh(new PlaneGeometry(RATIO, 1, 72, 108), this.photo); this.mp.renderOrder = 0;
    const n = COL * RANGS, g = new BufferGeometry(), uv = new Float32Array(n * 3), al = new Float32Array(n * 4);
    for (let i = 0; i < n; i++) { uv.set([((i % COL) + 0.5) / COL, (Math.floor(i / COL) + 0.5) / RANGS, 0], i * 3); al.set([Math.random(), Math.random(), Math.random(), Math.random()], i * 4); }
    g.setAttribute('position', new BufferAttribute(uv, 3)); g.setAttribute('aA', new BufferAttribute(al, 4));
    const coul = ['#ff3b5c', '#2e8bff', '#f07a2a', '#4b7bff', '#12b68a'].map((c) => new Color().setStyle(c, ''));
    this.pts = new ShaderMaterial({ transparent: true, depthWrite: false, depthTest: false,
      uniforms: { ...communs, uPhoto: { value: photo }, uForme: { value: 0 }, uDepart: { value: 0 }, uT: { value: 0 }, uVue: { value: new Vector2() }, uPx: { value: 1 }, uCoul: { value: coul } },
      vertexShader: `attribute vec4 aA;uniform sampler2D uCarte,uPhoto;uniform float uRelief,uForme,uDepart,uT,uPx;uniform vec2 uVue;uniform vec3 uCoul[5];varying vec3 vC;varying float vO;${TRAME}
      void main(){
        vec2 uv0=position.xy;vec3 k=texture2D(uCarte,uv0).rgb;float a=step(.5,texture2D(uPhoto,uv0).a);
        vec3 but=vec3((uv0-.5)*vec2(${RATIO.toFixed(5)},1.),(k.r-.45)*uRelief);
        // Départ : la trame de l'écran, dans les cinq couleurs des projets.
        vec3 dep=vec3((aA.xy-.5)*uVue*1.25,(aA.z-.35)*1.3*smoothstep(0.,.25,uForme));
        float ret=aA.w*.42+(1.-uv0.x)*.18;float e=clamp((uForme*1.6-ret),0.,1.);e=e*e*(3.-2.*e);
        vec3 p=mix(dep,but,e);float m=sin(e*3.14159);
        p.xy+=m*.16*vec2(sin(aA.z*18.+uv0.y*5.),cos(aA.x*16.+uv0.x*5.));p.z+=m*.35*(aA.y-.3);
        float s=uDepart*(.4+aA.w);p+=vec3((aA.x-.5)*1.5,(aA.y-.35)*1.4,aA.z*1.8)*s*s;
        p.xy+=.0016*vec2(sin(uT*1.7+aA.x*50.),cos(uT*1.4+aA.y*50.));
        int c=int(min(4.,floor(aA.x*5.)));vec3 proj=c==0?uCoul[0]:c==1?uCoul[1]:c==2?uCoul[2]:c==3?uCoul[3]:uCoul[4];
        vC=mix(proj,bleu(k.b),smoothstep(.55,1.,e));
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
        float t=mix(.42+.3*aA.y,taille(k.b),e)*2.;vO=mix(1.,a,smoothstep(.35,.8,e))*(1.-smoothstep(.75,1.,uDepart))*smoothstep(0.,.05,uForme);
        gl_PointSize=t*uPx/gl_Position.w;if(vO<.01)gl_Position=vec4(9.);}`,
      fragmentShader: `varying vec3 vC;varying float vO;void main(){float d=length(gl_PointCoord-.5);float w=fwidth(d);gl_FragColor=vec4(vC,smoothstep(.5,.5-w*1.4,d)*vO);}` });
    this.pp = new Points(g, this.pts); this.pp.frustumCulled = false; this.pp.renderOrder = 1; this.pivot.add(this.pp, this.mp);
  }
  static async charger(env: Texture) {
    const l = new TextureLoader(), [p, c] = await Promise.all([l.loadAsync('/portrait/effi.webp'), l.loadAsync('/portrait/carte.webp')]);
    p.anisotropy = 4; return new Portrait(env, p, c);
  }
  rendre(r: WebGLRenderer, dt: number, souffle: number) {
    if (!this.cible) { super.rendre(r, dt, souffle); return; }
    const a = this.photo.uniforms, b = this.pts.uniforms, v = this.cible;
    a.uSim.value = this.sim; a.uEcran.value.set(page.L * this.dpr, page.H * this.dpr); a.uRevele.value = this.revele; a.uFond.value = Math.min(1, Math.max(0, (this.forme - 0.62) / 0.25)); a.uDepart.value = Math.min(1, this.depart * 5);
    b.uForme.value = this.forme; b.uDepart.value = this.depart; b.uT.value += dt; b.uVue.value.set(page.L / v.s, page.H / v.s);
    b.uPx.value = (v.s * this.dpr * v.d) / RANGS;
    this.mp.visible = this.forme > 0.62 && this.depart < 0.2; this.pp.visible = this.revele <= 0 || this.depart > 0;
    super.rendre(r, dt, souffle * 0.85);
  }
}
