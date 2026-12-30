// La porte : trois plans posés l'un sur l'autre, le décor, sa photo, puis la table et le tambour.
// Le décor et le premier plan viennent de Cycles et passent par l'étalonnage de la table.
// Sa photo, elle, n'est jamais étalonnée ni éclairée : un seul fondu, le même pour tous ses pixels, la mène du noir à ses valeurs exactes.
import { LinearFilter, LinearMipmapLinearFilter, Mesh, NoBlending, OrthographicCamera, PlaneGeometry, Scene, ShaderMaterial, Texture, Vector2, Vector3, Vector4, WebGLRenderer } from 'three';
import { AGX, HDR } from '../table/shaders';
import { AVANCE, CADRE, PARALLAXE, PHOTO, RETRAIT, TEMPS, type Vue } from './reglages';

/** porte.json, livré avec les passes. A : échelle d'encodage ; sur : marge des rendus autour du cadre ; etal : étalonnage de l'artiste. */
export type PorteJ = { A: { calme: number; lampe: number; halo: number }; sur: number; etal: { EXPO: number; PUISS: number; SAT: number; VIGN: number; GRAIN: number } };
const doux = (x: number) => { const t = Math.min(1, Math.max(0, x)); return t * t * (3 - 2 * t); }, part = (t: number, [a, b]: number[]) => (t - a) / (b - a);
export const vueDe = (): Vue => (innerWidth < innerHeight * 0.85 ? 'M' : 'K');

/** Où tombe la flamme au départ, dans une toile de l sur h : [x, y, échelle]. Le noir à la lampe du voyage y conduit la sienne. */
export function flammeDepart(l: number, h: number) { const K = vueDe() === 'K', C = CADRE[vueDe()], k = Math.max(l / C.l, h / C.h), z = C.large; return [(l - C.l * k) * (K ? 0 : 0.5) + k * (C.cx * (1 - z) + C.flamme[0] * z + C.dx), (K ? (h - C.h * k) * 0.4 : 0) + k * (C.cy * (1 - z) + C.flamme[1] * z), k * z]; }

