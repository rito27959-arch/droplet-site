// Un portrait qui naît d'un nuage de points en volume : les points
// tourbillonnent autour de lui, dessinent son visage, puis la vraie photo
// apparaît à travers la trame. La photo n'est pas retouchée : elle est posée
// sur un volume doux et reçoit une seule lumière de contour, celle de l'onde.
import { BufferAttribute, BufferGeometry, Color, Mesh, PlaneGeometry, Points, ShaderMaterial, TextureLoader, Vector2, type Texture, type WebGLRenderer } from 'three';
import { page } from '../bus';
import { Acteur } from './acteurs';

export const RATIO = 1253 / 1280;
const COL = 176, RANGS = 180, RELIEF = 0.09;
const TRAME = /* glsl */ `
float taille(float l){return .17+.35*pow(l,.5);}
vec3 bleu(float l){return mix(vec3(.02,.20,.70),mix(vec3(.12,.47,1.),vec3(.88,.94,1.),smoothstep(.6,.95,l)),smoothstep(.1,.6,l));}`;

export class Portrait extends Acteur {
  private photo: ShaderMaterial; private pts: ShaderMaterial[] = []; private mp: Mesh; private pp: Points[] = []; private om: Mesh;
  forme = 0; revele = 0; depart = 0; ombre = 1; /** D'où vient l'onde : 1 = droite, -1 = gauche. */ cote = 1; private cd = 1; sim: Texture | null = null; dpr = 1;
  /** L'onde qui l'éclaire : angle d'où elle vient, et force (bat avec les frappes). */
  private lum = { value: new Vector2(1, 0.2) }; private force = { value: 1 }; private t = 0; pulse = 0;

