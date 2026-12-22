// Le papier : une feuille plein écran, derrière les objets. L'onde du
// pointeur (petite simulation) et les anneaux des frappes y ouvrent la
// seconde couche, bleue, et déforment le grand titre.
import {
  BufferAttribute, BufferGeometry, CanvasTexture, Color, HalfFloatType, LinearFilter, Mesh, NoBlending, OrthographicCamera,
  RGBAFormat, Scene, ShaderMaterial, Vector2, Vector4, WebGLRenderTarget, type WebGLRenderer,
} from 'three';
import { page, zones } from '../bus';

const N = 5;
const PLEIN = 'void main(){gl_Position=vec4(position.xy,0.,1.);}';
const plein = () => {
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
  return g;
};

const ONDE = /* glsl */ `
precision highp float;
uniform sampler2D uAvant; uniform vec2 uPas; uniform float uRatio; uniform vec4 uDoigt; uniform float uForce;
void main(){
  vec2 uv=gl_FragCoord.xy*uPas;
  vec4 c=texture2D(uAvant,uv);
  vec4 n=texture2D(uAvant,uv+vec2(0.,uPas.y)),s=texture2D(uAvant,uv-vec2(0.,uPas.y)),e=texture2D(uAvant,uv+vec2(uPas.x,0.)),o=texture2D(uAvant,uv-vec2(uPas.x,0.));
  float h=(n.r+s.r+e.r+o.r)*.5-c.g; h*=.965;
  float m=mix(c.b,(n.b+s.b+e.b+o.b)*.25,.32); m=max(0.,m*.978-.0022);
  vec2 a=uDoigt.xy,b=uDoigt.zw,p=uv; a.x*=uRatio;b.x*=uRatio;p.x*=uRatio;
  vec2 ab=b-a; float t=clamp(dot(p-a,ab)/max(dot(ab,ab),1e-6),0.,1.);
  float d=length(p-a-ab*t); float k=exp(-d*d/.0028)*uForce;
  h+=k*.22; m=min(1.,m+k*.55);
  gl_FragColor=vec4(h,c.r,m,1.);
}`;

