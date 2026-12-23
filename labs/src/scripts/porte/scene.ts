// La porte : trois plans posés l'un sur l'autre, le décor, sa photo, puis la table et le tambour.
// Le décor et le premier plan viennent de Cycles (une image par lumière) et passent par l'étalonnage de la table.
// Sa photo, elle, n'est jamais étalonnée : ses pixels arrivent tels quels à l'écran.
import { LinearFilter, LinearMipmapLinearFilter, Mesh, NoBlending, OrthographicCamera, PlaneGeometry, Scene, ShaderMaterial, Texture, Vector2, Vector3, Vector4, WebGLRenderer } from 'three';
import { AGX, HDR } from '../table/shaders';
import { CADRE, DOSE, ECART_MAX, PARALLAXE, PHOTO, type Vue } from './reglages';

/** porte.json, livré avec les passes. A : échelle d'encodage par lumière ; sur : marge des rendus autour du cadre ; etal : étalonnage de l'artiste. */
export type PorteJ = { A: { ciel: number; porte: number; lampe: number }; sur: number; etal: { EXPO: number; PUISS: number; SAT: number; VIGN: number; GRAIN: number } };
const LUMIERES = ['ciel', 'porte', 'lampe'] as const;

/**
 * Passes attendues dans `dossier` : {k|m}-{fond|devant}-{ciel|porte|lampe}.avif et {k|m}-devant-alpha.avif.
 * `fond` : mur, porte, battant et son ombre (corps invisible à la caméra). `devant` : table, tambour, lampe.
 */