  constructor(env: Texture, photo: Texture, carte: Texture, ombre: Texture, couleurs: string[]) {
    super(env);
    const communs = { uCarte: { value: carte }, uLum: this.lum, uForce: this.force };
    // L'ombre du corps sur les lettres, décalée à l'opposé de la lumière.
    this.om = new Mesh(new PlaneGeometry(RATIO * 1.5, 1.5), new ShaderMaterial({ transparent: true, depthWrite: false, depthTest: false,
      uniforms: { uO: { value: ombre }, uA: { value: 0 }, uLum: this.lum },
      vertexShader: 'varying vec2 vUv;void main(){vUv=(uv-.5)*1.5+.5;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `varying vec2 vUv;uniform sampler2D uO;uniform float uA;uniform vec2 uLum;
      vec2 lire(vec2 u){vec2 d=smoothstep(vec2(-.001),vec2(.02),u)*smoothstep(vec2(1.001),vec2(.98),u);u.y=max(u.y,.004);vec2 v=texture2D(uO,clamp(u,.002,.998)).rg;return v*d.x*smoothstep(1.,.97,u.y);}
      void main(){vec2 dir=normalize(uLum);float pres=lire(vUv+dir*vec2(.022,.018)).r;float loin=lire(vUv+dir*vec2(.105,.055)).g;gl_FragColor=vec4(.055,.045,.04,max(pres*.72,loin*.86)*uA);}` }));
    this.om.position.z = -0.12; this.om.renderOrder = -2;
    this.photo = new ShaderMaterial({ transparent: true, depthWrite: false,
      uniforms: { ...communs, uPhoto: { value: photo }, uO: { value: ombre }, uSim: { value: null }, uEcran: { value: new Vector2() }, uRevele: { value: 0 }, uFond: { value: 0 }, uDepart: { value: 0 } },
      vertexShader: `varying vec2 vUv;uniform sampler2D uCarte;void main(){vUv=uv;vec3 p=position;p.z+=(texture2D(uCarte,uv).r-.4)*${RELIEF};gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`,
      fragmentShader: `varying vec2 vUv;uniform sampler2D uPhoto,uCarte,uSim,uO;uniform vec2 uEcran,uLum;uniform float uRevele,uDepart,uFond,uForce;${TRAME}
      void main(){
        vec4 ph=texture2D(uPhoto,vUv);vec3 k=texture2D(uCarte,vUv).rgb;
        // Lumière de contour : la pente du volume, face à l'onde, sur une bande étroite du bord.
        vec2 e=vec2(.007);vec2 n=-vec2(texture2D(uCarte,vUv+vec2(e.x,0.)).r-texture2D(uCarte,vUv-vec2(e.x,0.)).r,texture2D(uCarte,vUv+vec2(0.,e.y)).r-texture2D(uCarte,vUv-vec2(0.,e.y)).r);
        // Direction lue sur la silhouette floue : continue, sans cassure le long du tissu.
        vec2 h=vec2(.012);vec2 na=-vec2(texture2D(uO,vUv+vec2(h.x,0.)).g-texture2D(uO,vUv-vec2(h.x,0.)).g,texture2D(uO,vUv+vec2(0.,h.y)).g-texture2D(uO,vUv-vec2(0.,h.y)).g);
        vec2 l=normalize(uLum);float face=max(0.,dot(normalize(na*4.+n*.5+1e-5),l));float bas=smoothstep(.0,.3,vUv.y);
        float liser=pow(k.b,.85)*pow(face,1.3)*1.05+pow(k.b,.3)*pow(face,2.4)*.16;
        vec3 lumi=vec3(.10,.46,1.)*liser*uForce*bas;
        vec3 vrai=ph.rgb+lumi*(1.-ph.rgb*.55);
        vec2 g=vec2(${COL}.,${RANGS}.);vec2 c=(fract(vUv*g)-.5);vec2 ci=(floor(vUv*g)+.5)/g;
        float lc=texture2D(uCarte,ci).g;float ac=texture2D(uPhoto,ci).a;
        vec4 s=texture2D(uSim,gl_FragCoord.xy/uEcran);float touche=smoothstep(.10,.42,s.b+s.r*.4);
        float vague=clamp(uRevele*1.8-((1.-vUv.x)*.45+(1.-vUv.y)*.3),0.,1.)*(1.-touche);
        float d=length(c),w=fwidth(d)+.01,t=taille(lc);
        float net=smoothstep(d-w,d+w,mix(t*.2,.8,vague))*step(.001,vague);
        float point=smoothstep(t+w,t-w,d)*step(.5,ac)*step(.0001,uRevele)*step(.012,lc);
        // Le front de l'onde brûle un instant en passant.
        float front=smoothstep(0.,.25,vague)*smoothstep(1.,.5,vague)*(1.-touche);
        vec3 pose=mix(bleu(lc),texture2D(uPhoto,ci).rgb*1.35,.75);vec3 dot0=mix(pose,bleu(lc),touche);
        vec3 col=mix(dot0*(1.+front*.35),vrai,net);float a=max(point,net*ph.a);a=mix(a,ph.a,step(.999,vague));col=mix(col,vrai,step(.999,vague));
        float fo=ph.a*uFond;col=mix(vec3(.05,.043,.042),col,a/max(a+fo*(1.-a),.001));a=a+fo*(1.-a);
        gl_FragColor=vec4(col,a*(1.-uDepart));}` });
    this.mp = new Mesh(new PlaneGeometry(RATIO, 1, 88, 90), this.photo);
    const n = COL * RANGS, g = new BufferGeometry(), uv = new Float32Array(n * 3), al = new Float32Array(n * 4);
    for (let i = 0; i < n; i++) { uv.set([((i % COL) + 0.5) / COL, (Math.floor(i / COL) + 0.5) / RANGS, 0], i * 3); al.set([Math.random(), Math.random(), Math.random(), Math.random()], i * 4); }
    g.setAttribute('position', new BufferAttribute(uv, 3)); g.setAttribute('aA', new BufferAttribute(al, 4));
    const coul = couleurs.map((c) => new Color().setStyle(c, ''));
    for (const plan of [-1, 1]) {
      const m = new ShaderMaterial({ transparent: true, depthWrite: false, depthTest: false,
        uniforms: { ...communs, uPhoto: { value: photo }, uForme: { value: 0 }, uRevele: { value: 0 }, uDepart: { value: 0 }, uT: { value: 0 }, uVue: { value: new Vector2() }, uPx: { value: 1 }, uPlan: { value: plan }, uCoul: { value: coul } },
        vertexShader: `attribute vec4 aA;uniform sampler2D uCarte,uPhoto;uniform float uForme,uRevele,uDepart,uT,uPx,uPlan,uForce;uniform vec2 uVue,uLum;uniform vec3 uCoul[5];varying vec3 vC;varying float vO,vF;${TRAME}
        void main(){
          vec2 uv0=position.xy;vec3 k=texture2D(uCarte,uv0).rgb;float a=step(.5,texture2D(uPhoto,uv0).a);
          float orb=step(.984,aA.w);
          vec3 but=vec3((uv0-.5)*vec2(${RATIO.toFixed(5)},1.),(k.r-.4)*mix(.34,${RELIEF},smoothstep(.72,1.,uForme)));
          vec3 dep=vec3((aA.xy-.5)*uVue*1.25,(aA.z-.5)*1.7*smoothstep(0.,.3,uForme));
          // Le tourbillon : une spirale autour de lui, plus serrée à mesure qu'elle approche.
          float e=clamp(uForme*1.75-aA.w*.5-(1.-uv0.x)*.2,0.,1.);
          float ang=aA.z*6.283+uT*.35+e*7.+aA.y*1.4;float ray=mix(1.05,.12,e*e)*(.55+aA.x*.7);
          vec3 spi=vec3(cos(ang)*ray,(uv0.y-.5)*mix(1.5,1.,e)+sin(ang*1.3+aA.x*6.)*.10*(1.-e),sin(ang)*ray);
          float entre=smoothstep(0.,.34,e),fin=smoothstep(.5,1.,e);
          vec3 p=mix(mix(dep,spi,entre),but,fin);
          // Quelques-uns ne se posent jamais : ils restent en orbite, devant et derrière lui.
          float voie=step(.42,aA.y),ao=aA.x*6.283+uT*mix(.20,-.13,voie),ro=mix(.50,.72,voie)+(aA.z-.5)*.035;
          vec3 po=vec3(cos(ao)*ro*1.12,mix(-.17,-.05,voie)+cos(ao+mix(.5,2.4,voie))*mix(.10,.17,voie)+(fract(aA.z*7.)-.5)*.022,sin(ao)*ro);
          p=mix(p,po,orb*smoothstep(.3,.9,uForme));
          float s=uDepart*(.4+aA.w);float ad=s*2.2;p+=vec3((aA.x-.5)*1.6,(aA.y-.35)*1.5,aA.z*1.8)*s*s;p.xz=mat2(cos(ad),-sin(ad),sin(ad),cos(ad))*p.xz;
          int c=int(min(4.,floor(aA.x*5.)));vec3 proj=c==0?uCoul[0]:c==1?uCoul[1]:c==2?uCoul[2]:c==3?uCoul[3]:uCoul[4];
          float eclat=.45+.75*max(0.,dot(normalize(vec3(p.x,p.y*.4,p.z*.6)+1e-4),normalize(vec3(uLum,.5))));
          // En se posant, chaque point quitte le bleu pour la couleur de la photo : son visage, pas un masque.
          vec3 peau=texture2D(uPhoto,uv0).rgb*1.35;vC=mix(proj*mix(1.,eclat,entre),mix(bleu(k.g),peau,smoothstep(.55,1.,fin)*.75),fin);vC=mix(vC,vec3(.30,.60,1.)*eclat,orb*fin);
          gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
          float t=mix(.34+.5*aA.y,taille(k.g),fin)*2.;t=mix(t,.7+2.1*pow(fract(aA.z*13.),3.),orb);
          float pose=mix(1.,a*step(.012,k.g),smoothstep(.25,.8,fin))*(1.-step(.0001,uRevele)*step(.98,fin));
          vO=mix(pose,1.,orb)*(1.-smoothstep(.75,1.,uDepart))*smoothstep(0.,.05,uForme);
          // Les points proches grossissent et deviennent flous, les lointains s'éteignent.
          vF=clamp(p.z*1.4,0.,1.)*(1.-fin*(1.-orb));vO*=mix(1.,.55,vF)*mix(1.,.45,clamp(-p.z*1.2,0.,1.)*(1.-fin*(1.-orb)));
          // Jamais sur le visage.
          vec2 vis=(p.xy-vec2(-.012,.24))/vec2(.17,.24);if(orb>.5&&p.z>0.)vO*=smoothstep(.9,1.4,length(vis));
          gl_PointSize=min(t*uPx/gl_Position.w,60.*uPx/6.);
          if(vO<.01||p.z*uPlan<0.)gl_Position=vec4(9.);}`,
        fragmentShader: `varying vec3 vC;varying float vO,vF;void main(){float d=length(gl_PointCoord-.5);float w=fwidth(d)*1.4+vF*.32;gl_FragColor=vec4(vC,smoothstep(.5,.5-w,d)*vO);}` });
      const p = new Points(g, m); p.frustumCulled = false; p.renderOrder = plan; this.pts.push(m); this.pp.push(p);
    }
    this.pivot.add(this.om, this.pp[0], this.mp, this.pp[1]);
  }
  static async charger(env: Texture, couleurs: string[]) {
    const l = new TextureLoader(), t = await Promise.all(['effi', 'carte', 'ombre'].map((n) => l.loadAsync(`/portrait/${n}.webp`)));
    t[0].anisotropy = 4; return new Portrait(env, t[0], t[1], t[2], couleurs);
  }
  rendre(r: WebGLRenderer, dt: number, souffle: number) {
    if (!this.cible) { super.rendre(r, dt, souffle); return; }
    const a = this.photo.uniforms, v = this.cible; this.t += dt;
    // La lumière tourne lentement autour de lui, toujours du même côté, et suit un peu le pointeur.
    this.pulse *= Math.exp(-dt * 1.6);
    this.cd += (this.cote - this.cd) * (1 - Math.exp(-dt * 2.5)); this.lum.value.set(this.cd, 0.25 + Math.sin(this.t * 0.55) * 0.75 - page.py * 0.5); this.force.value = 0.72 + 0.22 * Math.sin(this.t * 1.1) + this.pulse * 1.1;
    a.uSim.value = this.sim; a.uEcran.value.set(page.L * this.dpr, page.H * this.dpr); a.uRevele.value = this.revele; a.uDepart.value = Math.min(1, this.depart * 5);
    a.uFond.value = Math.min(1, Math.max(0, (this.forme - 0.82) / 0.15));
    (this.om.material as ShaderMaterial).uniforms.uA.value = a.uFond.value * (1 - a.uDepart.value) * this.ombre;
    for (const m of this.pts) {
      const b = m.uniforms; b.uForme.value = this.forme; b.uDepart.value = this.depart; b.uRevele.value = this.revele; b.uT.value = this.t; b.uVue.value.set(page.L / v.s, page.H / v.s);
      b.uPx.value = (v.s * this.dpr * v.d) / RANGS;
    }
    this.mp.visible = this.forme > 0.82 && this.depart < 0.2; this.om.visible = this.mp.visible;
    super.rendre(r, dt, souffle);
  }
}