const FEUILLE = /* glsl */ `
precision highp float;
uniform sampler2D uSim,uTexte; uniform vec2 uRes,uPas; uniform float uDpr,uTexteOn,uBat,uZoom,uMonte,uEpais,uFlaque,uTrame,uOpac;
uniform vec4 uCadre; uniform vec4 uCalme[2]; uniform vec4 uFrappes[${N}];
uniform vec3 uEncre,uFond2,uEncre2;
// Près des petits textes, l'onde s'affine jusqu'à n'être plus qu'un filet.
float calme(vec2 p){
  float k=1.;
  for(int i=0;i<2;i++){ vec4 z=uCalme[i]; if(z.z<=0.) continue; vec2 q=abs(p-z.xy-z.zw*.5)-z.zw*.5; k=min(k,smoothstep(0.,110.,length(max(q,0.)))); }
  return k;
}
float encre(vec2 p){
  p=(p-uRes*.5)/uZoom+uRes*.5; p.y-=uMonte*uCadre.w*1.05;
  vec2 q=(p-uCadre.xy)/uCadre.zw; if(uMonte>.001&&q.y+uMonte*1.05>1.0) return 0.; q.x=(q.x-.5)/(1.-.10*uBat)+.5;
  if(uTexteOn<.01||q.x<0.||q.y<0.||q.x>1.||q.y>1.) return 0.;
  return texture2D(uTexte,vec2(q.x,1.-q.y)).a*uTexteOn;
}
void main(){
  vec2 p=vec2(gl_FragCoord.x,uRes.y*uDpr-gl_FragCoord.y)/uDpr;
  vec2 uv=vec2(p.x,uRes.y-p.y)/uRes;
  vec4 s=texture2D(uSim,uv);
  vec2 g=vec2(texture2D(uSim,uv+vec2(uPas.x*1.5,0.)).r-texture2D(uSim,uv-vec2(uPas.x*1.5,0.)).r,-(texture2D(uSim,uv+vec2(0.,uPas.y*1.5)).r-texture2D(uSim,uv-vec2(0.,uPas.y*1.5)).r));
  vec2 dep=g*70.; float M=0.;float R=length(uRes)*.82;
  float aa=.75/uDpr+.25; float cal=calme(p);
  for(int i=0;i<${N};i++){
    vec4 f=uFrappes[i]; if(f.w<=0.||f.z>=1.) continue;
    vec2 v=p-f.xy; float d=length(v); float r=R*(1.-pow(1.-f.z,1.9));
    float t=max(uEpais*f.w*pow(1.-f.z,1.25)*cal,1.1*step(f.z,.85)); float x=r-d;
    float b=0.;
    b=max(b,smoothstep(-aa,aa,x)*smoothstep(-aa,aa,t-x));
    b=max(b,smoothstep(-aa,aa,x-t*1.4)*smoothstep(-aa,aa,t*1.95-x));
    b=max(b,smoothstep(-aa,aa,x-t*2.35)*smoothstep(-aa,aa,t*2.55-x));
    M=max(M,b*step(.4,t));
    dep+=normalize(v+.001)*sin(clamp(x/90.,-3.14,3.14))*exp(-x*x/9000.)*26.*f.w*(1.-f.z);
  }
  float seuil=(s.b+s.r*.5)*cal;
  float w=fwidth(seuil)+.004;
  M=max(M,smoothstep(.34-w,.34+w,seuil)*uFlaque);
  // Un liseré : l'anneau fin qui précède la flaque.
  float lis=smoothstep(.2-w,.2+w,seuil)*(1.-smoothstep(.235-w,.235+w,seuil))*uFlaque;
  M=max(M,lis);
  float a=encre(p+dep);
  // Seconde couche : trame de relais, points dont la taille suit l'onde.
  vec2 c=fract(p/26.)-.5; float pt=1.-smoothstep(-.03,.03,length(c)-(.055+.16*clamp(abs(s.r)*2.2,0.,1.)));
  vec3 coul2=mix(uFond2,uEncre2,clamp(max(a,pt*.45*uTrame),0.,1.));
  float A1=a, A=mix(A1,1.,M);
  vec3 C=mix(uEncre*a,coul2,M);
  gl_FragColor=vec4(C,A)*uOpac;
}`;

type Tons = { encre: string; fond2: string; encre2: string };
const TONS: Record<string, Tons> = {
  jour: { encre: '#15110e', fond2: '#0a6cff', encre2: '#f3eee6' },
  nuit: { encre: '#f3eee6', fond2: '#0a6cff', encre2: '#f3eee6' },
  bleu: { encre: '#f3eee6', fond2: '#0057d9', encre2: '#f3eee6' },
  accent: { encre: '#15110e', fond2: '#15110e', encre2: '#f3eee6' },
};
// Couleurs déjà en sRVB : on les écrit telles quelles.
const cache = new Map<string, Color>();
const brut = (h: string) => { let c = cache.get(h); if (!c) cache.set(h, (c = new Color().setStyle(h, ''))); return c; };

export class Papier {
  private sim: [WebGLRenderTarget, WebGLRenderTarget];
  private simScene = new Scene(); private scene = new Scene();
  private cam = new OrthographicCamera(-1, 1, 1, -1, 0, 1);
  private onde: ShaderMaterial; private feuille: ShaderMaterial;
  private frappes = Array.from({ length: N }, () => new Vector4(0, 0, 1, 0));
  private i = 0; private reste = 0;
  private doigt = { x: 0, y: 0, px: 0, py: 0, f: 0, repos: 9, pas: 999 };
  private titres = new Map<string, { t: CanvasTexture; x: number; y: number; l: number; h: number; colle: boolean }>();
  titreActif = ''; zoom = 1; monte = 0; alpha = 1; calmer = true;
  get textures() { return this.sim[0].texture; }
  bat = 0; epais = 60; flaque = 1;

