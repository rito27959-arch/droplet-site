// La table : géométrie simple, lumière de Cycles projetée, étalonnage de Cycles.
import {
  DataTexture, BufferAttribute, BufferGeometry, CanvasTexture, CustomBlending, AddEquation, HalfFloatType, ImageBitmapLoader, LinearFilter, LinearMipmapLinearFilter, Matrix4, Mesh, OneFactor, OneMinusSrcAlphaFactor,
  PerspectiveCamera, PlaneGeometry, Points, Quaternion, Raycaster, Scene, ShaderMaterial, Texture, Vector2, Vector3, Vector4, WebGLRenderer, WebGLRenderTarget, NoBlending, ZeroFactor, Color,
} from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { F, R, type SceneJ } from './reglages';
import * as S from './shaders';

type Passes = { A: Record<string, number>; passes: Record<string, number[]>; zones?: Record<string, number[]> };
type Pose = { p: Vector3; q: Quaternion };
type Seg = { a: Pose | null; b: Pose; d: number; ease: (k: number) => number; arc: number; repos?: boolean; tenir?: boolean; fin?: () => void };
export type Avance = (p: number) => void;
const V3 = (a: number[]) => new Vector3(a[0], a[1], a[2]);
const borne = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const doux = (x: number) => { x = borne(x); return x * x * (3 - 2 * x); };
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

/** Télécharge en comptant les octets : la frise montre la progression réelle. */
async function telecharger(urls: string[], avance: Avance) {
  const recu = new Map<string, Blob>(), etat = urls.map(() => 0), part = () => avance(etat.reduce((a, b) => a + b, 0) / urls.length);
  await Promise.all(urls.map(async (u, i) => {
    const r = await fetch(u); if (!r.ok) throw new Error(`${u} : ${r.status}`); const n = Number(r.headers.get('content-length')) || 0;
    if (!r.body || !n) { recu.set(u, await r.blob()); etat[i] = 1; part(); return; }
    const l = r.body.getReader(), m: BlobPart[] = []; let q = 0; for (;;) { const { done, value } = await l.read(); if (done) break; m.push(value); q += value.length; etat[i] = Math.min(1, q / n); part(); }
    recu.set(u, new Blob(m, { type: r.headers.get('content-type') ?? '' })); etat[i] = 1; part();
  }));
  return recu;
}

/** cinq : la fin du voyage. La nuit, sans gros plan ni téléphone, et cinq collines qui répondent chacune à leur tour. */
/** vague : dans le voyage, la frappe de la table lance aussi la vague bleue derrière le titre. */
export type Options = { cinq?: boolean; dossier?: string; vague?: boolean };
const VAGUES = 3;

