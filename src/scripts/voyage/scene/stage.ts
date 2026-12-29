// La toile unique, persistante d'une page à l'autre.
import { ACESFilmicToneMapping, EquirectangularReflectionMapping, PCFShadowMap, PerspectiveCamera, PMREMGenerator, SRGBColorSpace, WebGLRenderer, type Texture } from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { HDRLoader } from 'three/examples/jsm/loaders/HDRLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { ecouter, page } from '../bus';
import { Air } from './air';
import { Appareils, ecran, Nkul } from './acteurs';
import { Papier } from './papier';
import { mettreEnScene } from './choregraphie';

const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

export type Scene3D = { nkul?: Nkul; tels?: Appareils; portable?: Appareils; papier: Papier; air: Air };
export type Nom = 'nkul' | 'tels' | 'portable';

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
  const env: Promise<Texture> = new HDRLoader().loadAsync(`${BASE}/voyage/env/studio-${grand ? 512 : 256}.hdr`).then((t) => {
    t.mapping = EquirectangularReflectionMapping; const e = pmrem.fromEquirectangular(t).texture; t.dispose(); pmrem.dispose(); return e;
  });
  const scene: Scene3D = { papier: new Papier(true), air: new Air() };
  const encours = new Map<string, Promise<void>>();
  const besoin = (nom: Nom) => {
    if (!encours.has(nom)) encours.set(nom, (async () => {
      const fichier = { nkul: `nkul-${grand ? 2 : 1}k`, tels: 'telephone', portable: 'portable' }[nom], l = page.langue;
      const [g, e] = await Promise.all([gltf.loadAsync(`${BASE}/voyage/modeles/${fichier}.glb`), env]);
      if (nom === 'nkul') scene.nkul = new Nkul(g, e, true);
      else if (nom === 'tels') {
        const a = new Appareils(g, e, 5, 0.45, true);
        await Promise.all([a.montrer(0, `env-${l}`), a.montrer(1, `env-${l}`), a.montrer(2, `rec-${l}`, `vide-${l}`), a.preparerBulles(2, 0, l)]); scene.tels = a;
        // Les écrans des forces arrivent ensuite, sans retenir la scène.
        void Promise.all([ecran(`complet-${l}`), ecran(`appel-${l}`), ecran(`appel2-${l}`)]);
      } else { const a = new Appareils(g, e, 1, 1.6); await a.montrer(0, 'droplet-id'); scene.portable = a; }
      if (nom === 'nkul') { r.compile(scene.nkul!.scene, new PerspectiveCamera()); }
    })());
    return encours.get(nom)!;
  };

  function taille() {
    r.setPixelRatio(dpr); r.setSize(page.L, page.H, false); scene.papier.taille(page.L, page.H, dpr);
  }
  taille();
  toile.addEventListener('webglcontextlost', (e) => { e.preventDefault(); mort = true; renoncer(); });

  ecouter((f) => {
    const c = f.x !== undefined ? { x: f.x, y: f.y! } : scene.nkul?.visible ? scene.nkul.centre() : { x: page.L / 2, y: page.H / 2 };
    scene.papier.frappe(c.x, c.y, f.force); scene.papier.bat = Math.max(scene.papier.bat, f.force);
    if (scene.nkul?.visible) { scene.nkul.frapper(f.voix); ombres = 1; }
  });

  let mort = false, propre = false, baisse = false, ombres = 1; const temps: number[] = []; const essai = new URLSearchParams(location.search).has('essai');
  let atelier: ((s: Scene3D) => void) | null = null;
  function image(dt: number) {
    if (mort) return;
    // « Atelier » : rendu des images fixes du site, hors ligne.
    if (atelier) { r.clear(); atelier(scene); for (const a of [scene.portable, scene.tels, scene.nkul]) a?.rendre(r, 9, 0); return; }
    mettreEnScene(scene, besoin, dt);
    const tous = [scene.portable, scene.tels, scene.nkul];
    const cache = page.ton === 'cache';
    if (cache || (!tous.some((a) => a?.visible) && !scene.papier.vivant && scene.air.force < 0.01)) { if (!propre) { r.clear(); propre = true; } return; }
    propre = false;
    // Les ombres du tambour ne sont recalculées que quand les mailloches bougent.
    if (ombres > 0 && scene.nkul?.visible) { ombres -= dt; r.shadowMap.needsUpdate = true; }
    r.clear(); scene.papier.rendre(r, dt); scene.air.avancer(dt, dpr); scene.air.rendre(r, 0); scene.air.rendre(r, 1);
    for (const a of tous) a?.rendre(r, dt, 1);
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
    nouvellePage() { dpr = Math.min(dpr, plafond()); taille(); scene.papier.titre(dpr); propre = false; },
    toucher: (x: number, y: number, saut?: boolean) => scene.papier.toucher(x, y, saut),
    pretNkul: () => !!scene.nkul,
    /** La place à l'écran du téléphone i, tant qu'il est là. */
    place: (i: number) => (scene.tels?.visible ? scene.tels.place(i) : null),
  };
}