  constructor(private grand: boolean) {
    const o = { type: HalfFloatType, format: RGBAFormat, minFilter: LinearFilter, magFilter: LinearFilter, depthBuffer: false };
    this.sim = [new WebGLRenderTarget(4, 4, o), new WebGLRenderTarget(4, 4, o)];
    this.onde = new ShaderMaterial({ vertexShader: PLEIN, fragmentShader: ONDE, depthTest: false, depthWrite: false, blending: NoBlending,
      uniforms: { uAvant: { value: null }, uPas: { value: new Vector2() }, uRatio: { value: 1 }, uDoigt: { value: new Vector4() }, uForce: { value: 0 } } });
    this.feuille = new ShaderMaterial({ vertexShader: PLEIN, fragmentShader: FEUILLE, depthTest: false, depthWrite: false, blending: NoBlending, transparent: true,
      uniforms: {
        uSim: { value: null }, uTexte: { value: null }, uRes: { value: new Vector2() }, uPas: { value: new Vector2() }, uDpr: { value: 1 },
        uTexteOn: { value: 0 }, uZoom: { value: 1 }, uMonte: { value: 0 }, uBat: { value: 0 }, uEpais: { value: 60 }, uFlaque: { value: 1 }, uTrame: { value: 1 }, uOpac: { value: 1 },
        uCadre: { value: new Vector4(0, 0, 1, 1) }, uCalme: { value: [new Vector4(), new Vector4()] }, uFrappes: { value: this.frappes },
        uEncre: { value: brut(TONS.jour.encre).clone() }, uFond2: { value: brut(TONS.jour.fond2).clone() }, uEncre2: { value: brut(TONS.jour.encre2).clone() },
      } });
    const a = new Mesh(plein(), this.onde), b = new Mesh(plein(), this.feuille);
    a.frustumCulled = b.frustumCulled = false; this.simScene.add(a); this.scene.add(b);
  }

  taille(L: number, H: number, dpr: number) {
    const long = this.grand ? 288 : 144, l = L > H ? long : Math.round((long * L) / H), h = L > H ? Math.round((long * H) / L) : long;
    this.sim.forEach((s) => s.setSize(l, h));
    const u = this.feuille.uniforms;
    u.uRes.value.set(L, H); u.uDpr.value = dpr; u.uPas.value.set(1 / l, 1 / h);
    this.onde.uniforms.uPas.value.set(1 / l, 1 / h); this.onde.uniforms.uRatio.value = L / H;
  }

