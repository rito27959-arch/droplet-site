// La table : géométrie simple, lumière de Cycles projetée, étalonnage de Cycles.
import {
  BufferAttribute, BufferGeometry, CanvasTexture, CustomBlending, AddEquation, HalfFloatType, ImageBitmapLoader, LinearFilter, LinearMipmapLinearFilter, Matrix4, Mesh, OneFactor, OneMinusSrcAlphaFactor,
  PerspectiveCamera, PlaneGeometry, Points, Quaternion, Raycaster, Scene, ShaderMaterial, Texture, Vector2, Vector3, Vector4, WebGLRenderer, WebGLRenderTarget, NoBlending, Color,
} from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { R, type SceneJ } from './reglages';
import * as S from './shaders';

type Passes = { A: Record<string, number>; passes: Record<string, number[]>; zones?: Record<string, number[]> };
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

export async function creerTable(toile: HTMLCanvasElement, avance: Avance) {
  const portrait = () => innerWidth < innerHeight * 0.85; const vue: 'K' | 'M' = portrait() ? 'M' : 'K', v = vue.toLowerCase(), D = R.dossier;
  const [J, P] = (await Promise.all(['scene', 'passes'].map((f) => fetch(`${D}/${f}.json`).then((r) => r.json())))) as [SceneJ, Passes];
  const a = (n: string) => `${D}/${v}-${n}.avif`, il = (n: string) => `${vue}-${n}` in P.passes;
  const noms = ['tout-ciel', 'tout-porte', 'tout-lampe', 'table-ciel', 'table-porte', 'table-lampe'], opt = ['tout-lampeb', 'table-lampeb', 'table0-lampe', 'fin-lampe', 'fintable-lampe'].filter(il);
  const urls = [`${D}/scene.glb`, `${D}/lumieres.json`, `${D}/teinte.json`, `${D}/ville.avif`, `${D}/halo.avif`, a('tout-alpha'), a('table-alpha'), ...[...noms, ...opt].map(a)];
  const recu = await telecharger(urls, (p) => avance(p * 0.9));
  const r = new WebGLRenderer({ canvas: toile, antialias: false, alpha: false, powerPreference: 'high-performance' }); r.autoClear = false; r.setClearColor(0, 0);
  const bl = new ImageBitmapLoader(); void bl;
  const tex = async (u: string) => { const b = await createImageBitmap(recu.get(u)!, { imageOrientation: 'flipY', premultiplyAlpha: 'none', colorSpaceConversion: 'none' }); const t = new Texture(b as unknown as HTMLImageElement); t.flipY = false; t.generateMipmaps = true; t.minFilter = LinearMipmapLinearFilter; t.anisotropy = 4; t.needsUpdate = true; r.initTexture(t); b.close(); return t; };
  const T: Record<string, Texture> = {}; for (const n of [...noms, ...opt, 'tout-alpha', 'table-alpha']) T[n] = await tex(a(n)); T.ville = await tex(`${D}/ville.avif`); T.halo = await tex(`${D}/halo.avif`);
  const json = async (n: string) => JSON.parse(await recu.get(`${D}/${n}.json`)!.text()); const LU = await json('lumieres') as { r: number[]; somme: number[]; l: number[][] }, teinte = await json('teinte') as number[];
  const glb = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(await recu.get(`${D}/scene.glb`)!.arrayBuffer(), '');
  avance(0.94);

  // ── Caméras ──
  const C = J[vue], oeil = V3(C.oeil), cible = V3(C.cible), champDe = (c: SceneJ['K']) => (c.ratio >= 1 ? 2 * Math.atan(18 / c.focale / c.ratio) : 2 * Math.atan(18 / c.focale));
  const projecteur = (c: SceneJ['K'], sur: number) => { const p = new PerspectiveCamera(2 * Math.atan(Math.tan(champDe(c) / 2) * sur) * 57.29578, c.ratio, 0.05, 50); p.position.copy(V3(c.oeil)); p.lookAt(V3(c.cible)); p.updateMatrixWorld(); return p; };
  const proj = projecteur(C, J.sur), uProj = new Matrix4().multiplyMatrices(proj.projectionMatrix, proj.matrixWorldInverse);
  // La ville est très loin : seule la direction du regard compte. En vertical, elle tourne avec la caméra.
  const pk = projecteur(J.K, 1); pk.position.set(0, 0, 0); if (vue === 'M') { const d = cible.clone().sub(oeil), dk = V3(J.K.cible).sub(V3(J.K.oeil)), t = Math.atan2(-d.x, -d.z) - Math.atan2(-dk.x, -dk.z); pk.quaternion.premultiply(new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), t)); } pk.updateMatrixWorld();
  const uVille = new Matrix4().multiplyMatrices(pk.projectionMatrix, pk.matrixWorldInverse), tanK = Math.tan((pk.fov / 2) / 57.29578);

  // ── Matières peintes ──
  const flamme = V3(J.flamme), neuf = new Vector4(), dose = new Vector3(), com = {
    uProj: { value: uProj }, uDose: { value: dose }, uB: { value: 0 }, uA: { value: new Vector4(P.A.ciel, P.A.porte, P.A.lampe, 0) }, uFlamme: { value: flamme.clone().add(new Vector3(0, 0.022, 0)) },
    uCapA: { value: new Vector3() }, uCapB: { value: new Vector3() }, uCapO: { value: 0 }, uFrappe: { value: new Vector3() }, uMsg: { value: new Vector4(-1, 0, 260, 0) }, uLeve: { value: 0 },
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
  const panneau = (x: number, y: number, z: number, l: number, h: number) => { const m = peindre('table'), o = new Mesh(new PlaneGeometry(l, h), m); o.position.set(x, y, z); o.updateMatrixWorld(); (m.uniforms.uRepos.value as Matrix4).copy(o.matrixWorld); o.renderOrder = 1; sc.add(o); m.depthWrite = false; return o; };
  panneau(0, 0.3, -2.05, 14, 5.4);
  const mTable = peindre('table', { uSansOn: 0 }); poser('Table', mTable, 2);
  const nkul = poser('Nkul', peindre('tout', { uEnfle: 0.0012 }), 3); poser('Objets', peindre('tout', { uEnfle: 0.0009 }), 4);
  const mail = (['Mailloche0', 'Mailloche1'] as const).map((n, i) => { const m = peindre('tout', { uMob: 1, uEnfle: 0.0004 }); m.uniforms.uLeve = { value: 0 }; const { ge } = g(n), o = new Mesh(ge, m), repos = new Matrix4().fromArray(i ? J.m1 : J.m0), loc = g(n).mat; const base = repos.clone().multiply(loc);
    o.matrixAutoUpdate = false; o.frustumCulled = false; o.matrix.copy(base); (m.uniforms.uRepos.value as Matrix4).copy(base); m.uniforms.uEnfle.value /= new Vector3().setFromMatrixScale(loc).x; o.renderOrder = 5 + i; sc.add(o); return { o, m, repos, loc, p: new Vector3().setFromMatrixPosition(repos), q: new Quaternion().setFromRotationMatrix(repos) }; });

  // ── Ciel et lumières de la ville ──
  const plein = () => { const q = new BufferGeometry(); q.setAttribute('position', new BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3)); return q; };
  const lueurs = new Vector4(), uCamInv = { value: new Matrix4() }, uCamVP = { value: new Matrix4() }, uK = { value: 1 }, uT = { value: 0 };
  const mCiel = new ShaderMaterial({ vertexShader: S.CIEL_V, fragmentShader: S.CIEL_F, depthTest: false, depthWrite: false, blending: NoBlending, uniforms: { uCamInv, uVille: { value: uVille }, uFond: { value: T.ville }, uHalo: { value: T.halo }, uHalA: { value: P.A.halo }, uAv: { value: new Vector4(P.A.ville) }, uTeinte: { value: V3(teinte) }, uVilleT: { value: new Vector3() }, uLueurs: { value: new Vector4() }, uBande: { value: 1 }, uB1: { value: new Vector2() } } });
  const fond = new Mesh(plein(), mCiel); fond.frustumCulled = false; fond.renderOrder = -2; sc.add(fond);
  const miroir = vue === 'M' ? 3 : 1.2, pts: number[] = [], co: number[] = [], qs: number[] = []; let gr = 11; const al = () => (gr = (gr * 16807) % 2147483647) / 2147483647;
  for (const [h, px, py, cr, cg, cb] of LU.l) for (const m of [0, -1, 1]) { const x = m ? (m < 0 ? -px : 2 - px) : px; if (x < 0.5 - miroir / 2 || x > 0.5 + miroir / 2) continue;
    pts.push(x * 2 - 1, 1 - py * 2, 0); co.push(cr, cg, cb, h);
    // Les quartiers tombent un par un, du plus lointain au plus proche.
    const quart = Math.floor(x * 7 + Math.sin(py * 40) * 0.6); const hz = Math.abs(Math.sin(quart * 12.9 + h * 78.2)); qs.push(borne(0.04 + [0, 0.2, 0.42, 0.52][h] + hz * 0.3 + al() * 0.05, 0.03, 0.93), al(), Math.hypot((x - 0.42) * 0.75, (py - 0.36) * 1.3)); }
  const gl = new BufferGeometry(); gl.setAttribute('position', new BufferAttribute(new Float32Array(pts), 3)); gl.setAttribute('aC', new BufferAttribute(new Float32Array(co), 4)); gl.setAttribute('aQ', new BufferAttribute(new Float32Array(qs), 3));
  const mLum = new ShaderMaterial({ vertexShader: S.LUM_V, fragmentShader: S.LUM_F, transparent: true, depthTest: false, depthWrite: false, blending: CustomBlending, blendEquation: AddEquation, blendSrc: OneFactor, blendDst: OneFactor, uniforms: { uVilleInv: { value: uVille.clone().invert() }, uCamVP, uK, uT, uCourant: { value: 1 }, uRep: { value: 0 }, uRepOn: { value: 0 }, uSaut: { value: 0 }, uLueurs: { value: V4(J.etats.courant.lueurs) }, uRayon: { value: V4(LU.r) }, uSomme: { value: V4(LU.somme) }, uRO: { value: new Vector3() }, uBande: mCiel.uniforms.uBande } });
  const lum = new Points(gl, mLum); lum.frustumCulled = false; lum.renderOrder = -1; sc.add(lum);

  // ── Flamme et poussière ──
  const gf = new PlaneGeometry(1, 1.3); gf.translate(0, 0.62, 0); const hF = 0.048;
  const mFl = new ShaderMaterial({ vertexShader: `varying vec2 q;uniform vec3 uO;void main(){q=vec2(position.x,position.y);vec4 m=viewMatrix*vec4(uO,1.);vec3 h=(viewMatrix*vec4(0.,1.,0.,0.)).xyz;m.xyz+=vec3(position.x*${(hF * 1.0).toFixed(4)},0.,0.)+h*position.y*${hF.toFixed(4)};m.z+=.012;gl_Position=projectionMatrix*m;}`, fragmentShader: S.FLAMME_F, transparent: true, depthWrite: false, depthTest: false, blending: CustomBlending, blendEquation: AddEquation, blendSrc: OneFactor, blendDst: OneFactor, uniforms: { uO: { value: flamme }, uT, uF: { value: 1 }, uP: { value: 1 } } });
  const mf = new Mesh(gf, mFl); mf.frustumCulled = false; mf.renderOrder = 8; sc.add(mf);
  const nP = 70, pp = new Float32Array(nP * 4); for (let i = 0; i < nP; i++) pp.set([flamme.x + (al() - 0.35) * 1.1, flamme.y + al() * 0.5 - 0.05, flamme.z + (al() - 0.4) * 0.8, al()], i * 4);
  const gp = new BufferGeometry(); gp.setAttribute('position', new BufferAttribute(new Float32Array(nP * 3), 3)); gp.setAttribute('aP', new BufferAttribute(pp, 4));
  const mP = new ShaderMaterial({ vertexShader: S.POUSSIERE_V, fragmentShader: S.POUSSIERE_F, transparent: true, depthWrite: false, blending: CustomBlending, blendEquation: AddEquation, blendSrc: OneFactor, blendDst: OneFactor, uniforms: { uT, uK: { value: 1 }, uFlamme: { value: flamme }, uLa: { value: 1 } } });
  const po = new Points(gp, mP); po.frustumCulled = false; po.renderOrder = 9; sc.add(po);

  // ── Étalonnage ──
  const cible2 = new WebGLRenderTarget(4, 4, { type: HalfFloatType, minFilter: LinearFilter, magFilter: LinearFilter, samples: 4 }), E = J.etal, titre = document.createElement('canvas'), tTitre = new CanvasTexture(titre); tTitre.generateMipmaps = false; tTitre.minFilter = LinearFilter; tTitre.premultiplyAlpha = false;
  const mFin = new ShaderMaterial({ vertexShader: 'varying vec2 v;void main(){v=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: S.FINAL_F, depthTest: false, depthWrite: false, blending: NoBlending, uniforms: { uS: { value: cible2.texture }, uTitre: { value: tTitre }, uR: { value: new Vector2() }, uEtal: { value: new Vector4(E.EXPO, E.PUISS, E.SAT, E.VIGN) }, uGrain: { value: E.GRAIN }, uFl: { value: new Vector4() }, uFlC: { value: new Vector3(1, 0.62, 0.26) }, uTi: { value: new Vector4(0, 0, 1, 1) }, uT, uLettres: { value: -1 }, uChaud: { value: 0 }, uNoir: { value: 1 }, uTOn: { value: 0 }, uBan: { value: 0 }, uBa: { value: new Vector2(0.14, 0.4) }, uCadre: { value: new Vector4(0.5, 0.5, 1, 1) } } });
  const sFin = new Scene(), qFin = new Mesh(plein(), mFin); qFin.frustumCulled = false; sFin.add(qFin); const cFin = new PerspectiveCamera();

  // ── État ──
  const cam = new PerspectiveCamera(30, 1, 0.03, 60), dep = R.depart[vue], matN = new Matrix4().fromArray(J.nkul), but0 = V3(dep.cible).applyMatrix4(matN), ptF = { grave: V3(R.frappe.grave).applyMatrix4(matN), aigu: V3(R.frappe.aigu).applyMatrix4(matN) };
  const e = { courant: 1, courantV: 1, entree: 0, lettres: -1, flamme: 1, px: 0, py: 0, lx: 0, ly: 0, msg: -1, msgF: 0, rep: -1, choc: 0, aube: 0 };
  let L = 1, H = 1, dpr = 1, frappes: { i: number; t: number; fait: boolean; vite: number; fin?: () => void }[] = [];
  const plafond = () => Math.min(devicePixelRatio || 1, 2);
  function taille() {
    L = innerWidth; H = innerHeight; r.setPixelRatio(dpr); r.setSize(L, H, false); cible2.setSize(Math.round(L * dpr), Math.round(H * dpr)); mFin.uniforms.uR.value.set(L, H); cam.aspect = L / H; dessinerTitre();
  }
  /** Champ vertical : le cadre du rendu couvre l'écran sans jamais montrer son bord. */
  const champRepos = () => { const t = Math.tan(champDe(C) / 2), ra = L / H; return 2 * Math.atan(ra >= C.ratio ? (t * C.ratio) / ra : t); };
  function dessinerTitre() {
    const h = document.querySelector<HTMLElement>('[data-titre-table]'); if (!h) return; const b = h.getBoundingClientRect(), k = Math.min(dpr, 1.5); titre.width = Math.max(2, Math.round(b.width * k)); titre.height = Math.max(2, Math.round(b.height * k)); const c = titre.getContext('2d', { willReadFrequently: true })!; c.scale(k, k); let n = 0;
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
  const contact = 0.62;
  function animer(f: (typeof frappes)[number]) {
    const m = mail[f.i], pt = f.i ? ptF.aigu : ptF.grave, t = f.t, A = { p: m.p, q: m.q }, B = poseFrappe(f.i, 1, pt), Z = poseFrappe(f.i, 0, pt), N = poseFrappe(f.i, 0.34, pt);
    const pas = (a: typeof A, b: typeof A, k: number, arc = 0) => { const p = a.p.clone().lerp(b.p, k); p.y += Math.sin(k * Math.PI) * arc; return { p, q: a.q.clone().slerp(b.q, k) }; };
    const c = t < 0.46 ? pas(A, B, doux(t / 0.46), 0.05) : t < contact ? pas(B, Z, ((t - 0.46) / (contact - 0.46)) ** 2.2) : t < 0.80 ? pas(Z, N, Math.sin(((t - contact) / 0.18) * 1.5708)) : pas(N, A, doux((t - 0.80) / 0.75), 0.07);
    m.o.matrix.compose(c.p, c.q, new Vector3(1, 1, 1)).multiply(m.loc); const leve = Math.min(doux(t / 0.18), 1 - doux((t - 1.34) / 0.2)); m.m.uniforms.uLeve.value = leve; mTable.uniforms.uSansOn.value = T['table0-lampe'] ? Math.max(mTable.uniforms.uSansOn.value, leve) : 0;
    const w = new Matrix4().compose(c.p, c.q, new Vector3(1, 1, 1)); com.uCapA.value.set(tete[f.i].bout, 0, 0).applyMatrix4(w); com.uCapB.value.set(tete[f.i].manche, 0, 0).applyMatrix4(w); com.uCapO.value = leve;
    if (!f.fait && t >= contact) { f.fait = true; f.fin?.(); com.uFrappe.value.copy(pt); e.msg = 0; e.msgF = 1; e.choc = 1; }
  }
  const frapper = (i: number, fin?: () => void) => { if (frappes.some((f) => f.i === i && f.t < 0.8)) return false; frappes = frappes.filter((f) => f.i !== i); frappes.push({ i, t: 0, fait: false, vite: 1, fin }); return true; };
  const rc = new Raycaster(); const viser = (x: number, y: number) => { rc.setFromCamera(new Vector2((x / L) * 2 - 1, 1 - (y / H) * 2), cam); const q = new Mesh(nkul.geometry, undefined); q.matrixWorld.copy(nkul.matrix); const s = rc.intersectObject(q, false)[0]; return s ? (s.point.clone().applyMatrix4(matN.clone().invert()).x > 0 ? 1 : 0) : -1; };

  const n1 = (x: number) => { const i = Math.floor(x), f = x - i, h = (k: number) => { const s = Math.sin(k * 127.1) * 43758.5; return s - Math.floor(s); }; return mix(h(i), h(i + 1), f * f * (3 - 2 * f)) * 2 - 1; };
  let vite = 0, moy = 16, chrono = 0, fige = false;
  function image(dt: number) {
    const t = (uT.value += dt); chrono += dt;
    // Le courant : la ville tombe par quartiers, puis l'œil s'habitue à la lampe seule.
    const d = e.courant > e.courantV ? dt / R.retour : -dt / R.coupure; e.courantV = borne(e.courant > e.courantV ? Math.min(e.courant, e.courantV + d) : Math.max(e.courant, e.courantV + d));
    const c = e.courantV, A = J.etats.courant, B = J.etats.coupure, k = doux((c - 0.05) / 0.75);
    e.lx += (e.px - e.lx) * (1 - Math.exp(-dt * 3)); e.ly += (e.py - e.ly) * (1 - Math.exp(-dt * 3));
    const vac = fige ? 1 : 1 + 0.035 * n1(t * 1.7) + 0.02 * n1(t * 5.3) + 0.012 * n1(t * 11); mFl.uniforms.uF.value = vac * e.flamme; mFl.uniforms.uP.value = fige ? 1 : (0.96 + 0.05 * n1(t * 2.3)) * Math.max(0.05, e.flamme);
    // À l'ouverture, la lampe est seule ; le ciel et la ville se lèvent pendant le recul.
    const au = doux(e.aube); dose.set(mix(B.ciel, A.ciel, k) * mix(0.12, 1, au), mix(B.porte, A.porte, doux((c - 0.12) / 0.3)) * au, mix(1.05, mix(B.lampe, A.lampe, k), au) * vac * e.flamme); com.uB.value = fige ? 0 : borne(0.5 * n1(t * 1.3) + 0.25 * n1(t * 3.7) + e.lx * 0.5, -0.7, 1);
    for (let i = 0; i < 3; i++) mCiel.uniforms.uVilleT.value.setComponent(i, mix(B.ville[i], A.ville[i], k) * mix(0.05, 1, au)); const rep = e.rep < 0 ? 0 : doux(e.rep / 0.9);
    lueurs.set(...(A.lueurs as [number, number, number, number])).multiplyScalar(au); (mLum.uniforms.uLueurs.value as Vector4).copy(lueurs); const on = (a: number) => doux((c - a) / 0.3); mCiel.uniforms.uLueurs.value.set(lueurs.x * on(0.6), lueurs.y * on(0.4), lueurs.z * Math.max(on(0.1), rep), 0); mLum.uniforms.uCourant.value = c; mLum.uniforms.uRepOn.value = e.rep >= 0 ? 1 : 0; mLum.uniforms.uRep.value = Math.max(0, e.rep) * 0.85;
    if (e.rep >= 0) e.rep = Math.min(4, e.rep + dt); if (c > 0.98 && e.rep > 1.6) e.rep = -1;
    mTable.uniforms.uSansOn.value = 0; com.uCapO.value = 0; frappes.forEach((f) => { f.t += dt * f.vite; animer(f); }); frappes = frappes.filter((f) => { if (f.t < 1.55) return true; const m = mail[f.i]; m.o.matrix.copy(m.repos).multiply(m.loc); m.m.uniforms.uLeve.value = 0; return false; });
    if (e.msg >= 0) { e.msg += dt; com.uMsg.value.set(e.msg * 2.6, 0.9 * e.msgF * Math.max(0, 1 - e.msg / 0.75) ** 0.8, 260, 0); if (e.msg > 0.75) { e.msg = -1; com.uMsg.value.y = 0; } }
    e.choc *= Math.exp(-dt * 9);

    // Caméra : un seul mouvement, de la frise à la table. Puis elle respire.
    const q = e.entree, s = doux(q) * 0.55 + (1 - (1 - q) ** 3) * 0.45, d0 = oeil.clone().lerp(but0, dep.avance), pos = d0.lerp(oeil, s), vise = but0.clone().add(new Vector3(dep.dx, 0, 0)).lerp(cible, 1 - (1 - s) ** 1.5), droite = new Vector3().crossVectors(vise.clone().sub(pos), new Vector3(0, 1, 0)).normalize(), calme = 0.25 + 0.75 * s;
    if (!fige) { pos.addScaledVector(droite, (e.lx * 0.055 + 0.006 * n1(t * 0.31)) * calme); pos.y += (-e.ly * 0.03 + 0.004 * n1(t * 0.27 + 9)) * calme; vise.y += e.choc * 0.0018 * Math.sin(t * 60); }
    cam.position.copy(pos); cam.lookAt(vise); const a0 = Math.log(Math.tan((dep.champ / 2) / 57.29578) * Math.min(1, C.ratio / (L / H))), a1 = Math.log(Math.tan(champRepos() / 2)); const tanV = Math.exp(mix(a0, a1, s)); cam.fov = 2 * Math.atan(tanV) * 57.29578; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    uCamInv.value.multiplyMatrices(new Matrix4().extractRotation(cam.matrixWorld), cam.projectionMatrixInverse); uCamVP.value.multiplyMatrices(cam.projectionMatrix, new Matrix4().extractRotation(cam.matrixWorld).invert());
    const ech = (H / (2 * tanV)) * ((2 * tanK) / 540); uK.value = ech * dpr; mP.uniforms.uK.value = (H * dpr) / 900; mP.uniforms.uLa.value = e.flamme * doux((q - 0.3) / 0.7);
    const pf = flamme.clone().add(new Vector3(0, 0.02, 0)).project(cam); mFin.uniforms.uFl.value.set(pf.x * 0.5 + 0.5, pf.y * 0.5 + 0.5, Math.max(ech, 0.1), dose.z / 1); const tr = Math.tan(champDe(C) / 2); mFin.uniforms.uCadre.value.set(0.5, 0.5, (L / H) * tanV / (tr * C.ratio) , tanV / tr).multiply(new Vector4(1, 1, mix(0.0, 1, s) || 0.001, mix(0.0, 1, s) || 0.001));
    mFin.uniforms.uLettres.value = e.lettres; mFin.uniforms.uBan.value = doux(e.lettres / 8); mFin.uniforms.uChaud.value = 1 - k; mCiel.uniforms.uBande.value = 1;
    r.setRenderTarget(cible2); r.clear(); r.render(sc, cam); r.setRenderTarget(null); r.render(sFin, cFin);
    // La définition suit la vitesse réelle.
    if (chrono > 1.2 && !fige) { moy += (dt * 1000 - moy) * 0.06; if (++vite > 40) { vite = 0; const av = dpr; if (moy > 22 && dpr > 0.65) dpr = Math.max(0.65, dpr * 0.86); if (dpr !== av) taille(); } }
  }
  addEventListener('resize', () => { if (portrait() !== (vue === 'M')) { location.reload(); return; } taille(); });
  dpr = plafond(); taille(); await r.compileAsync(sc, cam); await r.compileAsync(sFin, cFin); e.flamme = 1; image(0.0001); avance(1);
  /** La frise à l'écran : la mèche, puis n triangles gravés, de bas en haut (mesures de nkul_high.py). */
  const frise = (n: number) => { cam.updateMatrixWorld(); const l: number[][] = []; for (const [x, dec] of [[-0.484, 0], [-0.534, 0.5]]) for (let j = 0; j < 34; j++) { const t = (2 * Math.PI * (j + dec)) / 34; if (Math.sin(t) < -0.55) continue; const p = new Vector3(x, 0.14 * Math.sin(t), -0.185 * Math.cos(t)), no = new Vector3(0, Math.sin(t) / 0.14, -Math.cos(t) / 0.185).normalize().transformDirection(matN); p.applyMatrix4(matN); if (no.dot(cam.position.clone().sub(p).normalize()) < 0.3) continue; const h = 0.034; const q = p.clone().project(cam), q2 = p.clone().add(new Vector3(0, h, 0)).project(cam); const r = Math.abs(q2.y - q.y) / 2; if (Math.abs(q.y) < 0.98) l.push([q.x * 0.5 + 0.5, 0.5 - q.y * 0.5, r * 1.5, r * 1.25]); }
    const f = flamme.clone().add(new Vector3(0, 0.012, 0)).project(cam), fx = f.x * 0.5 + 0.5, fy = 0.5 - f.y * 0.5, ds = (q: number[]) => Math.hypot((q[0] - fx) * (L / H), q[1] - fy); l.sort((a, b) => ds(a) - ds(b)); return { feu: [f.x * 0.5 + 0.5, 0.5 - f.y * 0.5], tri: Array.from({ length: n }, (_, i) => l[Math.round((i * (l.length - 1)) / (n - 1))]), ratio: L / H, visibles: l.length }; };
  return { image, e, frise, frapper, viser, vue, repondre: () => { if (e.rep < 0 || e.rep > 1.2) e.rep = 0; }, reposer: () => { e.rep = -1; }, titre: dessinerTitre, reglerDpr: (x: number) => { dpr = x; taille(); }, figer: (x: boolean) => { fige = x; }, poids: () => [...recu.values()].reduce((a, b) => a + b.size, 0), info: r.info };
}
function V4(a: number[]) { return new Vector4(a[0], a[1], a[2], a[3]); }
void Color;