export async function creerTable(toile: HTMLCanvasElement, avance: Avance, { cinq = false, dossier = R.dossier, vague = false }: Options = {}) {
  const portrait = () => innerWidth < innerHeight * 0.85; const vue: 'K' | 'M' = portrait() ? 'M' : 'K', v = vue.toLowerCase(), D = dossier;
  const [J, P] = (await Promise.all([cinq && vue === 'M' ? 'scene-m' : 'scene', 'passes'].map((f) => fetch(`${D}/${f}.json`).then((r) => r.json())))) as [SceneJ, Passes];
  const a = (n: string) => `${D}/${v}-${n}.avif`, il = (n: string) => `${vue}-${n}` in P.passes;
  const ville = cinq ? ['ville', 'r0', 'r1', 'r2', 'r3', 'r4'].map(a) : [], collinesU = `${D}/${v}-collines.webp`, feuxU = `${D}/${v}-feux.json`, reliefU = `${D}/${v}-relief.webp`;
  const noms = ['tout-ciel', 'tout-porte', 'tout-lampe', 'table-ciel', 'table-porte', 'table-lampe'], opt = ['tout-lampeb', 'table-lampeb', 'table0-lampe', 'fin-lampe', 'fintable-lampe', 'ecran-ecran'].filter((n) => il(n) && !(cinq && /^(fin|ecran)/.test(n)));
  const xm = vue === 'M' ? '-m' : '', glbU = `${D}/scene${cinq ? xm : ''}.glb`, urls = [glbU, ...(cinq ? [...ville, collinesU, feuxU, reliefU] : [`${D}/lumieres${xm}.json`, ...(xm ? [] : [`${D}/teinte.json`]), `${D}/ville${xm}.avif`, `${D}/halo${xm}.avif`]), a('tout-alpha'), a('table-alpha'), ...[...noms, ...opt].map(a)];
  const recu = await telecharger(urls, (p) => avance(p * 0.9));
  const r = new WebGLRenderer({ canvas: toile, antialias: false, alpha: false, powerPreference: 'high-performance' }); r.autoClear = false; r.setClearColor(0, 0);
  const bl = new ImageBitmapLoader(); void bl;
  const origine = new Map<Texture, string>(); const tex = async (u: string) => { const b = await createImageBitmap(recu.get(u)!, { imageOrientation: 'flipY', premultiplyAlpha: 'none', colorSpaceConversion: 'none' }); const t = new Texture(b as unknown as HTMLImageElement); t.flipY = false; t.generateMipmaps = true; t.minFilter = LinearMipmapLinearFilter; t.anisotropy = 4; t.needsUpdate = true; r.initTexture(t); b.close(); origine.set(t, u); return t; };
  const T: Record<string, Texture> = {}; for (const n of [...noms, ...opt, 'tout-alpha', 'table-alpha']) T[n] = await tex(a(n)); if (cinq) { for (const n of ['ville', 'r0', 'r1', 'r2', 'r3', 'r4']) T[n] = await tex(a(n)); T.collines = await tex(collinesU); T.collines.generateMipmaps = false; T.collines.minFilter = LinearFilter; T.relief = await tex(reliefU); T.relief.generateMipmaps = false; T.relief.minFilter = LinearFilter; } else { T.ville = await tex(`${D}/ville${xm}.avif`); T.halo = await tex(`${D}/halo${xm}.avif`); }
  const json = async (n: string) => JSON.parse(await recu.get(`${D}/${n}.json`)!.text()); const LU = (cinq ? { teinte: [1, 1, 1], l: [] } : await json(`lumieres${xm}`)) as { r?: number[]; teinte?: number[]; ech?: number; l: number[][] }, teinte = LU.teinte ?? await json('teinte') as number[];
  // Une lumière est un disque ; sa valeur est partagée entre ses pixels (même formule que le rendu de l'artiste).
  const somme = new Map<number, number>(), aire = (r: number) => { let v = somme.get(r); if (!v) { const e = LU.ech ?? 1, q = r * e; v = 0; const n = Math.ceil(q) + 2; for (let y = -n; y <= n; y++) for (let x = -n; x <= n; x++) { const d = Math.hypot(x, y); v += Math.min(1, Math.max(0, q + 0.5 - d)) * (1 + 0.22 * Math.min(1, d / q) ** 4); } somme.set(r, v); } return v; };
  const glb = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(await recu.get(glbU)!.arrayBuffer(), '');
  avance(0.94);

  // ── Caméras ──
  const C = J[vue], oeil = V3(C.oeil), cible = V3(C.cible), champDe = (c: SceneJ['K']) => (c.ratio >= 1 ? 2 * Math.atan(18 / c.focale / c.ratio) : 2 * Math.atan(18 / c.focale));
  const projecteur = (c: SceneJ['K'], sur: number) => { const p = new PerspectiveCamera(2 * Math.atan(Math.tan(champDe(c) / 2) * sur) * 57.29578, c.ratio, 0.05, 50); p.position.copy(V3(c.oeil)); p.lookAt(V3(c.cible)); p.updateMatrixWorld(); return p; };
  const proj = projecteur(C, J.sur), uProj = new Matrix4().multiplyMatrices(proj.projectionMatrix, proj.matrixWorldInverse);
  // La ville est très loin : seule la direction du regard compte. Chaque vue a la sienne, dans son propre cadre.
  const pk = projecteur(J[vue], cinq || vue === 'M' ? J.sur : 1); pk.position.set(0, 0, 0); pk.updateMatrixWorld(); const uVille = new Matrix4().multiplyMatrices(pk.projectionMatrix, pk.matrixWorldInverse), tanK = Math.tan(champDe(J.K) / 2);

  // ── Matières peintes ──
  const flamme = V3(J.flamme), neuf = new Vector4(), dose = new Vector3(), com = {
    uProj: { value: uProj }, uDose: { value: dose }, uB: { value: 0 }, uA: { value: new Vector4(P.A.ciel, P.A.porte, P.A.lampe, P.A.ecran ?? 0.2) }, uFlamme: { value: flamme.clone().add(new Vector3(0, 0.022, 0)) },
    uCapA: { value: new Vector3() }, uCapB: { value: new Vector3() }, uCapO: { value: 0 }, uFrappe: { value: new Vector3() }, uMsg: { value: new Vector4(-1, 0, 260, 0) }, uLeve: { value: 0 }, uVib: { value: 0 }, uFris: { value: 0 }, uVerre: { value: V3(J.verre ?? [9, 9, 9]) }, uLeves: { value: new Vector2() }, uR0a: { value: new Vector3() }, uR0b: { value: new Vector3() }, uR1a: { value: new Vector3() }, uR1b: { value: new Vector3() },
    uEcranL: { value: T['ecran-ecran'] ?? null }, uEcrOn: { value: 0 }, uEcrC: { value: new Vector3(0.5, 0.95, 2.4) }, uTelA: { value: J.ecran ? V3(J.ecran[0]).add(V3(J.ecran[1])).multiplyScalar(0.5) : new Vector3(9, 9, 9) }, uTelB: { value: J.ecran ? V3(J.ecran[2]).add(V3(J.ecran[1])).sub(V3(J.ecran[0])).add(V3(J.ecran[2])).multiplyScalar(0.5) : new Vector3(9, 9, 9) }, uZoneE: { value: (() => { const z = P.zones?.[`${vue}-ecran`]; return z ? new Vector4(z[0], 1 - z[3], z[1], 1 - z[2]) : new Vector4(0, 0, 1, 1); })() },
  };
  const peindre = (couche: 'tout' | 'table', plus: Record<string, unknown> = {}) => {
    const z = P.zones?.[`${vue}-${couche === 'tout' ? 'fin' : 'fintable'}`], fin = T[couche === 'tout' ? 'fin-lampe' : 'fintable-lampe'];
    const m = new ShaderMaterial({ vertexShader: S.PEINT_V, fragmentShader: S.PEINT_F, transparent: true, blending: CustomBlending, blendEquation: AddEquation, blendSrc: OneFactor, blendDst: OneMinusSrcAlphaFactor, uniforms: {
      ...com, uRepos: { value: new Matrix4() }, uEnfle: { value: 0 }, uCiel: { value: T[`${couche}-ciel`] }, uPorte: { value: T[`${couche}-porte`] }, uLampe: { value: T[`${couche}-lampe`] }, uLampeB: { value: T[`${couche}-lampeb`] ?? T[`${couche}-lampe`] }, uAlpha: { value: T[`${couche}-alpha`] },
      uFin: { value: fin ?? null }, uFinOn: { value: fin && z ? 1 : 0 }, uZone: { value: z ? new Vector4(z[0], 1 - z[3], z[1], 1 - z[2]) : neuf }, uSans: { value: T['table0-lampe'] ?? null }, uSansOn: { value: 0 }, uOpaque: { value: 0 }, uMob: { value: 0 }, uLeve: com.uLeve } });
    Object.entries(plus).forEach(([k, x]) => { m.uniforms[k].value = x; }); return m;
  };
  const sc = new Scene(), g = (n: string) => { let q: Mesh | null = null; glb.scene.updateMatrixWorld(true); glb.scene.traverse((o) => { if ((o as Mesh).isMesh && (o.name.startsWith(n) || !!o.parent?.name.startsWith(n))) q = o as Mesh; }); const m = q! as Mesh, ge = m.geometry.clone(); return { ge, mat: m.matrixWorld.clone() }; };
  const poser = (n: string, m: ShaderMaterial, ordre: number) => { const { ge, mat } = g(n), o = new Mesh(ge, m); o.matrixAutoUpdate = false; o.matrix.copy(mat); (m.uniforms.uRepos.value as Matrix4).copy(mat); m.uniforms.uEnfle.value = (m.uniforms.uEnfle.value as number) / new Vector3().setFromMatrixScale(mat).x; o.renderOrder = ordre; o.frustumCulled = false; sc.add(o); return o; };
  // Lisse et poteau : deux panneaux plus larges que l'objet, l'image du rendu les découpe (bords flous compris).
  const panneau = (x: number, y: number, z: number, l: number, h: number) => { const m = peindre('table'), o = new Mesh(new PlaneGeometry(l, h), m); o.position.set(x, y, z); o.updateMatrixWorld(); (m.uniforms.uRepos.value as Matrix4).copy(o.matrixWorld); o.renderOrder = 1; sc.add(o); m.depthWrite = false; if (!cinq) m.blendSrcAlpha = ZeroFactor; if (!cinq) m.blendDstAlpha = OneFactor; return o; }; // sans écrire d'opacité : le titre passe devant la rambarde
  panneau(0, 0.3, -2.05, 14, 5.4);
  const mTable = peindre('table', { uSansOn: T['table0-lampe'] ? 1 : 0 }); poser('Table', mTable, 2);
  const mNkul = peindre('tout', { uEnfle: 0.0012 }); mNkul.uniforms.uVib = { value: 0 }; const nkul = poser('Nkul', mNkul, 3); poser('Objets', peindre('tout', { uEnfle: 0.0009 }), 4);
  const mail = (['Mailloche0', 'Mailloche1'] as const).map((n, i) => { const m = peindre('tout', { uMob: 1, uEnfle: 0.0004 }); m.uniforms.uLeve = { value: 0 }; const { ge } = g(n), o = new Mesh(ge, m), repos = new Matrix4().fromArray(i ? J.m1 : J.m0), loc = g(n).mat; const base = repos.clone().multiply(loc);
    o.matrixAutoUpdate = false; o.frustumCulled = false; o.matrix.copy(base); (m.uniforms.uRepos.value as Matrix4).copy(base); m.uniforms.uEnfle.value /= new Vector3().setFromMatrixScale(loc).x; o.renderOrder = 5 + i; sc.add(o); return { o, m, repos, loc, p: new Vector3().setFromMatrixPosition(repos), q: new Quaternion().setFromRotationMatrix(repos) }; });

  // ── Ciel et lumières de la ville ──
  const plein = () => { const q = new BufferGeometry(); q.setAttribute('position', new BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3)); return q; };
  const lueurs = new Vector4(), uCamInv = { value: new Matrix4() }, uCamVP = { value: new Matrix4() }, uK = { value: 1 }, uT = { value: 0 };
  const mCiel = new ShaderMaterial({ vertexShader: S.CIEL_V, fragmentShader: S.CIEL_F, depthTest: false, depthWrite: false, blending: NoBlending, uniforms: { uCamInv, uVille: { value: uVille }, uFond: { value: T.ville }, uHalo: { value: T.halo ?? null }, uHalA: { value: P.A.halo }, uAv: { value: new Vector4(P.A.ville) }, uTeinte: { value: V3(teinte) }, uVilleT: { value: new Vector3() }, uLueurs: { value: new Vector4() }, uBande: { value: 1 }, uB1: { value: new Vector2() } } });
  const fond = new Mesh(plein(), mCiel); fond.frustumCulled = false; fond.renderOrder = -2; sc.add(fond);
  // La table a une lueur par groupe de feux ; la fin, une seule force pour toute la vallée.
  const lueursA = cinq ? [0, 0, 0, 0] : J.etats.courant.lueurs;
  const miroir = 1.2, pts: number[] = [], co: number[] = [], qs: number[] = []; let gr = 11; const al = () => (gr = (gr * 16807) % 2147483647) / 2147483647;
  const rs: number[] = [], lum0: { x: number; y: number; h: number; c: number[]; r: number; rang: number }[] = [];
  for (const [h, px, py, cr, cg, cb, rp] of LU.l) for (const m of [0, -1, 1]) { const x = m ? (m < 0 ? -px : 2 - px) : px; if (x >= 0.5 - miroir / 2 && x <= 0.5 + miroir / 2) lum0.push({ x, y: py, h, c: [cr, cg, cb], r: rp ?? LU.r![h], rang: 0 }); }
  // Le rang : du plus proche (bas de la vallée) au plus lointain. Le message le remonte, et chaque rythme en rallume un cinquième.
  [...lum0].map((l) => ({ l, k: l.y + (al() - 0.5) * 0.02 })).sort((a, b) => b.k - a.k).forEach(({ l }, i) => { l.rang = (i + 0.5) / lum0.length; });
  const rangH = [0, 1, 2, 3].map((h) => { const q = lum0.filter((l) => l.h === h); return q.reduce((a, l) => a + l.rang, 0) / Math.max(1, q.length); });
  for (const { x, y, h, c, r: rl, rang } of lum0) { rs.push(rl, aire(rl)); pts.push(x * 2 - 1, 1 - y * 2, 0); co.push(c[0], c[1], c[2], h);
    // Les quartiers tombent un par un, du plus lointain au plus proche.
    const quart = Math.floor(x * 7 + Math.sin(y * 40) * 0.6), hz = Math.abs(Math.sin(quart * 12.9 + h * 78.2)); qs.push(borne(0.04 + [0, 0.2, 0.42, 0.52][h] + hz * 0.3 + al() * 0.05, 0.03, 0.93), al(), rang); }
  const gl = new BufferGeometry(); gl.setAttribute('position', new BufferAttribute(new Float32Array(pts), 3)); gl.setAttribute('aC', new BufferAttribute(new Float32Array(co), 4)); gl.setAttribute('aQ', new BufferAttribute(new Float32Array(qs), 3)); gl.setAttribute('aR', new BufferAttribute(new Float32Array(rs), 2));
  const mLum = new ShaderMaterial({ vertexShader: S.LUM_V, fragmentShader: S.LUM_F, transparent: true, depthTest: false, depthWrite: false, blending: CustomBlending, blendEquation: AddEquation, blendSrc: OneFactor, blendDst: OneFactor, uniforms: { uVilleInv: { value: uVille.clone().invert() }, uCamVP, uK, uT, uCourant: { value: 1 }, uNiv: { value: -1 }, uEcl: { value: 0 }, uG: { value: new Vector2(-1, -1) }, uMont: { value: 0 }, uMontF: { value: 0 }, uLueurs: { value: V4(lueursA) }, uBande: mCiel.uniforms.uBande } });
  const lum = new Points(gl, mLum); lum.frustumCulled = false; lum.renderOrder = -1; if (!cinq) sc.add(lum);

  // ── La vallée de la fin : cinq collines peintes, leur scintillement et le front du relais ──
  // La vague : point de départ (px), âge (0 à 1) et force de chaque coup.
  const vagues = { value: Array.from({ length: VAGUES }, () => new Vector4(0, 0, 1, 0)) }, coupe = { value: Array.from({ length: VAGUES }, () => 0) }, uREcran = { value: new Vector2() }; let dernier = -9, rang0 = 0;
  const uCol = { value: [0, 1, 2, 3, 4].map(() => new Vector3(0, -1, 0)) }, couches = Object.fromEntries([0, 1, 2, 3, 4].map((i) => [`uR${i}`, { value: T[`r${i}`] ?? null }])), uFr = { value: [0, 1, 2, 3, 4].map(() => new Vector2(F.frontFin, 0)) }, uRelief = { value: T.relief ?? null }, uForce = { value: J.etats.courant.lueurs as unknown as number }, uDpr = { value: 1 };
  let feux: { c: number; r: number; x: number; y: number }[] = [];
  if (cinq) {
    const u = mCiel.uniforms; fond.material = new ShaderMaterial({ defines: { VAGUE: VAGUES }, vertexShader: S.CIEL_V, fragmentShader: S.VALLEE_F, depthTest: false, depthWrite: false, blending: NoBlending, uniforms: { uCamInv, uVille: u.uVille, uFond: u.uFond, uAv: u.uAv, uVilleT: u.uVilleT, uAr: { value: P.A.r }, uForce, uCol, uCollines: { value: T.collines }, uFr, uRelief, uVag: vagues, uR: uREcran, uDpr, uEpais: { value: F.epais }, ...couches } });
    feux = (JSON.parse(await recu.get(feuxU)!.text()).l as number[][]).map(([c, r, x, y]) => ({ c, r, x, y }));
    const q = new BufferGeometry(); q.setAttribute('position', new BufferAttribute(new Float32Array(feux.flatMap((f) => [f.x * 2 - 1, 1 - f.y * 2, 0])), 3)); q.setAttribute('aF', new BufferAttribute(new Float32Array(feux.flatMap((f) => [f.c, f.r, al()])), 3));
    const o = new Points(q, new ShaderMaterial({ vertexShader: S.FEUX_V, fragmentShader: S.FEUX_F, transparent: true, depthTest: false, depthWrite: false, blending: CustomBlending, blendEquation: AddEquation, blendSrc: OneFactor, blendDst: OneFactor, uniforms: { uVilleInv: mLum.uniforms.uVilleInv, uCamVP, uAr: { value: P.A.r }, uForce, uCol, uFr, uT, uDpr, ...couches } })); o.frustumCulled = false; o.renderOrder = -1; sc.add(o);
  }
  /** Une colline répond (coup k sur n) : le premier coup lance le front sur sa pente, les suivants le ravivent. */
  const allumer = (c: number, rythme: number, k: number, n: number, force: number) => { const q = e.cols[c]; q.niv = Math.max(q.niv, rythme + Math.max(0.6, (k + 1) / n)); q.r = rythme; q.ecl = force; if (k === 0 && !e.calme) { q.fr = 0; q.ff = force; } };

  // ── Flamme et poussière ──
  const gf = new PlaneGeometry(1, 1.3); gf.translate(0, 0.62, 0); const hF = 0.048;
  const mFl = new ShaderMaterial({ vertexShader: `varying vec2 q;uniform vec3 uO;void main(){q=vec2(position.x,position.y);vec4 m=viewMatrix*vec4(uO,1.);vec3 h=(viewMatrix*vec4(0.,1.,0.,0.)).xyz;m.xyz+=vec3(position.x*${(hF * 1.0).toFixed(4)},0.,0.)+h*position.y*${hF.toFixed(4)};m.z+=.012;gl_Position=projectionMatrix*m;}`, fragmentShader: S.FLAMME_F, transparent: true, depthWrite: false, depthTest: false, blending: CustomBlending, blendEquation: AddEquation, blendSrc: OneFactor, blendDst: OneFactor, uniforms: { uO: { value: flamme }, uT, uF: { value: 1 }, uP: { value: 1 } } });
  const mf = new Mesh(gf, mFl); mf.frustumCulled = false; mf.renderOrder = 8; sc.add(mf);
  const nP = 70, pp = new Float32Array(nP * 4); for (let i = 0; i < nP; i++) pp.set([flamme.x + (al() - 0.35) * 1.1, flamme.y + al() * 0.5 - 0.05, flamme.z + (al() - 0.4) * 0.8, al()], i * 4);
  const gp = new BufferGeometry(); gp.setAttribute('position', new BufferAttribute(new Float32Array(nP * 3), 3)); gp.setAttribute('aP', new BufferAttribute(pp, 4));
  const mP = new ShaderMaterial({ vertexShader: S.POUSSIERE_V, fragmentShader: S.POUSSIERE_F, transparent: true, depthWrite: false, blending: CustomBlending, blendEquation: AddEquation, blendSrc: OneFactor, blendDst: OneFactor, uniforms: { uT, uK: { value: 1 }, uFlamme: { value: flamme }, uLa: { value: 1 } } });
  const po = new Points(gp, mP); po.frustumCulled = false; po.renderOrder = 9; sc.add(po);

  // ── L'écran du téléphone : il s'allume quand la colline répond ──
  // Un écran fictif, dessiné ici : thème sombre, un seul message, ni nom ni contact.
  const ecranDessine = async () => {
    const W = 256, H2 = 568, c = document.createElement('canvas'); c.width = W; c.height = H2; const x = c.getContext('2d')!, mots = (toile.dataset.recu ?? '').split(' ');
    await document.fonts.load('700 60px "Schibsted Grotesk Variable"', mots.join('')).catch(() => {});
    x.fillStyle = '#070b14'; x.fillRect(0, 0, W, H2); const h = x.createRadialGradient(W / 2, 330, 20, W / 2, 330, 300); h.addColorStop(0, '#12306e'); h.addColorStop(1, 'rgba(7,11,20,0)'); x.fillStyle = h; x.fillRect(0, 0, W, H2);
    x.strokeStyle = '#5b9bff'; x.lineWidth = 11; x.lineCap = x.lineJoin = 'round'; x.beginPath(); x.arc(W / 2, 140, 42, 0, 7); x.stroke(); x.beginPath(); x.moveTo(W / 2 - 18, 141); x.lineTo(W / 2 - 4, 156); x.lineTo(W / 2 + 20, 126); x.stroke();
    x.fillStyle = '#1c5fe0'; x.beginPath(); x.roundRect(14, 226, W - 28, 206, 44); x.fill(); x.fillStyle = '#fff'; x.textAlign = 'center';
    let t = 96; do { x.font = `700 ${t}px "Schibsted Grotesk Variable", sans-serif`; } while (Math.max(...mots.map((m) => x.measureText(m).width)) > W - 56 && --t > 20); mots.forEach((m, i) => x.fillText(m, W / 2, 312 + i * 84));
    const e = new CanvasTexture(c); e.generateMipmaps = true; e.minFilter = LinearMipmapLinearFilter; e.anisotropy = r.capabilities.getMaxAnisotropy(); return e;
  };
  if (J.ecran && toile.dataset.recu) T.chat = await ecranDessine();
  const mE = new ShaderMaterial({ vertexShader: S.ECRAN_V, fragmentShader: S.ECRAN_F, transparent: true, depthWrite: false, blending: CustomBlending, blendEquation: AddEquation, blendSrc: OneFactor, blendDst: OneMinusSrcAlphaFactor, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -40, uniforms: { uX: { value: T.chat ?? null }, uOn: { value: 0 } } });
  if (T.chat && J.ecran) { const [a0, b0, c0] = J.ecran.map(V3), n0 = new Vector3().crossVectors(b0.clone().sub(a0), c0.clone().sub(a0)).normalize().multiplyScalar(0.0012), d0 = b0.clone().add(c0).sub(a0), ge = new BufferGeometry(); // coins (0,0), (1,0), (0,1)
    ge.setAttribute('position', new BufferAttribute(new Float32Array([a0, b0, d0, c0].flatMap((p) => p.clone().add(n0).toArray())), 3)); ge.setAttribute('uv', new BufferAttribute(new Float32Array([0, 0, 1, 0, 1, 1, 0, 1]), 2)); ge.setIndex([0, 1, 2, 0, 2, 3]); const o = new Mesh(ge, mE); o.frustumCulled = false; o.renderOrder = 4.5; sc.add(o); }

  // ── Étalonnage ──
  const cible2 = new WebGLRenderTarget(4, 4, { type: HalfFloatType, minFilter: LinearFilter, magFilter: LinearFilter, samples: 4 }), E = J.etal, titre = document.createElement('canvas'), tTitre = new CanvasTexture(titre); tTitre.generateMipmaps = false; tTitre.minFilter = LinearFilter; tTitre.premultiplyAlpha = false;
  const mFin = new ShaderMaterial({ defines: cinq || vague ? { VAGUE: VAGUES } : {}, vertexShader: 'varying vec2 v;\n#ifdef VAGUE\nvarying vec4 vP;uniform mat4 uCamInv,uVille;\n#endif\nvoid main(){v=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);\n#ifdef VAGUE\nvec4 w=uCamInv*vec4(position.xy,1.,1.);vP=uVille*vec4(w.xyz/w.w,0.);\n#endif\n}', fragmentShader: S.FINAL_F, depthTest: false, depthWrite: false, blending: NoBlending, uniforms: { uCamInv, uVille: { value: uVille }, uVag: vagues, uCoupe: coupe, uRelief: { value: T.relief ?? (vague ? partout() : null) }, uEpais: { value: F.epais }, uS: { value: cible2.texture }, uTitre: { value: tTitre }, uR: { value: new Vector2() }, uEtal: { value: new Vector4(E.EXPO, E.PUISS, E.SAT, E.VIGN) }, uGrain: { value: E.GRAIN }, uFl: { value: new Vector4() }, uFlC: { value: new Vector3(1, 0.62, 0.26) }, uTi: { value: new Vector4(0, 0, 1, 1) }, uT, uLettres: { value: -1 }, uChaud: { value: 0 }, uNoir: { value: 1 }, uTOn: { value: 0 }, uBan: { value: 0 }, uNuitT: { value: 0 }, uRal: { value: 0 }, uEteint: { value: R.titreEteint }, uBa: { value: new Vector2(0.14, 0.4) }, uCadre: { value: new Vector4(0.5, 0.5, 1, 1) } } });
  const sFin = new Scene(), qFin = new Mesh(plein(), mFin); qFin.frustumCulled = false; sFin.add(qFin); const cFin = new PerspectiveCamera();

  // ── État ──
  const cam = new PerspectiveCamera(30, 1, 0.03, 60), dep = R.depart[vue], matN = new Matrix4().fromArray(J.nkul), ouie = new Vector3(-0.403, 0.125, 0).applyMatrix4(matN), but0 = V3(dep.cible).applyMatrix4(matN), ptF = { grave: V3(R.frappe.grave).applyMatrix4(matN), aigu: V3(R.frappe.aigu).applyMatrix4(matN) };
  const e = { courant: 1, courantV: 1, entree: 0, lettres: -1, flamme: 1, px: 0, py: 0, lx: 0, ly: 0, msg: -1, msgF: 0, choc: 0, aube: 0, niveau: 0, ral: 0, ralV: 0, eclat: 0, g0: -1, g1: -1, ecran: 0, ecranV: 0,
    /** La fin : les cinq collines (fr, ff : front du relais), la force de la vague, la porte derrière nous, et le mode sans mouvement. */
    cols: [0, 1, 2, 3, 4].map(() => ({ niv: 0, vu: 0, r: -1, ecl: 0, fr: F.frontFin, ff: 0 })), vague: 0.85, porte: 0, porteV: 0, calme: false,
    /** Le voyage : plongée vers l'ouïe gauche (0 à 1), lettres qui s'effacent (0 à 1), et scène cachée : on ne dessine plus. */
    plonge: 0, efface: 0, cache: false };
  if (cinq) Object.assign(e, { courant: 0, courantV: 0, entree: 1, aube: 1, lettres: 99 });
  let dort = false, L = 1, H = 1, dpr = 1, essai = 0, libre = true;
  const plafond = () => Math.min(devicePixelRatio || 1, 2);
  function taille() {
    if (dort) return; L = innerWidth; H = innerHeight; r.setPixelRatio(dpr); r.setSize(L, H, false); cible2.setSize(Math.round(L * dpr), Math.round(H * dpr)); mFin.uniforms.uR.value.set(L, H); uREcran.value.set(L, H); cam.aspect = L / H; dessinerTitre();
  }
  /** Champ vertical : le cadre du rendu couvre l'écran sans jamais montrer son bord. */
  const champRepos = () => {
    const t = Math.tan(champDe(C) / 2), ra = L / H; // Un peu moins large que prévu (16:10) : on élargit le champ, la marge des rendus le permet.
    return 2 * Math.atan(ra >= C.ratio ? (t * C.ratio) / ra : vue === 'K' ? t * Math.min(1.09, C.ratio / ra) : cinq ? t * F.largeM : t); };
  /** Sur ordinateur, le tambour cache 9 % des lettres, quelle que soit la forme de l'écran. */
  function caler(h: HTMLElement) {
    if (vue !== 'K' || cinq) return; const q = new PerspectiveCamera(champRepos() * 57.29578, L / H, 0.05, 50); q.position.copy(oeil); q.lookAt(cible); q.updateMatrixWorld();
    const ys = [-0.35, -0.15, 0.05, 0.25].map((x) => { let y = Infinity; for (let k = 0; k < 40; k++) { const t = (k / 40) * 6.2832; y = Math.min(y, (0.5 - new Vector3(x, 0.14 * Math.sin(t), -0.185 * Math.cos(t)).applyMatrix4(matN).project(q).y * 0.5) * H); } return y; }), bord = Math.min(...ys);
    const i = h.querySelector('i')!, st = getComputedStyle(i), c = document.createElement('canvas').getContext('2d')!; c.font = `800 condensed ${st.fontSize} "Bricolage Grotesque Variable"`; const m = c.measureText('P'), r = i.getBoundingClientRect(), base = r.top + (r.height - m.fontBoundingBoxAscent - m.fontBoundingBoxDescent) / 2 + m.fontBoundingBoxAscent;
    const top = h.getBoundingClientRect().top + bord + 0.09 * m.actualBoundingBoxAscent - base; h.style.top = `${top.toFixed(1)}px`;
  }
  function dessinerTitre() {
    const h = document.querySelector<HTMLElement>('[data-titre-table]'); if (!h) return; caler(h); const b = h.getBoundingClientRect(), k = Math.min(dpr, 1.5); titre.width = Math.max(2, Math.round(b.width * k)); titre.height = Math.max(2, Math.round(b.height * k)); const c = titre.getContext('2d', { willReadFrequently: true })!; c.scale(k, k); let n = 0;
    c.globalCompositeOperation = 'lighter'; c.fillStyle = '#000'; c.fillRect(0, 0, b.width, b.height);
    h.querySelectorAll<HTMLElement>('i').forEach((m) => { const s = getComputedStyle(m), q = m.getBoundingClientRect(); c.font = `800 condensed ${s.fontSize} "Bricolage Grotesque Variable"`; c.textBaseline = 'alphabetic'; const w = c.measureText(m.textContent!), as = w.fontBoundingBoxAscent, de = w.fontBoundingBoxDescent; c.fillStyle = `rgb(255,${Math.round((n++ / 32) * 255)},0)`; c.save(); c.translate(q.left - b.left, q.top - b.top + (q.height - as - de) / 2 + as); if (w.width > 0) c.scale(q.width / w.width, 1); c.fillText(m.textContent!, 0, 0); c.restore(); });
    tTitre.dispose(); tTitre.needsUpdate = true; mFin.uniforms.uTi.value.set(b.left, b.top, b.width, b.height); mFin.uniforms.uTOn.value = 1; mFin.uniforms.uBa.value.set(b.top / H, b.bottom / H);
  }

  // ── Frappe : la mailloche quitte la table, frappe la lèvre, revient ──
  // Dans son repère, la tête est vers -X ou +X : on lit la géométrie, on ne le suppose pas.
  const tete = mail.map((m) => { const p = m.o.geometry.attributes.position, w = new Vector3(); let a = 0, b = 0, xa = 9, xb = -9; for (let i = 0; i < p.count; i++) { w.fromBufferAttribute(p, i).applyMatrix4(m.loc); xa = Math.min(xa, w.x); xb = Math.max(xb, w.x); } const l = xb - xa; for (let i = 0; i < p.count; i++) { w.fromBufferAttribute(p, i).applyMatrix4(m.loc); const ry = Math.hypot(w.y, w.z); if (w.x < xa + l * 0.25) a = Math.max(a, ry); if (w.x > xb - l * 0.25) b = Math.max(b, ry); } const s = b > a ? 1 : -1; return { s, bout: s > 0 ? xb - 0.03 : xa + 0.03, r: Math.max(a, b), manche: s > 0 ? xa + 0.05 : xb - 0.05 }; });
  const poseFrappe = (i: number, haut: number, pt: Vector3) => {
    // Le manche vient du côté du visiteur, un peu au-dessus ; la tête tombe sur la lèvre.
    const t = tete[i], versMoi = new Vector3(oeil.x - pt.x, 0, oeil.z - pt.z).normalize(), cote = new Vector3(i ? -0.35 : 0.35, 0, 0); const m = versMoi.multiplyScalar(0.86).add(cote).normalize(); m.y = 0.24 + haut * 0.62; m.normalize();
    const x = m.clone().multiplyScalar(-t.s), z = new Vector3().crossVectors(x, new Vector3(0, 1, 0)).normalize(), y = new Vector3().crossVectors(z, x); const q = new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(x, y, z)); const pTete = pt.clone().add(new Vector3(0, t.r * 0.9 + haut * 0.13, 0)); return { p: pTete.sub(x.clone().multiplyScalar(t.bout)), q };
  };
  // Chaque mailloche suit une file de gestes. Un nouveau coup part de la position du moment : on peut jouer vite.
  mail.forEach((m, i) => { const w = m.repos; [com.uR0a, com.uR1a][i].value.set(tete[i].bout, 0, 0).applyMatrix4(w); [com.uR0b, com.uR1b][i].value.set(tete[i].manche, 0, 0).applyMatrix4(w); });
  const main = mail.map((m) => ({ pose: { p: m.p.clone(), q: m.q.clone() } as Pose, file: [] as Seg[], t: 0, leve: 0 }));
  const droit = (k: number) => k, versMoi0 = new Vector3(oeil.x - but0.x, 0, oeil.z - but0.z).normalize();
  let depuis = 9; // secondes depuis le dernier coup, toutes mailloches confondues
  function frapper(i: number, fin?: () => void, lent = false) {
    const h = main[i], pt = i ? ptF.aigu : ptF.grave, B = poseFrappe(i, lent ? 1 : 0.62, pt), Z = poseFrappe(i, 0, pt), N = poseFrappe(i, R.tenue / 0.13, pt), M: Pose = { p: mail[i].p, q: mail[i].q };
    if (h.file.filter((g) => g.fin).length > 2) return false;
    // On garde les coups déjà partis, on oublie le retour.
    const reste = h.file.slice(0, h.file.reduce((a, g, k) => (g.fin ? k + 1 : a), 0)), enAir = h.leve > 0.5 || reste.length > 0; if (!reste.length) h.t = 0; else if (!reste.includes(h.file[0])) h.t = 0;
    const coup = () => { com.uFrappe.value.copy(pt); e.msg = 0; e.msgF = 1; e.choc = 1; depuis = 0; if ((cinq || vague) && !e.calme) onder(pt); fin?.(); };
    // Deux coups trop proches ne font qu'une vague, plus forte. Dès que deux vagues se suivent, une seule bande par vague découpe les lettres : trois passages par seconde au plus.
    const onder = (q: Vector3) => { const t = uT.value; if (t - dernier < F.vagueMin) { const w = vagues.value[(rang0 + VAGUES - 1) % VAGUES]; w.w = Math.min(w.w * 1.12, 1.9); return; } const seule = t - dernier > 1.2; dernier = t; coupe.value.fill(0); coupe.value[rang0 % VAGUES] = seule ? 1 : 0; const s = q.clone().project(cam); vagues.value[rang0++ % VAGUES].set((s.x * 0.5 + 0.5) * L, (0.5 - s.y * 0.5) * H, 0, e.vague); };
    h.file = [...reste, { a: null, b: enAir ? N : B, d: enAir ? 0.05 : lent ? 0.42 : 0.15, ease: doux, arc: enAir ? 0 : vue === 'M' && !i ? R.arcGraveM : 0.09 }, { a: null, b: Z, d: enAir ? 0.06 : lent ? 0.13 : 0.07, ease: (k) => k ** 2.2, arc: 0, fin: coup }, { a: null, b: N, d: 0.13, ease: (k) => Math.sin(k * 1.5708), arc: 0 }, { a: null, b: N, d: 0, ease: droit, arc: 0, tenir: !lent }, { a: null, b: M, d: R.retourM, ease: doux, arc: vue === 'M' && !i ? R.arcGraveM : R.arcM, repos: true }];
    return true;
  }
  function gestes(dt: number) {
    com.uCapO.value = 0; depuis += dt;
    // Pendant un rythme, elles restent au-dessus de leur lèvre ; elles se reposent ensemble, une seule fois.
    const fini = depuis >= R.attente && !main.some((h) => h.file.some((g) => g.fin));
    main.forEach((h, i) => {
      const m = mail[i]; let r0 = dt;
      while (h.file.length) { const g = h.file[0]; if (g.tenir) { h.pose.p.copy(g.b.p); h.pose.q.copy(g.b.q); h.leve = 1; if (!fini) break; h.t = 0; h.file.shift(); continue; } g.a ??= { p: h.pose.p.clone(), q: h.pose.q.clone() }; h.t += r0; const k = borne(h.t / g.d), s = g.ease(k); h.pose.p.copy(g.a.p).lerp(g.b.p, s); h.pose.q.copy(g.a.q).slerp(g.b.q, s);
        // Le tambour est rond : on le contourne, vers le visiteur et par-dessus, jamais à travers.
        if (g.arc) { const v = Math.sin(s * Math.PI) * g.arc; h.pose.p.addScaledVector(versMoi0, v); h.pose.p.y += v * 0.75; }
        const but = g.repos ? 1 - doux((k - 0.72) / 0.28) : 1; h.leve = g.repos ? Math.min(h.leve, but) : Math.min(1, h.leve + dt * 9);
        if (k < 1) break; r0 = h.t - g.d; h.t = 0; h.file.shift(); g.fin?.(); }
      if (!h.file.length) { h.leve = 0; h.pose.p.copy(m.p); h.pose.q.copy(m.q); }
      const w = new Matrix4().compose(h.pose.p, h.pose.q, new Vector3(1, 1, 1)); m.o.matrix.copy(w).multiply(m.loc); m.m.uniforms.uLeve.value = h.leve;
      if (h.leve > com.uCapO.value) { com.uCapO.value = h.leve; com.uCapA.value.set(tete[i].bout, 0, 0).applyMatrix4(w); com.uCapB.value.set(tete[i].manche, 0, 0).applyMatrix4(w); }
    });
    com.uLeves.value.set(main[0].leve, main[1].leve);
  }
  const rc = new Raycaster(); const viser = (x: number, y: number) => { rc.setFromCamera(new Vector2((x / L) * 2 - 1, 1 - (y / H) * 2), cam); const q = new Mesh(nkul.geometry, undefined); q.matrixWorld.copy(nkul.matrix); const s = rc.intersectObject(q, false)[0]; return s ? (s.point.clone().applyMatrix4(matN.clone().invert()).x > 0 ? 1 : 0) : -1; };

  const n1 = (x: number) => { const i = Math.floor(x), f = x - i, h = (k: number) => { const s = Math.sin(k * 127.1) * 43758.5; return s - Math.floor(s); }; return mix(h(i), h(i + 1), f * f * (3 - 2 * f)) * 2 - 1; };
  let derniere = 0, vite = 0, moy = 16, chrono = 0, fige = false;
  function image(dt: number) {
    if (dort || e.cache) return;
    const t = (uT.value += dt); chrono += dt;
    // Le courant : la ville tombe par quartiers, puis l'œil s'habitue à la lampe seule.
    const d = e.courant > e.courantV ? dt / R.retour : -dt / R.coupure; e.courantV = borne(e.courant > e.courantV ? Math.min(e.courant, e.courantV + d) : Math.max(e.courant, e.courantV + d));
    const c = e.courantV, A = J.etats.courant, B = J.etats.coupure, k = doux((c - 0.05) / 0.75);
    e.lx += (e.px - e.lx) * (1 - Math.exp(-dt * 3)); e.ly += (e.py - e.ly) * (1 - Math.exp(-dt * 3));
    const vac = fige ? 1 : 1 + 0.035 * n1(t * 1.7) + 0.02 * n1(t * 5.3) + 0.012 * n1(t * 11); mFl.uniforms.uF.value = vac * e.flamme; mFl.uniforms.uP.value = fige ? 1 : (0.96 + 0.05 * n1(t * 2.3)) * Math.max(0.05, e.flamme);
    // À l'ouverture, la lampe est seule ; le ciel et la ville se lèvent pendant le recul.
    const au = doux(e.aube); dose.set(mix(B.ciel, A.ciel, k) * mix(0.12, 1, au), mix(B.porte, A.porte, Math.max(doux((c - 0.12) / 0.3), doux(e.porteV))) * au, mix(1.05, mix(B.lampe, A.lampe, k), au) * vac * e.flamme); com.uB.value = fige ? 0 : borne(0.38 + 0.34 * n1(t * 1.3) + 0.2 * n1(t * 3.7) + e.lx * 0.3);
    for (let i = 0; i < 3; i++) mCiel.uniforms.uVilleT.value.setComponent(i, mix(B.ville[i], A.ville[i], k) * mix(0.05, 1, au)); lueurs.set(...(lueursA as [number, number, number, number])).multiplyScalar(au); (mLum.uniforms.uLueurs.value as Vector4).copy(lueurs);
    const on = (a: number, h: number) => Math.max(doux((c - a) / 0.3), doux((e.niveau - rangH[h] + 0.12) / 0.2)); mCiel.uniforms.uLueurs.value.set(lueurs.x * on(0.6, 0), lueurs.y * on(0.4, 1), lueurs.z * on(0.1, 2), 0);
    if (cinq) {
      // Sans mouvement, les feux montent en fondu ; sinon chaque coup les allume net.
      e.porteV += (e.porte - e.porteV) * (1 - Math.exp(-dt * 2.2)); e.cols.forEach((q, i) => { q.vu = q.vu + (q.niv - q.vu) * (1 - Math.exp(-dt * (e.calme ? 2.5 : 16))); q.ecl = Math.max(0, q.ecl - dt / R.eclat); uCol.value[i].set(q.vu, q.r, e.calme ? 0 : Math.min(1, q.ecl * 1.6)); }); uDpr.value = dpr;
      e.cols.forEach((q, i) => { if (q.fr < F.frontFin) q.fr = Math.min(F.frontFin, q.fr + dt / F.front); uFr.value[i].set(q.fr, q.ff * Math.min(1, Math.max(0, (F.frontFin - q.fr) / 0.2))); });
    }
    if (cinq || vague) vagues.value.forEach((w) => { if (w.w > 0 && (w.z += dt / F.vague) >= 1) w.w = 0; });
    e.eclat = Math.max(0, e.eclat - dt / R.eclat); const u = mLum.uniforms; u.uCourant.value = c; u.uNiv.value = e.niveau > 0 ? e.niveau : -1; u.uEcl.value = Math.min(1, e.eclat * 1.6); u.uG.value.set(e.g0, e.g1);
    gestes(dt);
    // L'onde : le tambour, la table à 0,1 s, le garde-corps à 0,35 s, puis la vallée jusqu'à la colline à 0,9 s.
    if (e.msg >= 0) { e.msg += dt; const m = e.msg, ray = 1.1 * m + 16 * m * m, f = Math.max(0, 1 - m / 0.6); com.uMsg.value.set(ray, e.msgF * f ** 0.5, 9000 / (1 + 2.6 * ray) ** 2, 0.05 * (1 + 1.4 * ray)); const v = (m - 0.32) / (R.trajet - 0.32), haut = Math.min(1, (c > 0.5 ? 0 : e.niveau) + 0.24); u.uMont.value = v * haut; u.uMontF.value = v > 0 ? doux(v / 0.15) * (1 - doux((v - 0.86) / 0.3)) : 0; if (m > R.trajet + 0.15) { e.msg = -1; com.uMsg.value.y = 0; u.uMontF.value = 0; } }
    mNkul.uniforms.uVib.value = 0.002 * e.choc ** 0.6 * Math.sin(t * 150) * (e.choc > 0.04 ? 1 : 0); com.uFris.value = e.choc > 0.012 ? Math.min(1, e.choc * 2.5 + 0.1) : 0;
    e.ecranV += (e.ecran - e.ecranV) * (1 - Math.exp(-dt * 12)); com.uEcrOn.value = T['ecran-ecran'] ? e.ecranV : 0; mE.uniforms.uOn.value = e.ecranV;
    e.ralV += (e.ral - e.ralV) * (1 - Math.exp(-dt * 7)); mFin.uniforms.uNuitT.value = 1 - doux((c - 0.02) / 0.9); mFin.uniforms.uRal.value = e.ralV * 1.02;
    e.choc *= Math.exp(-dt * 9);

    // Caméra : un seul mouvement, de la frise à la table. Puis elle respire.
    const q = e.entree, s = doux(q) * 0.55 + (1 - (1 - q) ** 3) * 0.45, d0 = oeil.clone().lerp(but0, dep.avance), pos = d0.lerp(oeil, s), vise = but0.clone().add(new Vector3(dep.dx, 0, 0)).lerp(cible, 1 - (1 - s) ** 1.5), droite = new Vector3().crossVectors(vise.clone().sub(pos), new Vector3(0, 1, 0)).normalize(), calme = 0.12 + 0.88 * s;
    if (!fige) { pos.addScaledVector(droite, (e.lx * 0.055 + 0.006 * n1(t * 0.31)) * calme); pos.y += (-e.ly * 0.03 + 0.004 * n1(t * 0.27 + 9)) * calme; vise.y += e.choc * 0.0018 * Math.sin(t * 60); }
    if (e.plonge > 0) { const p = doux(e.plonge), h = ouie.clone().lerp(pos, 0.13); pos.lerp(h, p); vise.lerp(ouie, 1 - (1 - e.plonge) ** 2.4); }
    cam.position.copy(pos); cam.lookAt(vise); const a0 = Math.log(Math.tan((dep.champ / 2) / 57.29578) * Math.min(1, C.ratio / (L / H))), a1 = Math.log(Math.tan(champRepos() / 2)); const tanV = Math.exp(mix(a0, a1, s)); cam.fov = 2 * Math.atan(tanV) * 57.29578; cam.updateProjectionMatrix();
    // La fin, au téléphone : le cadre glisse un peu à droite, pour garder les deux points de frappe.
    if (cinq && vue === 'M') { cam.projectionMatrix.elements[8] += F.decaleM / (L / H / C.ratio) * 2 / F.largeM; cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert(); }
    cam.updateMatrixWorld();
    uCamInv.value.multiplyMatrices(new Matrix4().extractRotation(cam.matrixWorld), cam.projectionMatrixInverse); uCamVP.value.multiplyMatrices(cam.projectionMatrix, new Matrix4().extractRotation(cam.matrixWorld).invert());
    const ech = (H / (2 * tanV)) * ((2 * tanK) / 540); uK.value = ech * dpr; mP.uniforms.uK.value = (H * dpr) / 900; mP.uniforms.uLa.value = e.flamme * doux((q - 0.3) / 0.7);
    const pf = flamme.clone().add(new Vector3(0, 0.02, 0)).project(cam); mFin.uniforms.uFl.value.set(pf.x * 0.5 + 0.5, pf.y * 0.5 + 0.5, Math.max(ech, 0.1), dose.z / 1); const tr = Math.tan(champDe(C) / 2); mFin.uniforms.uCadre.value.set(0.5, 0.5, (L / H) * tanV / (tr * Math.min(C.ratio, vue === 'M' ? L / H : 9)), tanV / tr).multiply(new Vector4(1, 1, mix(0.0, 1, s) || 0.001, mix(0.0, 1, s) || 0.001));
    mFin.uniforms.uLettres.value = e.efface > 0 ? Math.min(e.lettres, 16) - e.efface * 19 : e.lettres; mFin.uniforms.uBan.value = doux(e.lettres / 8); mFin.uniforms.uChaud.value = 1 - k; mCiel.uniforms.uBande.value = 1;
    r.setRenderTarget(cible2); r.clear(); r.render(sc, cam); r.setRenderTarget(null); r.render(sFin, cFin);
    // La définition suit la vitesse réelle ; si la baisser ne fait rien gagner (écran bridé à 30 images), on la rend et on n'y touche plus.
    if (libre && chrono > 1.2 && (!fige || e.calme) && !(window as { __film?: boolean }).__film) { const la = performance.now(); moy += ((derniere ? Math.min(1000, la - derniere) : 16) - moy) * 0.06; derniere = la; if (++vite > 40) { vite = 0; const av = dpr; if (essai && moy > essai * 0.93) { dpr = Math.min(plafond(), dpr / 0.86); libre = false; } else if (libre && moy > 22 && dpr > 0.65) { essai = moy; dpr = Math.max(0.65, dpr * 0.86); } if (dpr !== av) taille(); } }
  }
  addEventListener('resize', () => { if (portrait() !== (vue === 'M')) { location.reload(); return; } taille(); });
  dpr = plafond(); taille(); await r.compileAsync(sc, cam); await r.compileAsync(sFin, cFin); e.flamme = 1; image(0.0001); avance(1);
  /** La frise à l'écran, pour les images du chargement : la mèche, puis chaque triangle gravé (sommets livrés par l'artiste, repère du tambour), dans l'ordre le long de la bande. */
  const frise = (tri: number[][][]) => {
    cam.updateMatrixWorld(); const ec = (p: Vector3) => { const q = p.clone().project(cam); return [q.x * 0.5 + 0.5, 0.5 - q.y * 0.5]; }, ang = (t: number[][]) => { const m = t.reduce((a, p) => [a[0] + p[1] / 3, a[1] + p[2] / 3], [0, 0]); return Math.atan2(m[0] / 0.14, m[1] / 0.185); };
    const l = tri.map((t) => ({ a: ang(t), p: t.map((q) => ec(V3(q).applyMatrix4(matN))) })).filter((t) => t.p.every((q) => q[0] > 0 && q[0] < 1 && q[1] > -0.02 && q[1] < 1)).sort((x, y) => x.a - y.a); const moy = (q: { p: number[][] }) => q.p.reduce((a, b) => a + b[1] / 3, 0); if (l.length && moy(l[0]) < moy(l[l.length - 1])) l.reverse();
    return { feu: ec(flamme.clone().add(new Vector3(0, 0.012, 0))), tri: l.map((q) => q.p), ratio: L / H, visibles: l.length };
  };
  /** Part de l'écran du téléphone qui tient dans le cadre, caméra au repos. */
  const telVu = () => { if (!J.ecran) return 0; const [a, b, c] = J.ecran.map(V3), n = 12; let k = 0; for (let i = 0; i < n * n; i++) { const p = a.clone().addScaledVector(b.clone().sub(a), ((i % n) + 0.5) / n).addScaledVector(c.clone().sub(a), (Math.floor(i / n) + 0.5) / n).project(cam); if (Math.abs(p.x) < 1 && Math.abs(p.y) < 1) k++; } return k / (n * n); };
  // Une scène quittée rend ses textures à la carte. Les fichiers compressés restent : le retour ne télécharge rien.
  const dormir = () => { if (dort) return; dort = true; origine.forEach((_, t) => t.dispose()); cible2.setSize(4, 4); };
  const reveiller = async () => { if (!dort) return; for (const [t, u] of origine) { const b = await createImageBitmap(recu.get(u)!, { imageOrientation: 'flipY', premultiplyAlpha: 'none', colorSpaceConversion: 'none' }); t.image = b as unknown as HTMLImageElement; t.needsUpdate = true; r.initTexture(t); b.close(); } dort = false; taille(); };
  return { image, dormir, reveiller, e, allumer, telVu, definition: () => ({ dpr, l: Math.round(L * dpr), h: Math.round(H * dpr) }), frise, frapper, viser, vue, titre: dessinerTitre, reglerDpr: (x: number) => { dpr = x; taille(); }, figer: (x: boolean) => { fige = x; }, poids: () => [...recu.values()].reduce((a, b) => a + b.size, 0), info: r.info };
}
/** Un relief sans terre : la vague passe partout derrière les objets. */
function partout() { const t = new DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1); t.needsUpdate = true; return t; }
function V4(a: number[]) { return new Vector4(a[0], a[1], a[2], a[3]); }
void Color;