export async function creerPorte(toile: HTMLCanvasElement, { dossier = '/porte', pres = false } = {}) {
  const vue: Vue = innerWidth < innerHeight * 0.85 ? 'M' : 'K', v = vue.toLowerCase(), C = CADRE[vue];
  const rep = await fetch(`${dossier}/porte.json`); if (!rep.ok || !rep.headers.get('content-type')?.includes('json')) throw new Error('décor de la porte pas encore livré'); const J = (await rep.json()) as PorteJ;
  const r = new WebGLRenderer({ canvas: toile, antialias: false, powerPreference: 'high-performance' });
  const tex = async (u: string, mult: 'none' | 'premultiply' = 'none') => {
    const q = await fetch(u); if (!q.ok) throw new Error(`${u} : ${q.status}`); const b = await createImageBitmap(await q.blob(), { imageOrientation: 'flipY', premultiplyAlpha: mult, colorSpaceConversion: 'none' });
    const t = new Texture(b as unknown as HTMLImageElement); t.flipY = false; t.generateMipmaps = true; t.minFilter = LinearMipmapLinearFilter; t.magFilter = LinearFilter; t.anisotropy = 4; t.needsUpdate = true; return t; };
  // Tout ou rien : si le premier plan manque, rien ne s'affiche, et la photo ne peut pas se montrer sans le tambour devant elle.
  const [fond, devant, alpha, photo] = await Promise.all([Promise.all(LUMIERES.map((l) => tex(`${dossier}/${v}-fond-${l}.avif`))), Promise.all(LUMIERES.map((l) => tex(`${dossier}/${v}-devant-${l}.avif`))), tex(`${dossier}/${v}-devant-alpha.avif`), tex(PHOTO.fichier, 'premultiply')]);

  const e = { px: 0, py: 0, lx: 0, ly: 0, /** 0 = toute la scène au noir, lui compris ; 1 = la photo exacte. */ montee: 1 };
  const m = new ShaderMaterial({ blending: NoBlending, depthTest: false, depthWrite: false, vertexShader: 'void main(){gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: `
precision highp float;uniform sampler2D uF[3],uD[3],uAl,uP;uniform vec3 uA,uDose;uniform vec4 uEtal,uCadre,uLui;uniform vec2 uR,uDMur,uDLui,uDDev;uniform float uSur,uGrain,uMontee,uT;
${HDR}${AGX}
float hz(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
vec2 rendu(vec2 q){return (q-.5)/uSur+.5;}
void main(){vec2 s=vec2(gl_FragCoord.x,uR.y-gl_FragCoord.y);
  // s : pixels d'écran depuis le haut à gauche ; uCadre : où tombe le cadre de référence.
  vec2 a=(s-uDMur-uCadre.xy)/uCadre.zw,b=(s-uDDev-uCadre.xy)/uCadre.zw,p=(s-uDLui-uLui.xy)/uLui.zw;a=rendu(vec2(a.x,1.-a.y));b=rendu(vec2(b.x,1.-b.y));
  vec3 f=hdr(texture2D(uF[0],a).rgb,uA.x)*uDose.x+hdr(texture2D(uF[1],a).rgb,uA.y)*uDose.y+hdr(texture2D(uF[2],a).rgb,uA.z)*uDose.z;
  vec3 d=hdr(texture2D(uD[0],b).rgb,uA.x)*uDose.x+hdr(texture2D(uD[1],b).rgb,uA.y)*uDose.y+hdr(texture2D(uD[2],b).rgb,uA.z)*uDose.z;
  vec2 c=(s-uCadre.xy)/uCadre.zw-.5;float vi=1.-uEtal.w*(c.x*c.x*1.1+c.y*c.y);
  vec3 o=agx(f*uEtal.x*vi);float g=(hz(s+fract(uT)*61.)+hz(s+fract(uT)*37.+7.)-1.)*2.2*uGrain;
  float l=dot(o,vec3(.333));o+=g*(.35+2.6*l*(1.-l));
  // Lui : déjà multiplié par sa transparence, jamais recoloré, sans grain.
  if(p.x>0.&&p.y>0.&&p.x<1.&&p.y<1.){vec4 q=texture2D(uP,vec2(p.x,1.-p.y),-.6);o=o*(1.-q.a)+q.rgb;}
  vec3 t=agx(d*uEtal.x*vi);l=dot(t,vec3(.333));t+=g*(.35+2.6*l*(1.-l));o=mix(o,t,texture2D(uAl,b).r);
  gl_FragColor=vec4(o*uMontee,1.);}`, uniforms: {
    uF: { value: fond }, uD: { value: devant }, uAl: { value: alpha }, uP: { value: photo }, uA: { value: new Vector3(J.A.ciel, J.A.porte, J.A.lampe) }, uDose: { value: new Vector3(DOSE.ciel, DOSE.porte, DOSE.lampe) }, uEtal: { value: new Vector4(J.etal.EXPO, J.etal.PUISS, J.etal.SAT, J.etal.VIGN) }, uGrain: { value: J.etal.GRAIN },
    uSur: { value: J.sur }, uCadre: { value: new Vector4() }, uLui: { value: new Vector4() }, uR: { value: new Vector2() }, uDMur: { value: new Vector2() }, uDLui: { value: new Vector2() }, uDDev: { value: new Vector2() }, uMontee: { value: 1 }, uT: { value: 0 } } });
  const sc = new Scene(), q = new Mesh(new PlaneGeometry(2, 2), m); q.frustumCulled = false; sc.add(q); const cam = new OrthographicCamera();
  let dpr = 1;
  function taille() {
    dpr = Math.min(devicePixelRatio || 1, 2); r.setPixelRatio(dpr); r.setSize(innerWidth, innerHeight, false); const L = innerWidth * dpr, H = innerHeight * dpr;
    // Le cadre couvre l'écran ; sa photo suit la même échelle, calée sur l'axe du corps et les yeux.
    const k = Math.max(L / C.l, H / C.h), x = (L - C.l * k) / 2, y = (H - C.h * k) / 2, z = (pres ? C.pres : C.echelle) * k, u = m.uniforms; u.uR.value.set(L, H); u.uCadre.value.set(x, y, C.l * k, C.h * k);
    u.uLui.value.set(x + C.axe * k - (PHOTO.axe - PHOTO.origine[0]) * z, y + C.yeux * k - (PHOTO.yeux - PHOTO.origine[1]) * z, PHOTO.l * z, PHOTO.h * z);
  }
  function image(dt: number) {
    e.lx += (e.px - e.lx) * (1 - Math.exp(-dt * 3)); e.ly += (e.py - e.ly) * (1 - Math.exp(-dt * 3));
    const f = (vue === 'M' ? 0.5 : 1) * dpr, u = m.uniforms, pose = (c: Vector2, n: number) => c.set(-e.lx * n * f, -e.ly * n * f * 0.4), lui = Math.max(PARALLAXE.lui, PARALLAXE.devant - ECART_MAX);
    pose(u.uDMur.value, PARALLAXE.mur); pose(u.uDLui.value, lui); pose(u.uDDev.value, PARALLAXE.devant); u.uMontee.value = e.montee; u.uT.value += dt; r.render(sc, cam);
  }
  taille(); addEventListener('resize', taille);
  return { image, e, vue };
}
