// La toile unique, persistante d'une page à l'autre.
import { ACESFilmicToneMapping, EquirectangularReflectionMapping, PCFShadowMap, PerspectiveCamera, PMREMGenerator, SRGBColorSpace, WebGLRenderer, type Texture } from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { HDRLoader } from 'three/examples/jsm/loaders/HDRLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { ecouter, page, zones } from '../bus';
import { retenir, type Niveau } from '../niveau';
import { Appareils, Nkul } from './acteurs';
import { Papier } from './papier';
import { mettreEnScene } from './choregraphie';

export type Scene3D = { nkul?: Nkul; tels?: Appareils; tel?: Appareils; portable?: Appareils; papier: Papier };

export async function creerScene(niveau: Niveau, renoncer: () => void) {
  const toile = document.getElementById('scene') as HTMLCanvasElement;
  const r = new WebGLRenderer({ canvas: toile, alpha: true, antialias: true, powerPreference: 'high-performance', premultipliedAlpha: true });
  r.autoClear = false; r.outputColorSpace = SRGBColorSpace; r.toneMapping = ACESFilmicToneMapping; r.toneMappingExposure = 1.05;
  const grand = niveau === 2;
  if (grand) { r.shadowMap.enabled = true; r.shadowMap.type = PCFShadowMap; }
  const plafond = () => Math.min(devicePixelRatio || 1, grand ? 2 : 1.25);
  let dpr = plafond();
  const gltf = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  const pmrem = new PMREMGenerator(r);
  const env: Promise<Texture> = new HDRLoader().loadAsync(`/env/studio-${grand ? 512 : 256}.hdr`).then((t) => {
    t.mapping = EquirectangularReflectionMapping; const e = pmrem.fromEquirectangular(t).texture; t.dispose(); pmrem.dispose(); return e;
  });
  const scene: Scene3D = { papier: new Papier(grand) };
  const encours = new Map<string, Promise<void>>();
  const besoin = (nom: 'nkul' | 'tels' | 'tel' | 'portable') => {
    if (!encours.has(nom)) encours.set(nom, (async () => {
      const fichier = { nkul: `nkul@${grand ? 2 : 1}k`, tels: 'phone', tel: 'phone', portable: 'laptop' }[nom];
      const [g, e] = await Promise.all([gltf.loadAsync(`/models/${fichier}.glb`), env]);
      if (nom === 'nkul') scene.nkul = new Nkul(g, e, grand);
      else if (nom === 'tels') { const a = new Appareils(g, e, 3, 0.45, true); await Promise.all([0, 1, 2].map((i) => a.montrer(i, 'messenger'))); scene.tels = a; }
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
  toile.addEventListener('webglcontextlost', (e) => { e.preventDefault(); mort = true; retenir(0); renoncer(); });

  ecouter((f) => {
    const c = f.x !== undefined ? { x: f.x, y: f.y! } : scene.nkul?.visible ? scene.nkul.centre() : { x: page.L / 2, y: page.H / 2 };
    scene.papier.frappe(c.x, c.y, f.force); scene.papier.bat = Math.max(scene.papier.bat, f.force);
    if (scene.nkul?.visible) scene.nkul.frapper(f.voix);
  });

  let mort = false, propre = false; const temps: number[] = []; const essai = new URLSearchParams(location.search).has('niveau');
  let atelier: ((s: Scene3D) => void) | null = null;
  function image(dt: number) {
    if (mort) return;
    // « Atelier » : rendu des images fixes du site, hors ligne.
    if (atelier) { r.clear(); atelier(scene); for (const a of [scene.portable, scene.tels, scene.nkul, scene.tel]) a?.rendre(r, 9, 0); return; }
    mettreEnScene(scene, besoin, dt);
    const acteurs = [scene.portable, scene.tels, scene.nkul, scene.tel].filter((a) => a?.visible);
    const cache = page.ton === 'cache';
    if (cache || (!acteurs.length && !scene.papier.vivant)) { if (!propre) { r.clear(); propre = true; } return; }
    propre = false;
    r.clear(); scene.papier.rendre(r, dt);
    for (const a of [scene.portable, scene.tels, scene.nkul, scene.tel]) a?.rendre(r, dt, 1);
    // Mesure sur de vraies images : on baisse la définition, puis on renonce.
    if (!essai && scene.nkul && temps.length < 1e9) {
      temps.push(dt * 1000);
      if (temps.length >= 45) {
        const m = [...temps].sort((a, b) => a - b)[22]; temps.length = 0;
        if (m > 24 && dpr > 0.8) { dpr = Math.max(0.75, dpr * 0.8); taille(); }
        else if (m > 60 && dpr <= 0.8) { mort = true; r.clear(); retenir(0); renoncer(); }
      }
    }
  }
  return {
    image, besoin, atelier: (f: (s: Scene3D) => void) => { atelier = f; },
    nouvellePage() { scene.papier.titre(dpr); },
    toucher: (x: number, y: number, saut?: boolean) => scene.papier.toucher(x, y, saut),
    pretNkul: () => !!scene.nkul,
    zones,
  };
}
