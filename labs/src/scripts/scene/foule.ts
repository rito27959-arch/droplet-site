// Deux nuées calculées dans le shader, en pixels d'écran :
//   Foule : 100 000 points, une personne chacun, allumés de voisin en voisin ;
//   Blocs : les morceaux d'un fichier, qui volent d'un appareil à l'autre.
import { BufferAttribute, BufferGeometry, Camera, Points, Scene, ShaderMaterial, Vector2, type WebGLRenderer } from 'three';
import { page } from '../bus';

class Nuee {
  protected scene = new Scene(); protected cam = new Camera(); m: ShaderMaterial; actif = false;
  constructor(n: number, uniforms: Record<string, { value: unknown }>, vert: string, frag: string) {
    const g = new BufferGeometry(), a = new Float32Array(n); for (let i = 0; i < n; i++) a[i] = i;
    g.setAttribute('position', new BufferAttribute(a, 1));
    this.m = new ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, uniforms: { uRes: { value: new Vector2() }, uT: { value: 0 }, uDpr: { value: 1 }, ...uniforms }, vertexShader: vert, fragmentShader: frag });
    const p = new Points(g, this.m); p.frustumCulled = false; this.scene.add(p);
  }
  rendre(r: WebGLRenderer, dt: number, dpr: number) { if (!this.actif) return; const u = this.m.uniforms; u.uRes.value.set(page.L, page.H); u.uT.value += dt; u.uDpr.value = dpr; r.render(this.scene, this.cam); }
}
const TETE = 'uniform vec2 uRes;uniform float uT,uDpr;float h(float n){return fract(sin(n*12.9898)*43758.5453);}vec4 px(vec2 p){return vec4(p.x/uRes.x*2.-1.,1.-p.y/uRes.y*2.,0.,1.);}';

export class Foule extends Nuee {
  /** nb : combien sont allumés ; pas : distance entre voisins (px) ; anneau : 0 nuage, 1 cercle. */
  constructor() {
    super(100000, { uNb: { value: 1 }, uPas: { value: 200 }, uAnneau: { value: 0 }, uRayon: { value: 200 }, uEtire: { value: new Vector2(1, 1) }, uCentre: { value: new Vector2(0.5, 0.5) }, uTaille: { value: 12 } },
      `${TETE}uniform float uNb,uPas,uAnneau,uRayon,uTaille;uniform vec2 uEtire,uCentre;varying float vA,vC;
      void main(){float i=position.x;float r=sqrt(i),a=i*2.3999632;vec2 q=vec2(cos(a),sin(a))*r;q+=(vec2(h(i),h(i+7.))-.5)*.75*step(.5,i);
      vec2 c=uCentre*uRes;vec2 n=c+q*uPas*uEtire;
      float b=h(i+3.)*6.28318+uT*.05*(h(i+9.)-.3);float e=(h(i+5.)+h(i+6.)-1.);vec2 o=c+vec2(cos(b),sin(b))*uRayon*(1.+e*.10*(1.+.35*sin(b*3.-uT)));
      float k=clamp(uAnneau*1.7-h(i+11.)*.7,0.,1.);k=k*k*(3.-2.*k);vec2 p=mix(n,o,k);p+=vec2(sin(k*3.14+h(i)*6.),cos(k*3.14+h(i)*9.))*sin(k*3.14159)*uRes.y*.10;
      float on=smoothstep(0.,1.,(uNb-i)/max(1.,uNb*.12));float onde=.5+.5*sin(r*.11*(200./max(uPas,8.))*.35-uT*2.2);
      gl_Position=on<=0.?vec4(9.):px(p);float frais=1.-on;vC=clamp(frais+onde*.35*(1.-k),0.,1.);
      vA=on*mix(.45+.55*onde,.8,k);gl_PointSize=max(1.5,uTaille*(.7+.5*h(i+2.))*(1.+frais*1.6))*uDpr;}`,
      'varying float vA,vC;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(mix(vec3(.10,.46,1.),vec3(.88,.94,1.),vC),smoothstep(.5,.32,d)*vA);}');
  }
}
export class Blocs extends Nuee {
  /** n : blocs partis ; de, vers : appareils ; case : pas de la grille d'arrivée (px). */
  constructor() {
    super(96, { uN: { value: 0 }, uDe: { value: new Vector2() }, uVers: { value: new Vector2() }, uCase: { value: 20 }, uCol: { value: 12 }, uFige: { value: 0 } },
      `${TETE}uniform float uN,uCase,uCol,uFige;uniform vec2 uDe,uVers;varying float vA,vC;
      void main(){float i=position.x;float e=clamp((uN-i)/15.,0.,1.);float k=e*e*(3.-2.*e);vec2 b=uVers+vec2(mod(i,uCol)-(uCol-1.)*.5,floor(i/uCol)-(96./uCol-1.)*.5)*uCase;
      vec2 p=mix(uDe,b,k);p.y-=sin(k*3.14159)*uRes.y*(.16+.12*h(i));p+=vec2(sin(uT*1.6+i),cos(uT*1.3+i*2.))*uRes.y*.006*sin(k*3.14159);
      gl_Position=px(p);vA=smoothstep(0.,.04,e);vC=uFige*step(.001,e)*step(e,.999);gl_PointSize=uCase*mix(.95,.72,k)*(1.+vC*.12*sin(uT*5.+i))*uDpr;}`,
      'varying float vA,vC;void main(){float d=length(gl_PointCoord-.5);vec3 c=mix(vec3(1.),vec3(.45,.68,1.),vC);gl_FragColor=vec4(c,smoothstep(.5,.45,d)*vA);}');
  }
}