  /** Redessine les grands titres du DOM dans des textures, à la même place. */
  titre(dpr: number) {
    const els = document.querySelectorAll<HTMLElement>('[data-titre-onde]');
    document.documentElement.classList.toggle('titre-onde', els.length > 0);
    this.titres.forEach((x) => x.t.dispose()); this.titres.clear();
    const monde = document.querySelector('.monde')?.getBoundingClientRect();
    els.forEach((el) => {
      const r = el.getBoundingClientRect(), k = Math.min(dpr, 1.5), toile = document.createElement('canvas'), colle = !!el.closest('.monde');
      toile.width = Math.max(2, Math.round(r.width * k)); toile.height = Math.max(2, Math.round(r.height * k));
      const c = toile.getContext('2d')!; c.scale(k, k); c.fillStyle = '#000'; c.textBaseline = 'alphabetic';
      el.querySelectorAll<HTMLElement>('[data-mot]').forEach((m) => {
        const s = getComputedStyle(m), b = m.getBoundingClientRect(), large = Number(s.getPropertyValue('--wd')) > 90;
        c.font = `800 ${large ? 'normal' : 'condensed'} ${s.fontSize} "Bricolage Grotesque Variable"`;
        (c as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = s.letterSpacing;
        const t = m.textContent!.trim(), q = c.measureText(t), asc = q.fontBoundingBoxAscent, desc = q.fontBoundingBoxDescent;
        c.save(); c.translate(b.left - r.left, b.top - r.top + (b.height - asc - desc) / 2 + asc);
        c.scale(b.width / Math.max(1, q.width), 1); c.fillText(t, 0, 0); c.restore();
      });
      const t = new CanvasTexture(toile); t.generateMipmaps = false; t.minFilter = LinearFilter;
      this.titres.set(el.dataset.titreOnde || 'titre', { t, x: r.left, y: colle ? r.top - monde!.top : r.top + scrollY, l: r.width, h: r.height, colle });
    });
  }

  frappe(x: number, y: number, force: number) { this.frappes[this.i++ % N].set(x, y, 0, force); }
  toucher(x: number, y: number, saut = false) {
    const d = this.doigt; if (saut || d.repos > 0.5) { d.px = x; d.py = y; }
    d.x = x; d.y = y; d.f = 1; d.repos = 0; d.pas = 0;
  }
  get vivant() { return this.doigt.pas < 260 || this.frappes.some((f) => f.z < 1) || !!this.titreActif; }

  rendre(r: WebGLRenderer, dt: number) {
    const u = this.feuille.uniforms, d = this.doigt;
    this.frappes.forEach((f) => { if (f.z < 1) f.z = Math.min(1, f.z + dt / 2.1); });
    d.repos += dt;
    if (d.pas < 260) {
      this.reste = Math.min(3, this.reste + dt * 60);
      while (this.reste >= 1) {
        this.reste--; d.pas++;
        const o = this.onde.uniforms;
        o.uDoigt.value.set(d.px / page.L, 1 - d.py / page.H, d.x / page.L, 1 - d.y / page.H);
        const v = Math.hypot(d.x - d.px, d.y - d.py); o.uForce.value = d.f * Math.min(1, 0.12 + v / 40);
        d.px = d.x; d.py = d.y; d.f = 0;
        o.uAvant.value = this.sim[0].texture; r.setRenderTarget(this.sim[1]); r.render(this.simScene, this.cam); this.sim.reverse();
      }
      r.setRenderTarget(null);
    }
    const ton = TONS[page.ton] ?? TONS.jour, k = 1 - Math.exp(-dt * 6);
    u.uEncre.value.lerp(brut(ton.encre), k); u.uEncre2.value.lerp(brut(ton.encre2), k);
    u.uFond2.value.lerp(brut(page.ton === 'nuit' && page.accent ? page.accent : ton.fond2), k);
    this.bat *= Math.exp(-dt * 7);
    u.uSim.value = this.sim[0].texture; u.uBat.value = this.bat; u.uEpais.value = this.epais; u.uFlaque.value = this.flaque; u.uTrame.value = 1;
    const tete = u.uCalme.value[0] as Vector4, bloc = u.uCalme.value[1] as Vector4, z = [...zones.values()].find((q) => this.calmer && 'calme' in q.el.dataset && q.haut - page.y < page.H && q.haut + q.hauteur > page.y);
    tete.set(0, -60, page.L, page.y < 300 || page.ton !== 'bleu' ? 118 : 0); if (z) bloc.set(z.gauche - 8, z.haut - page.y - 8, z.largeur + 16, z.hauteur + 16); else bloc.set(0, 0, 0, 0);
    const ti = this.titres.get(this.titreActif);
    if (ti) { u.uTexte.value = ti.t; u.uCadre.value.set(ti.x, ti.colle ? ti.y + page.decal : ti.y - page.y, ti.l, ti.h); }
    u.uTexteOn.value = ti ? this.alpha : 0; u.uZoom.value = this.zoom; u.uMonte.value = this.monte;
    r.render(this.scene, this.cam);
  }
}