/** Passes, par vue (k ou m) : fond-{calme|lampe|halo|ombre}, devant-{calme|lampe|alpha}. « lampe » porte tout ce qui vacille. */
export async function creerPorte(toile: HTMLCanvasElement, dossier = '/porte') {
  const vue = vueDe(), v = vue.toLowerCase(), C = CADRE[vue];
  const rep = await fetch(`${dossier}/porte.json`); if (!rep.ok || !rep.headers.get('content-type')?.includes('json')) throw new Error('décor de la porte pas encore livré'); const J = (await rep.json()) as PorteJ;
  const origine = new Map<Texture, () => Promise<ImageBitmap>>();
  const tex = async (u: string, mult: 'none' | 'premultiply' = 'none') => {
    const q = await fetch(u); if (!q.ok) throw new Error(`${u} : ${q.status}`); const f = await q.blob(), lire = () => createImageBitmap(f, { imageOrientation: 'flipY', premultiplyAlpha: mult, colorSpaceConversion: 'none' }), b = await lire();
    const t = new Texture(b as unknown as HTMLImageElement); t.flipY = false; t.generateMipmaps = true; t.minFilter = LinearMipmapLinearFilter; t.magFilter = LinearFilter; t.anisotropy = 4; t.needsUpdate = true; origine.set(t, lire); return t; };
  // Tout ou rien : si le premier plan manque, rien ne s'affiche, et la photo ne peut pas se montrer sans le tambour devant elle.
  const [fc, fl, fh, fo, dc, dl, da, photo] = await Promise.all([...['fond-calme', 'fond-lampe', 'fond-halo', 'fond-ombre', 'devant-calme', 'devant-lampe', 'devant-alpha'].map((n) => tex(`${dossier}/${v}-${n}.avif`)), tex(PHOTO.fichier, 'premultiply')]);
  const r = new WebGLRenderer({ canvas: toile, antialias: false, powerPreference: 'high-performance' });

  const e = { px: 0, py: 0, lx: 0, ly: 0, t: 0, /** L'image fixe : cadre validé par le fondateur, sans parallaxe ni flamme qui vacille. Vaut l'agrandissement, 0 si la scène vit. */ fige: 0, /** Dans le voyage, la lampe éclaire déjà le mur quand on se retourne : avance de sa lumière sur lui, en secondes. */ avanceL: 0, /** Dans le voyage, le défilement conduit t ; la flamme garde sa propre horloge. */ conduit: false, h: 0, /** Hauteur prise par le texte en bas de l'écran, en px CSS (téléphone). */ texte: 0 };
  const m = new ShaderMaterial({ blending: NoBlending, depthTest: false, depthWrite: false, vertexShader: 'void main(){gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: `
precision highp float;uniform sampler2D uFC,uFL,uFH,uFO,uDC,uDL,uAl,uP;uniform vec3 uA,uRMur,uRDev;uniform vec4 uEtal,uCadre,uMur,uDev,uLui;uniform vec2 uR,uL,uFl,uOmb,uFront;uniform float uSur,uGrain,uPhoto,uT,uVac,uBraise,uSouffle;
${HDR}${AGX}
float hz(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
vec2 rendu(vec2 q){q=(q-.5)/uSur+.5;return vec2(q.x,1.-q.y);}
// La lumière part de la flamme et s'ouvre en rond, le bord très fondu. Ce qui brille dans le rendu (arêtes du bois, grain du crépi) la prend d'abord.
float jour(vec2 q,float pres,float relief){float d=length(q-uFl)*pres,x=max((uFront.x-d)/(uFront.y+.8*d),0.);x=clamp(x*(1.+relief),0.,1.);return pow(x*x*(3.-2.*x),1.5);}
float relief(sampler2D s,vec2 q){float n=dot(texture2D(s,q).rgb,vec3(.333)),m=dot(texture2D(s,q,5.).rgb,vec3(.333));return clamp((n/max(m,.02)-1.)*2.2,-.45,.6);}
float braise(vec2 q){vec2 d=(q-uFl)/vec2(58.,92.);return uBraise*exp(-dot(d,d));}
void main(){vec2 s=vec2(gl_FragCoord.x,uR.y-gl_FragCoord.y);
  // s : pixels d'écran depuis le haut à gauche ; a, b : le même point dans le cadre de référence de chaque plan (0 à 1).
  vec2 a=(s-uMur.xy)/uMur.zw,b=(s-uDev.xy)/uDev.zw,p=(s-uLui.xy)/uLui.zw,c=(s-uCadre.xy)/uCadre.zw-.5;
  float vi=1.-uEtal.w*(c.x*c.x*1.1+c.y*c.y),br=braise(b*uL),l;
  // Mur : ciel et pièce, puis la lampe coupée par son ombre, qui suit la flamme. Le halo, lui, reste autour de la lampe.
  vec2 ua=rendu(a);float j=jour(a*uL,1.,relief(uFL,ua));vec3 f=hdr(texture2D(uFC,ua).rgb,uA.x)*j+hdr(texture2D(uFL,ua).rgb,uA.y)*uVac*j*texture2D(uFO,rendu(a-uOmb/uL)).r+hdr(texture2D(uFH,rendu(b)).rgb,uA.z)*uVac*max(j,br*.6);
  // La flamme ondule, le reste de la lampe ne bouge pas.
  vec2 h=b*uL-uFl,w=h/vec2(15.,30.);float cf=exp(-dot(w,w));vec2 ub=rendu(b);float k=jour(b*uL,.8,relief(uDL,ub));vec2 uf=rendu(b+vec2(uSouffle*cf*clamp(.5-h.y/40.,0.,1.),0.)/uL);
  vec3 d=hdr(texture2D(uDC,ub).rgb,uA.x)*k+hdr(texture2D(uDL,uf).rgb,uA.y)*uVac*max(k,br);
  float g=(hz(s+fract(uT)*61.)+hz(s+fract(uT)*37.+7.)-1.)*2.2*uGrain;
  vec3 o=agx(f*uEtal.x*vi)*uRMur;l=dot(o,vec3(.333));o+=g*(.35+2.6*l*(1.-l));
  // Lui : déjà multiplié par sa transparence, jamais recoloré, sans grain.
  if(p.x>0.&&p.y>0.&&p.x<1.&&p.y<1.){vec4 q=texture2D(uP,vec2(p.x,1.-p.y),-.6);o=o*(1.-q.a)+q.rgb*uPhoto;}
  vec3 t=agx(d*uEtal.x*vi);l=dot(t,vec3(.333));t*=mix(uRDev,vec3(1.),smoothstep(.62,.9,l));t+=g*(.35+2.6*l*(1.-l));o=mix(o,t,texture2D(uAl,ub).r);
  gl_FragColor=vec4(o,1.);}`, uniforms: {
    uFC: { value: fc }, uFL: { value: fl }, uFH: { value: fh }, uFO: { value: fo }, uDC: { value: dc }, uDL: { value: dl }, uAl: { value: da }, uP: { value: photo }, uA: { value: new Vector3(J.A.calme, J.A.lampe, J.A.halo) }, uEtal: { value: new Vector4(J.etal.EXPO, J.etal.PUISS, J.etal.SAT, J.etal.VIGN) }, uGrain: { value: J.etal.GRAIN }, uSur: { value: J.sur },
    uRMur: { value: new Vector3() }, uRDev: { value: new Vector3() }, uCadre: { value: new Vector4() }, uMur: { value: new Vector4() }, uDev: { value: new Vector4() }, uLui: { value: new Vector4() }, uR: { value: new Vector2() }, uL: { value: new Vector2(C.l, C.h) }, uFl: { value: new Vector2(...C.flamme) }, uOmb: { value: new Vector2() }, uFront: { value: new Vector2() }, uPhoto: { value: 1 }, uT: { value: 0 }, uVac: { value: 1 }, uBraise: { value: 0 }, uSouffle: { value: 0 } } });
  const sc = new Scene(), q = new Mesh(new PlaneGeometry(2, 2), m); q.frustumCulled = false; sc.add(q); const cam = new OrthographicCamera(), u = m.uniforms;
  let dort = false, k = 1, x = 0, y = 0, descente = 0;
  function taille() {
    if (dort) return; const l = toile.clientWidth, h = toile.clientHeight, dpr = Math.min(devicePixelRatio || 1, l < h ? 3.5 : 2, Math.sqrt((((navigator as { deviceMemory?: number }).deviceMemory ?? 6) >= 8 ? 4.8e6 : 2.6e6) / (l * h))); r.setPixelRatio(dpr); r.setSize(l, h, false); const L = toile.width, H = toile.height;
    // Le cadre couvre la toile. S'il faut couper : à droite sur ordinateur, où il n'y a que du mur ; en hauteur, un peu plus en bas.
    k = Math.max(L / C.l, H / C.h); x = (L - C.l * k) * (vue === 'K' ? 0 : 0.5); y = vue === 'K' ? (H - C.h * k) * 0.4 : 0;
    // Téléphone : la vue part du haut, puis descend juste assez pour que le tambour finisse au-dessus du texte.
    descente = vue === 'M' && e.texte ? Math.min(0, H - e.texte * dpr - (C.cy + (C.bas - C.cy) * C.large * AVANCE.devant) * k) : 0; u.uR.value.set(L, H);
  }
  const onde = (t: number) => (Math.sin(t * 1.7) + Math.sin(t * 2.9 + 1.3) + Math.sin(t * 5.3 + 0.7) * 0.6) / 2.6;
  function image(dt: number) {
    if (dort) return; if (e.conduit) e.h += dt; else e.h = e.t += dt; if (e.fige) { e.lx = e.ly = 0; } else { e.lx += (e.px - e.lx) * (1 - Math.exp(-dt * 3)); e.ly += (e.py - e.ly) * (1 - Math.exp(-dt * 3)); }
    const t = e.t, h = e.h, T = TEMPS, av = doux(part(t, T.avance)), le = doux(part(t + e.avanceL, T.leve)), vit = e.fige ? 0 : 1;
    // Chaque plan : agrandi autour du centre optique, puis décalé. Résultat : où tombe le cadre de référence.
    const de = e.fige ? 0 : descente * doux(part(t, T.descend)), plan = (z1: number, p: number) => { const z = e.fige || C.large * (1 + (z1 - 1) * av), n = p * C.bouge; return { z: z * k, x: x + k * (C.cx * (1 - z) - e.lx * n + C.dx + (e.fige ? 0 : C.glisse * av)), y: y + de + k * (C.cy * (1 - z) - e.ly * n * 0.4) }; };
    const a = plan(AVANCE.mur, PARALLAXE.mur), l = plan(AVANCE.lui, PARALLAXE.lui), d = plan(AVANCE.devant, PARALLAXE.devant), g = C.echelle * l.z;
    u.uCadre.value.set(x, y + de, C.l * k, C.h * k); u.uMur.value.set(a.x, a.y, C.l * a.z, C.h * a.z); u.uDev.value.set(d.x, d.y, C.l * d.z, C.h * d.z);
    u.uLui.value.set(l.x + C.axe * l.z - (PHOTO.axe - PHOTO.origine[0]) * g, l.y + C.yeux * l.z - (PHOTO.yeux - PHOTO.origine[1]) * g, PHOTO.l * g, PHOTO.h * g);
    // La flamme vacille ; l'ombre lui répond, et glisse à sa place pendant que la lampe se lève.
    u.uVac.value = (0.75 + 0.25 * le) * (1 + vit * (0.035 * onde(h) + 0.02 * onde(h * 3.1 + 4) + 0.1 * Math.sin(Math.PI * le) * le));
    u.uOmb.value.set((1 - le) * 26 + vit * 5 * onde(h * 0.8 + 2), (1 - le) * -14 + vit * 3 * onde(h * 1.1 + 5)); u.uSouffle.value = vit * 3.4 * onde(h * 1.6 + 9);
    u.uBraise.value = doux(part(t + e.avanceL, T.braise)) * (0.5 + 0.5 * le) * (1 + vit * 0.1 * onde(h * 2.2)); const net = C.portee * 0.11; u.uFront.value.set(le ** 1.35 * (C.portee * 2.5 + net * 2), net); u.uPhoto.value = doux(part(t, T.lui));
    const re = doux(part(t, T.retrait)), ret = (c: Vector3, [R, V, B]: number[]) => c.set(1 + (R - 1) * re, 1 + (V - 1) * re, 1 + (B - 1) * re); ret(u.uRMur.value, RETRAIT.mur); ret(u.uRDev.value, RETRAIT.devant);
    u.uT.value = e.fige ? 0 : h % 97; r.render(sc, cam);
  }
  taille(); addEventListener('resize', () => { taille(); image(0); });
  const dormir = () => { dort = true; origine.forEach((_, q) => q.dispose()); };
  const reveiller = async () => { if (!dort) return; for (const [q, lire] of origine) { q.image = (await lire()) as unknown as HTMLImageElement; q.needsUpdate = true; r.initTexture(q); } dort = false; taille(); };
  return { image, e, vue, taille, dormir, reveiller, /** Instant où le texte arrive. */ dit: () => (descente < -20 ? TEMPS.texteBas : TEMPS.texte), /** Place la scène à l'instant t (secondes). */ pose(t: number) { e.t = t; image(0); }, fin: Math.max(...Object.values(TEMPS).flat()) };
}
