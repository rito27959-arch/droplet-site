// Le portrait d'Effi : sa photo, posée telle quelle. Ni teinte, ni liseré, ni volume, ni mouvement propre.
// Seuls la place, l'échelle et le fondu changent. Provisoire : la scène de la porte (scripts/porte) le remplacera.
import { LinearMipmapLinearFilter, Mesh, PlaneGeometry, ShaderMaterial, CustomBlending, OneFactor, OneMinusSrcAlphaFactor, TextureLoader, type Texture, type WebGLRenderer } from 'three';
import { Acteur } from './acteurs';

// Le buste est coupé au-dessus du logo du polo : ce bord bas doit toujours rester hors de l'écran.
const FICHIER = '/portrait/effi-buste.webp', RATIO = 1040 / 945, AXE = 55 / 945; // l'axe du corps est à 55 px à gauche du milieu

export class Portrait extends Acteur {
  private photo: ShaderMaterial; private om: ShaderMaterial;
  /** 0 = absent, 1 = la photo exacte. */
  alpha = 0; ombre = 1;
  constructor(env: Texture, photo: Texture) {
    super(env);
    const m = (vertexShader: string, fragmentShader: string) => new ShaderMaterial({ transparent: true, depthWrite: false, depthTest: false, blending: CustomBlending, blendSrc: OneFactor, blendDst: OneMinusSrcAlphaFactor, uniforms: { uP: { value: photo }, uA: { value: 0 } }, vertexShader, fragmentShader });
    // La texture est déjà multipliée par sa transparence : pas de frange au bord des cheveux.
    this.photo = m('varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', 'varying vec2 vUv;uniform sampler2D uP;uniform float uA;void main(){gl_FragColor=texture2D(uP,vUv)*uA;}');
    // Son ombre tombe sur le décor derrière lui, vers la droite et vers le bas : la lumière de la photo vient de la gauche.
    this.om = m('varying vec2 vUv;void main(){vUv=uv-vec2(.05,-.02);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', `varying vec2 vUv;uniform sampler2D uP;uniform float uA;void main(){float a=0.;for(int i=0;i<8;i++){float t=float(i)*.785;a+=textureLod(uP,clamp(vUv+vec2(cos(t),sin(t))*.022,.002,.998),5.).a;}gl_FragColor=vec4(0.,0.,0.,a/8.*.5*uA*smoothstep(0.,.05,vUv.x)*smoothstep(1.,.95,vUv.x));}`);
    const g = new PlaneGeometry(RATIO, 1), o = new Mesh(g, this.om), p = new Mesh(g, this.photo); o.renderOrder = -1; o.position.x = p.position.x = AXE; this.pivot.add(o, p);
  }
  static async charger(env: Texture) {
    const t = await new TextureLoader().loadAsync(FICHIER); t.anisotropy = 4; t.premultiplyAlpha = true; t.generateMipmaps = true; t.minFilter = LinearMipmapLinearFilter; return new Portrait(env, t);
  }
  // Il ne respire pas et ne se tourne pas : une photo reste une photo.
  rendre(r: WebGLRenderer, dt: number) { this.photo.uniforms.uA.value = this.alpha; this.om.uniforms.uA.value = this.alpha * this.ombre; this.pivot.visible = this.alpha > 0.001; super.rendre(r, dt, 0); }
}
