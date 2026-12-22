// La toile unique, persistante d'une page à l'autre.
import { ACESFilmicToneMapping, EquirectangularReflectionMapping, PCFShadowMap, PerspectiveCamera, PMREMGenerator, SRGBColorSpace, WebGLRenderer, type Texture } from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { HDRLoader } from 'three/examples/jsm/loaders/HDRLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { ecouter, page, zones } from '../bus';
import { Air } from './air';
import { Blocs, Foule } from './foule';
import { Portrait } from './portrait';
import { Appareils, ecran, Nkul } from './acteurs';
import { Papier } from './papier';
import { mettreEnScene } from './choregraphie';
import { products } from '../../products';

const COULEURS = products.map((p) => p.accent);

export type Scene3D = { nkul?: Nkul; tels?: Appareils; tel?: Appareils; portable?: Appareils; effi?: Portrait; quatre?: Appareils; foule: Foule; blocs: Blocs; papier: Papier; air: Air };
export type Nom = 'nkul' | 'tels' | 'tel' | 'portable' | 'effi' | 'quatre';

export async function creerScene(renoncer: () => void) {
  const toile = document.getElementById('scene') as HTMLCanvasElement;
  const r = new WebGLRenderer({ canvas: toile, alpha: true, antialias: true, powerPreference: 'high-performance', premultipliedAlpha: true });
  r.autoClear = false; r.outputColorSpace = SRGBColorSpace; r.toneMapping = ACESFilmicToneMapping; r.toneMappingExposure = 1.05;
  r.setClearColor(0, 0);
  // Même voyage partout ; seule la finesse des fichiers suit le nombre réel de pixels.
  const grand = Math.max(innerWidth, innerHeight * 0.75) * Math.min(devicePixelRatio || 1, 2) > 1300;
  r.shadowMap.enabled = true; r.shadowMap.type = PCFShadowMap; r.shadowMap.autoUpdate = false;
  const plafond = () => Math.min(devicePixelRatio || 1, 2);
  let dpr = plafond();
  const gltf = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  const pmrem = new PMREMGenerator(r);
  const env: Promise<Texture> = new HDRLoader().loadAsync(`/env/studio-${grand ? 512 : 256}.hdr`).then((t) => {
    t.mapping = EquirectangularReflectionMapping; const e = pmrem.fromEquirectangular(t).texture; t.dispose(); pmrem.dispose(); return e;
  });
  const scene: Scene3D = { papier: new Papier(true), air: new Air(), foule: new Foule(), blocs: new Blocs() };
  const encours = new Map<string, Promise<void>>();
  const besoin = (nom: Nom) => {
    if (!encours.has(nom)) encours.set(nom, (async () => {
      if (nom === 'effi') { scene.effi = await Portrait.charger(await env, COULEURS); return; }
      const fichier = { nkul: `nkul@${grand ? 2 : 1}k`, tels: 'phone', tel: 'phone', portable: 'laptop', quatre: 'phone' }[nom];
      const [g, e] = await Promise.all([gltf.loadAsync(`/models/${fichier}.glb`), env]);
      if (nom === 'nkul') scene.nkul = new Nkul(g, e, true);
      else if (nom === 'tels') { const a = new Appareils(g, e, 3, 0.45, true); const l = document.documentElement.lang === 'fr' ? 'fr' : 'en'; await Promise.all([a.montrer(0, `msg-trois-${l}`, 'drop'), a.montrer(1, `msg-vide-${l}`, 'parole-1'), a.montrer(2, `msg-trois-${l}`, `msg-vide-${l}`), ecran(`msg-tout-${l}`), ecran('parole-2')]); a.preparerBulles(2, 0, l === 'fr'); scene.tels = a; }
      else if (nom === 'quatre') { const a = new Appareils(g, e, 4, 0.45, true); await Promise.all([0, 1, 2, 3].map((i) => a.montrer(i, 'drop'))); scene.quatre = a; }
      else if (nom === 'tel') scene.tel = new Appareils(g, e, 1, 0.45);
      else { const a = new Appareils(g, e, 1, 1.6); await a.montrer(0, 'nexfleet'); scene.portable = a; }
      if (nom === 'nkul') { r.compile(scene.nkul!.scene, new PerspectiveCamera()); }
    })());
    return encours.get(nom)!;
  };

  function taille() {
    r.setPixelRatio(dpr); r.setSize(page.L, page.H, false); scene.papier.taille(page.L, page.H, dpr);
  }
  taille();
  addEventListener('resize', () => { dpr = Math.min(dpr, plafond()); taille(); });
  toile.addEventListener('webglcontextlost', (e) => { e.preventDefault(); mort = true; renoncer(); });

  ecouter((f) => {
    const c = f.x !== undefined ? { x: f.x, y: f.y! } : scene.nkul?.visible ? scene.nkul.centre() : { x: page.L / 2, y: page.H / 2 };
    scene.papier.frappe(c.x, c.y, f.force); scene.papier.bat = Math.max(scene.papier.bat, f.force); if (scene.effi) scene.effi.pulse = Math.max(scene.effi.pulse, f.force);
    if (scene.nkul?.visible) { scene.nkul.frapper(f.voix); ombres = 1; }
  });

  let mort = false, propre = false, baisse = false, ombres = 1; const temps: number[] = []; const essai = new URLSearchParams(location.search).has('essai');
  let atelier: ((s: Scene3D) => void) | null = null;
  function image(dt: number) {
    if (mort) return;
    // « Atelier » : rendu des images fixes du site, hors ligne.
    if (atelier) { r.clear(); atelier(scene); for (const a of [scene.portable, scene.tels, scene.nkul, scene.tel]) a?.rendre(r, 9, 0); return; }
    mettreEnScene(scene, besoin, dt);
    const tous = [scene.effi, scene.portable, scene.tels, scene.quatre, scene.nkul, scene.tel];
    const cache = page.ton === 'cache';
    if (cache || (!tous.some((a) => a?.visible) && !scene.papier.vivant && scene.air.force < 0.01 && !scene.foule.actif)) { if (!propre) { r.clear(); propre = true; } return; }
    propre = false;
    // Les ombres du tambour ne sont recalculées que quand les mailloches bougent.
    if (ombres > 0 && scene.nkul?.visible) { ombres -= dt; r.shadowMap.needsUpdate = true; }
    r.clear(); scene.papier.rendre(r, dt); scene.air.avancer(dt, dpr); scene.air.rendre(r, 0); scene.air.rendre(r, 1);
    if (scene.effi) { scene.effi.sim = scene.papier.textures; scene.effi.dpr = dpr; }
    scene.foule.rendre(r, dt, dpr);
    for (const a of tous) a?.rendre(r, dt, 1);
    scene.blocs.rendre(r, dt, dpr);
    // La définition s'ajuste seule quand les images ralentissent, et remonte quand il y a de la marge.
    if (!essai && scene.nkul) {
      temps.push(dt * 1000);
      if (temps.length >= 45) {
        const m = [...temps].sort((a, b) => a - b)[22]; temps.length = 0;
        const avant = dpr;
        if (m > 21 && dpr > 0.6) dpr = Math.max(0.6, dpr * 0.84); else if (m < 12 && dpr < plafond() && !baisse) dpr = Math.min(plafond(), dpr * 1.12);
        if (dpr < avant) baisse = true;
        if (dpr !== avant) taille();
      }
    }
  }
  return {
    image, besoin, atelier: (f: (s: Scene3D) => void) => { atelier = f; },
    nouvellePage() { scene.papier.titre(dpr); },
    toucher: (x: number, y: number, saut?: boolean) => scene.papier.toucher(x, y, saut),
    pretNkul: () => !!scene.nkul, pretEffi: () => !!scene.effi,
    zones,
  };
}
