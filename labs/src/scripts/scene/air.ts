// L'air du voyage : des points de trame en suspension, que l'on dépasse en
// avançant. Tout le mouvement est calculé dans le shader.
import { BufferAttribute, BufferGeometry, Camera, Color, Points, Scene, ShaderMaterial, type WebGLRenderer } from 'three';
import { page } from '../bus';
const N = 190;
export class Air {
  private scene = new Scene(); private cam = new Camera(); private m: ShaderMaterial; private pts: Points;
  private a = 0; avance = 0; force = 1; pres = 1;
  constructor() {
    const g = new BufferGeometry(), p = new Float32Array(N * 3), a = new Float32Array(N);
    for (let i = 0; i < N; i++) { p.set([Math.random() * 2 - 1, Math.random() * 2 - 1, Math.random()], i * 3); a[i] = Math.random(); }
    g.setAttribute('position', new BufferAttribute(p, 3)); g.setAttribute('aA', new BufferAttribute(a, 1));
    this.m = new ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false,
      uniforms: { uZ: { value: 0 }, uT: { value: 0 }, uR: { value: 1 }, uPx: { value: 1 }, uPlan: { value: 0 }, uPres: { value: 1 }, uF: { value: 0 }, uC1: { value: new Color().setStyle('#0a6cff', '') }, uC2: { value: new Color().setStyle('#15110e', '') }, uP: { value: [0, 0] } },
      vertexShader: `attribute float aA;uniform float uZ,uT,uR,uPx,uPlan,uF,uPres;uniform vec2 uP;varying float vA,vC;
      void main(){float z=fract(position.z-uZ)*4.2+.18;bool pres=z<1.1;
      vec2 q=position.xy*vec2(uR,1.)*2.6+vec2(sin(uT*.2+aA*40.),cos(uT*.17+aA*30.))*.05;
      q-=uP*.05;gl_Position=vec4(q/z*vec2(1./uR,1.)*1.1,0.,1.);
      vA=smoothstep(.18,.6,z)*smoothstep(4.3,2.4,z)*(pres?.5*uPres:.5)*uF;if((uPlan>.5)!=pres)vA=0.;if(vA<=0.)gl_Position=vec4(9.);
      vC=step(.35,fract(aA*7.3));gl_PointSize=min(9.,max(2.6,(6.+aA*13.)/z))*uPx;}`,
      fragmentShader: `varying float vA,vC;uniform vec3 uC1,uC2;void main(){float d=length(gl_PointCoord-.5);float a=smoothstep(.5,.44,d)*vA;if(a<.01)discard;gl_FragColor=vec4(mix(uC2,uC1,vC),a);}` });
    this.pts = new Points(g, this.m); this.pts.frustumCulled = false; this.scene.add(this.pts);
  }
  avancer(dt: number, dpr: number) {
    const u = this.m.uniforms; this.a += (this.avance - this.a) * (1 - Math.exp(-dt * 7));
    u.uT.value += dt; u.uZ.value = this.a * 0.34 + u.uT.value * 0.006 + page.elan;
    u.uR.value = page.L / page.H; u.uPx.value = dpr; u.uP.value = [page.px, -page.py];
    u.uPres.value += (this.pres - u.uPres.value) * (1 - Math.exp(-dt * 5));
    u.uF.value += (this.force - u.uF.value) * (1 - Math.exp(-dt * 5));
    (u.uC2.value as Color).lerp(new Color().setStyle(page.ton === 'jour' ? '#15110e' : '#f3eee6', ''), 1 - Math.exp(-dt * 5));
    (u.uC1.value as Color).lerp(new Color().setStyle(page.ton === 'bleu' ? '#15110e' : page.ton === 'nuit' ? '#4d8dff' : '#0a6cff', ''), 1 - Math.exp(-dt * 5));
  }
  rendre(r: WebGLRenderer, plan: 0 | 1) { if (this.m.uniforms.uF.value < 0.01) return; this.m.uniforms.uPlan.value = plan; r.render(this.scene, this.cam); }
}
