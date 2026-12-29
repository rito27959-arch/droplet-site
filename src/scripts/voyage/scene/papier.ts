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
uniform sampler2D uSim,uTexte; uniform vec2 uRes,uPas; uniform float uDpr,uTexteOn,uBat,uZoom,uMonte,uNuit,uT,uLettres,uOmbreF;uniform vec2 uLampe;uniform vec4 uSeg;uniform vec4 uSols[3];uniform float uAvance,uSegR,uFront,uDefaire,uAccSur,uAccAvantSur;uniform vec3 uAcc,uAccAvant;uniform vec2 uSource;uniform vec4 uEveil;uniform float uEpais,uFlaque,uTrame,uOpac;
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
// L'espace de nuit : des plans de trame que la lumière de l'onde parcourt.
vec4 lieu(vec2 p){
  vec2 q=(p-uLampe)/uRes.y;float d=length(q);
  float nappe=exp(-d*d*2.6)*.30+exp(-d*1.7)*.10;
  float sol=smoothstep(.52,1.1,p.y/uRes.y);
  // Un plan de points en fuite, en bas ; un autre, plus lointain, derrière.
  float py=(p.y/uRes.y-.46);float pro=1./max(py,.02);vec2 g=vec2((p.x-uRes.x*.5)/uRes.y*pro*2.2,pro*1.5+uAvance*1.6+uT*.03);
  vec2 c=fract(g)-.5;vec2 id=floor(g);float fw=max(fwidth(g.x),fwidth(g.y));
  float vague=.5+.5*sin(length(id-vec2(0.,uAvance*1.6+uT*.03))*.9-uT*1.8);
  float pt=smoothstep(.16+.13*vague+fw,.16+.13*vague-fw,length(c))*smoothstep(.03,.30,py)*(1.-smoothstep(.18,.5,fw));
  // Le mur vient vers nous : deux plans qui grandissent, décalés d'une demi-période, l'un relayant l'autre.
  float pt2=0.;for(int i=0;i<2;i++){float f=fract(uAvance*.8+float(i)*.5);float e=34.*(1.+.55*f);vec2 g2=(p-uRes*.5)/e+float(i)*.37;vec2 c2=fract(g2)-.5;
    float v2=.5+.5*sin(length(((floor(g2)-float(i)*.37)*e+uRes*.5-uLampe))/uRes.y*9.-uT*1.5);pt2+=smoothstep(.10+.10*v2,.06+.10*v2,length(c2))*(1.-abs(f*2.-1.));}
  pt2*=1.-smoothstep(.40,.62,p.y/uRes.y);
  return vec4(nappe,pt,pt2,vague);
}
vec3 nuitDe(vec4 m,vec2 p,out float a){
  float d=length((p-uLampe)/uRes.y);vec3 bl=vec3(.05,.38,1.);
  vec3 l=bl*m.x+mix(bl,vec3(.6,.78,1.),m.w*.4)*m.y*(.16+.85*exp(-d*2.2))+bl*m.z*(.05+.55*exp(-d*2.6));
  // « Coupez le réseau » : tout s'éteint, puis la vague partie du doigt rallume les points sur son passage.
  if(uEveil.w>.001){vec2 q=(p-uEveil.xy)*vec2(1.,1.35);float e=length(q);float dedans=1.-smoothstep(uEveil.z-70.,uEveil.z+4.,e);float front=exp(-pow((e-uEveil.z)/46.,2.))*step(1.,uEveil.z);
    l*=mix(1.,mix(.035,1.,dedans),uEveil.w);l+=mix(bl,vec3(.75,.88,1.),.5)*(m.y*.95+m.z*.5+.05)*front*uEveil.w;}
  a=clamp(max(l.r,max(l.g,l.b))*1.15,0.,1.);return l;
}
// La même salle, repeinte : le mur et le sol prennent la couleur du projet, un halo suit l'appareil.
vec3 salleDe(vec4 m,vec2 p,vec3 acc){
  float d=length((p-uLampe)/uRes.y);vec3 eb=vec3(.082,.067,.055);
  vec3 c=mix(acc,mix(acc,vec3(1.),.42),exp(-d*d*5.5));c*=1.-.20*smoothstep(.35,1.15,d);
  float py=p.y/uRes.y-.46;c=mix(c,acc*.80,smoothstep(0.,.05,py)*smoothstep(.55,.0,py)*.75);
  return mix(c,mix(acc,eb,.35),clamp(m.y*(.55+.3*m.w)+m.z*.55,0.,1.));
}
float segment(vec2 p,vec2 a,vec2 b){vec2 pa=p-a,ba=b-a;return length(pa-ba*clamp(dot(pa,ba)/dot(ba,ba),0.,1.));}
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
  vec3 enc=uEncre;
  if(uLettres>.0){
    // Lettres de nuit : de grands panneaux que l'onde éclaire par la droite en les traversant.
    vec2 q=(p-uLampe)/uRes.y;float d=length(q*vec2(1.,.8));float pas=abs(q.x+q.y*.25);
    float cote=smoothstep(-.1,1.,p.x/uRes.x);
    float raie=exp(-pas*pas*55.)+.45*exp(-pow(pas-.16,2.)*600.)+.25*exp(-pow(pas-.24,2.)*900.);
    enc=uEncre*(.72+.28*cote)*mix(vec3(1.,.96,.90),vec3(1.),cote);
    enc=mix(enc,vec3(.07,.44,1.),clamp(raie*.92,0.,.95));enc+=vec3(.35,.45,.5)*pow(raie,4.)*.35;
    enc*=.80+.20*smoothstep(uRes.y,uRes.y*.25,p.y);
    enc=mix(uEncre,enc,uLettres);
  }
  float A1=a, A=mix(A1,1.,M);
  vec3 C=mix(enc*a,coul2,M);
  if(uNuit>.01||uAccSur>.0||uAccAvantSur>.0){
    vec4 m=lieu(p);float an;vec3 cn=nuitDe(m,p,an)*uNuit;an*=uNuit;
    vec4 av=uAccAvantSur>.5?vec4(salleDe(m,p,uAccAvant),1.):vec4(cn,an),ap=uAccSur>.5?vec4(salleDe(m,p,uAcc),1.):vec4(cn,an);
    if(uDefaire>.0){vec2 t=fract(p/26.)-.5;float r=.75*(1.-uDefaire);float g=smoothstep(r+.03,r-.03,length(t));ap=mix(vec4(cn,an),ap,g);C*=g;A*=g;}
    // L'onde repeint la salle : le front, et trois anneaux qui le précèdent.
    float r=uFront*length(uRes)*1.1,x=r-length(p-uSource),t=max(20.,uRes.y*.075)*(1.-uFront*.6);float q=1.5;
    float f=max(smoothstep(-q,q,x),max(smoothstep(-q,q,x+t*.95)*smoothstep(-q,q,-x-t*.4),max(smoothstep(-q,q,x+t*1.55)*smoothstep(-q,q,-x-t*1.35),smoothstep(-q,q,x+t*1.98)*smoothstep(-q,q,-x-t*1.88))))*step(.0001,uFront);
    vec4 fd=mix(av,ap,f);C=C+fd.rgb*(1.-A);A=A+fd.a*(1.-A);
  }
  for(int i=0;i<3;i++){
    // Les appareils sont posés : une ombre au sol, et le reflet de leur écran.
    vec4 o=uSols[i];if(o.w<=0.)continue;vec2 q=(p-o.xy)/vec2(o.z*.65,o.z*.12);float k=1.-smoothstep(.15,1.,length(q));k*=k*.62*min(1.,o.w*3.);
    C=C*(1.-k);A=A+k*(1.-A);
    vec2 r=vec2((p.x-o.x)/(o.z*.42),(p.y-o.y)/(uRes.y*.12));float re=smoothstep(1.,.55,abs(r.x))*step(0.,r.y)*pow(max(0.,1.-r.y),1.6)*.12*o.w;C+=vec3(.75,.86,1.)*re;A=max(A,re);
  }
  if(uOmbreF>.01){
    // L'ombre du tambour sur le mur de papier et sur les lettres.
    float d=segment(p,uSeg.xy,uSeg.zw)/uSegR;float o=(1.-smoothstep(.35,1.75,d))*.52+(1.-smoothstep(.7,1.08,d))*.16;o*=uOmbreF*(1.-M*.35);
    C=C*(1.-o*.55)+vec3(.10,.062,.035)*o*(1.-A);A=A+o*(1.-A);
  }
  gl_FragColor=vec4(C,A)*uOpac;
}`;

type Tons = { encre: string; fond2: string; encre2: string };
const TONS: Record<string, Tons> = {
  jour: { encre: '#15110e', fond2: '#0a6cff', encre2: '#f3eee6' },
  nuit: { encre: '#f3eee6', fond2: '#0a6cff', encre2: '#f3eee6' },
  bleu: { encre: '#ffffff', fond2: '#0057d9', encre2: '#f3eee6' },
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
  /** Lumière de nuit (px), force de l'espace, éclairage des lettres, ombre du tambour. */
  nuit = 0; lettres = 0; ombre = 0; lampe = { x: 0.8, y: 0.4 }; seg = { a: { x: 0, y: 0 }, b: { x: 0, y: 0 }, r: 100 }; decalage = 0; nuitVif = false; salle: { avant: string | null; apres: string | null; front: number; x: number; y: number; defaire: number } = { avant: null, apres: null, front: 1, x: 0, y: 0, defaire: 0 }; sols: { x: number; y: number; l: number; h: number; lum: number }[] = [];
  bat = 0; epais = 60; flaque = 1; eveil = { x: 0, y: 0, r: 0, force: 0 };
  /** La zone de petit texte près de laquelle l'onde s'affine. */ zoneCalme = '';

  constructor(private grand: boolean) {
    const o = { type: HalfFloatType, format: RGBAFormat, minFilter: LinearFilter, magFilter: LinearFilter, depthBuffer: false };
    this.sim = [new WebGLRenderTarget(4, 4, o), new WebGLRenderTarget(4, 4, o)];
    this.onde = new ShaderMaterial({ vertexShader: PLEIN, fragmentShader: ONDE, depthTest: false, depthWrite: false, blending: NoBlending,
      uniforms: { uAvant: { value: null }, uPas: { value: new Vector2() }, uRatio: { value: 1 }, uDoigt: { value: new Vector4() }, uForce: { value: 0 } } });
    this.feuille = new ShaderMaterial({ vertexShader: PLEIN, fragmentShader: FEUILLE, depthTest: false, depthWrite: false, blending: NoBlending, transparent: true,
      uniforms: {
        uSim: { value: null }, uTexte: { value: null }, uRes: { value: new Vector2() }, uPas: { value: new Vector2() }, uDpr: { value: 1 },
        uTexteOn: { value: 0 }, uZoom: { value: 1 }, uNuit: { value: 0 }, uT: { value: 0 }, uLettres: { value: 0 }, uOmbreF: { value: 0 }, uLampe: { value: new Vector2() }, uSeg: { value: new Vector4() }, uSegR: { value: 100 }, uFront: { value: 1 }, uDefaire: { value: 0 }, uAccSur: { value: 0 }, uAccAvantSur: { value: 0 }, uAcc: { value: new Color() }, uAccAvant: { value: new Color() }, uSource: { value: new Vector2() }, uEveil: { value: new Vector4() }, uAvance: { value: 0 }, uSols: { value: [new Vector4(), new Vector4(), new Vector4()] }, uMonte: { value: 0 }, uBat: { value: 0 }, uEpais: { value: 60 }, uFlaque: { value: 1 }, uTrame: { value: 1 }, uOpac: { value: 1 },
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
        const s = getComputedStyle(m), b = m.getBoundingClientRect(), large = !(parseFloat(s.fontStretch) < 90);
        c.font = `${s.fontWeight} ${large ? 'normal' : 'condensed'} ${s.fontSize} ${s.fontFamily}`; c.direction = s.direction as CanvasDirection; c.textAlign = 'left';
        (c as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = s.letterSpacing === 'normal' ? '0px' : s.letterSpacing;
        const t = m.textContent!.trim(), q = c.measureText(t), asc = q.fontBoundingBoxAscent, desc = q.fontBoundingBoxDescent;
        const hy = b.height / Math.max(1, m.offsetHeight);
        c.save(); c.translate(b.left - r.left, b.top - r.top + ((m.offsetHeight - asc - desc) / 2 + asc) * hy);
        c.scale(b.width / Math.max(1, q.width), hy); c.fillText(t, 0, 0); c.restore();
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
  get vivant() { return this.nuit > 0 || !!this.salle.apres || this.doigt.pas < 260 || this.frappes.some((f) => f.z < 1) || !!this.titreActif; }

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
    u.uFond2.value.lerp(brut(ton.fond2), k);
    this.bat *= Math.exp(-dt * 7);
    u.uSim.value = this.sim[0].texture; u.uBat.value = this.bat; u.uEpais.value = this.epais; u.uFlaque.value = this.flaque; u.uTrame.value = 1;
    const tete = u.uCalme.value[0] as Vector4, bloc = u.uCalme.value[1] as Vector4, z = zones.get(this.zoneCalme);
    tete.set(0, -60, page.L, page.y < 300 || page.ton !== 'bleu' ? 118 : 0); if (z) bloc.set(z.gauche - 8, (z.colle ? z.haut + page.decal : z.haut - page.y) - 8, z.largeur + 16, z.hauteur + 16); else bloc.set(0, 0, 0, 0);
    const kn = 1 - Math.exp(-dt * 5); u.uT.value += dt; const vn = page.ton === 'nuit' || page.ton === 'accent' ? this.nuit : 0; u.uNuit.value += (vn - u.uNuit.value) * (this.nuitVif ? 1 : kn);
    const sa = this.salle; u.uFront.value = sa.front; u.uDefaire.value = sa.defaire; u.uSource.value.set(sa.x, sa.y); u.uAccSur.value = sa.apres ? 1 : 0; u.uAccAvantSur.value = sa.avant ? 1 : 0; if (sa.apres) u.uAcc.value.copy(brut(sa.apres)); if (sa.avant) u.uAccAvant.value.copy(brut(sa.avant)); u.uLettres.value = this.lettres; u.uOmbreF.value += (this.ombre - u.uOmbreF.value) * (1 - Math.exp(-dt * 9));
    const L = u.uLampe.value as Vector2; L.x += (this.lampe.x * page.L - L.x) * kn; L.y += (this.lampe.y * page.H - L.y) * kn;
    u.uSeg.value.set(this.seg.a.x, this.seg.a.y, this.seg.b.x, this.seg.b.y); u.uSegR.value = this.seg.r; u.uAvance.value = Math.max(0, page.v); (u.uEveil.value as Vector4).set(this.eveil.x, this.eveil.y, this.eveil.r, this.eveil.force);
    (u.uSols.value as Vector4[]).forEach((o, i) => { const q = this.sols[i]; if (q) o.set(q.x, q.y + q.h * 0.05, q.l * 1.3, q.lum); else o.w = 0; });
    const ti = this.titres.get(this.titreActif);
    if (ti) { u.uTexte.value = ti.t; u.uCadre.value.set(ti.x + this.decalage, ti.colle ? ti.y + page.decal : ti.y - page.y, ti.l, ti.h); }
    u.uTexteOn.value = ti ? this.alpha : 0; u.uZoom.value = this.zoom; u.uMonte.value = this.monte;
    r.render(this.scene, this.cam);
  }
}
