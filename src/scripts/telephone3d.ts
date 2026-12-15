// LE TÉLÉPHONE EN 3D — au centre de l'accueil, comme le produit d'Oryzo.
//
// Un téléphone construit en géométrie (pas de modèle à télécharger) : cadre
// en titane, verre, îlot de la caméra, bloc photo au dos, boutons. L'écran
// est une vraie capture de l'app redessinée (public/3d). Éclairage de studio
// (RoomEnvironment), ombre de contact douce.
//
// Il vit dans une toile fixe derrière l'accroche et la scène : il se
// redresse, pivote et se pose pendant qu'on défile, suit doucement la
// souris, puis s'efface quand vient le manifeste.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

type Options = { toile: HTMLCanvasElement; racine: string; rendu?: boolean };

const L = 0.75; // largeur
const H = 1.6; // hauteur
const E = 0.085; // épaisseur
const R = 0.12; // rayon des coins

function rectArrondi(w: number, h: number, r: number) {
  const s = new THREE.Shape();
  const x = -w / 2, y = -h / 2;
  s.moveTo(x + r, y);
  s.lineTo(x + w - r, y);
  s.quadraticCurveTo(x + w, y, x + w, y + r);
  s.lineTo(x + w, y + h - r);
  s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h);
  s.quadraticCurveTo(x, y + h, x, y + h - r);
  s.lineTo(x, y + r);
  s.quadraticCurveTo(x, y, x + r, y);
  return s;
}

/** Une forme plate dont les UV couvrent exactement l'image (0→1). */
function planArrondi(w: number, h: number, r: number) {
  const g = new THREE.ShapeGeometry(rectArrondi(w, h, r), 24);
  const pos = g.attributes.position;
  const uv = new Float32Array(pos.count * 2);
  for (let i = 0; i < pos.count; i++) {
    uv[i * 2] = (pos.getX(i) + w / 2) / w;
    uv[i * 2 + 1] = (pos.getY(i) + h / 2) / h;
  }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  return g;
}

export function demarrerTelephone3D({ toile, racine, rendu = false }: Options) {
  const sombre = () => {
    const h = document.documentElement;
    return h.dataset.theme ? h.dataset.theme === 'sombre' : matchMedia('(prefers-color-scheme: dark)').matches;
  };

  const renderer = new THREE.WebGLRenderer({ canvas: toile, antialias: true, alpha: true, preserveDrawingBuffer: rendu });
  renderer.setPixelRatio(Math.min(devicePixelRatio, rendu ? 3 : 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;

  const camera = new THREE.PerspectiveCamera(28, 1, 0.1, 50);
  camera.position.set(0, 0, 5.2);

  // Lumières : une principale chaude, un contre-jour froid.
  const cle = new THREE.DirectionalLight(0xfff4e8, 2.2);
  cle.position.set(2.5, 3, 4);
  scene.add(cle);
  const contre = new THREE.DirectionalLight(0x9fc4ff, 1.4);
  contre.position.set(-3, 1, -3);
  scene.add(contre);

  // ---- Le téléphone
  const tel = new THREE.Group();
  const pivot = new THREE.Group();
  pivot.add(tel);
  scene.add(pivot);

  const titane = new THREE.MeshPhysicalMaterial({ metalness: 1, roughness: 0.32, clearcoat: 0.4, clearcoatRoughness: 0.25 });
  const corps = new THREE.Mesh(new RoundedBoxGeometry(L, H, E, 10, R), titane);
  tel.add(corps);

  // Le dos en verre dépoli.
  const verreDos = new THREE.MeshPhysicalMaterial({ roughness: 0.55, metalness: 0.1, clearcoat: 1, clearcoatRoughness: 0.4 });
  const dos = new THREE.Mesh(planArrondi(L - 0.03, H - 0.03, R - 0.012), verreDos);
  dos.position.z = -E / 2 - 0.0008;
  dos.rotation.y = Math.PI;
  tel.add(dos);

  // Le bloc photo.
  const bloc = new THREE.Mesh(new RoundedBoxGeometry(0.32, 0.32, 0.03, 6, 0.07), verreDos);
  bloc.position.set(-L / 2 + 0.22, H / 2 - 0.22, -E / 2 - 0.012);
  tel.add(bloc);
  const objectifMat = new THREE.MeshPhysicalMaterial({ color: 0x0b0c10, metalness: 0.6, roughness: 0.12, clearcoat: 1 });
  const bagueMat = new THREE.MeshPhysicalMaterial({ metalness: 1, roughness: 0.2 });
  [[-0.07, 0.07], [0.07, 0.0], [-0.07, -0.07]].forEach(([x, y]) => {
    const bague = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.058, 0.02, 40), bagueMat);
    bague.rotation.x = Math.PI / 2;
    bague.position.set(bloc.position.x + x, bloc.position.y + y, -E / 2 - 0.035);
    tel.add(bague);
    const lentille = new THREE.Mesh(new THREE.CircleGeometry(0.045, 40), objectifMat);
    lentille.rotation.y = Math.PI;
    lentille.position.set(bague.position.x, bague.position.y, -E / 2 - 0.0455);
    tel.add(lentille);
  });

  // Les boutons sur la tranche.
  const bouton = (y: number, h: number, cote: number) => {
    const b = new THREE.Mesh(new RoundedBoxGeometry(0.014, h, 0.03, 3, 0.006), titane);
    b.position.set(cote * (L / 2 + 0.004), y, 0);
    tel.add(b);
  };
  bouton(0.35, 0.22, 1);
  bouton(0.45, 0.1, -1);
  bouton(0.28, 0.16, -1);

  // La façade : bordure noire, écran, îlot, et le verre qui reflète.
  const bordure = new THREE.Mesh(planArrondi(L - 0.02, H - 0.02, R - 0.01), new THREE.MeshBasicMaterial({ color: 0x050505 }));
  bordure.position.z = E / 2 + 0.0005;
  tel.add(bordure);

  const chargeur = new THREE.TextureLoader();
  const textures: Record<string, THREE.Texture> = {};
  const texture = (nom: string) => {
    if (!textures[nom]) {
      const t = chargeur.load(`${racine}/3d/ecran-${nom}.jpg`, () => rendre());
      t.colorSpace = THREE.SRGBColorSpace;
      t.anisotropy = renderer.capabilities.getMaxAnisotropy();
      textures[nom] = t;
    }
    return textures[nom];
  };
  const ecranMat = new THREE.MeshBasicMaterial({ toneMapped: false });
  const ecran = new THREE.Mesh(planArrondi(L - 0.06, H - 0.06, R - 0.03), ecranMat);
  ecran.position.z = E / 2 + 0.001;
  tel.add(ecran);

  const ilot = new THREE.Mesh(planArrondi(0.2, 0.058, 0.029), new THREE.MeshBasicMaterial({ color: 0x000000 }));
  ilot.position.set(0, H / 2 - 0.085, E / 2 + 0.0015);
  tel.add(ilot);

  const verre = new THREE.Mesh(
    planArrondi(L - 0.02, H - 0.02, R - 0.01),
    new THREE.MeshPhysicalMaterial({ transparent: true, opacity: 0.12, roughness: 0.04, metalness: 0, clearcoat: 1, envMapIntensity: 1.6 }),
  );
  verre.position.z = E / 2 + 0.002;
  tel.add(verre);

  // L'ombre de contact, douce, sous le téléphone.
  const ombreCanvas = document.createElement('canvas');
  ombreCanvas.width = ombreCanvas.height = 128;
  const c2d = ombreCanvas.getContext('2d')!;
  const grad = c2d.createRadialGradient(64, 64, 0, 64, 64, 64);
  grad.addColorStop(0, 'rgba(0,0,0,0.45)');
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  c2d.fillStyle = grad;
  c2d.fillRect(0, 0, 128, 128);
  const ombre = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 0.35), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(ombreCanvas), transparent: true, depthWrite: false }));
  ombre.rotation.x = -Math.PI / 2;
  ombre.position.y = -H / 2 - 0.25;
  scene.add(ombre);

  // Le thème : titane naturel en clair, titane noir en sombre.
  const appliquerTheme = () => {
    const s = sombre();
    titane.color.set(s ? 0x2a2b2f : 0xcfcac2);
    verreDos.color.set(s ? 0x1d1e22 : 0xdcd7cf);
    bagueMat.color.set(s ? 0x3a3b40 : 0xd9d4cc);
    ecranMat.map = texture(`discussion-${s ? 'sombre' : 'clair'}`);
    ecranMat.needsUpdate = true;
    (ombre.material as THREE.MeshBasicMaterial).opacity = s ? 0.9 : 0.55;
    rendre();
  };
  new MutationObserver(appliquerTheme).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', appliquerTheme);

  // ---- Taille
  const taille = () => {
    const w = toile.clientWidth, h = toile.clientHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    rendre();
  };
  new ResizeObserver(taille).observe(toile);

  // ---- Le mouvement : défilement (p), souris (mx, my), flottement.
  let p = 0, pCible = 0, mx = 0, my = 0, mxC = 0, myC = 0;
  const lisse = (a: number, b: number, t: number) => a + (b - a) * t;
  const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  const entre = (v: number, a: number, b: number) => Math.min(1, Math.max(0, (v - a) / (b - a)));

  const poser = (temps: number) => {
    // 0 → 0,35 : de trois-quarts, en bas de l'accroche, il se redresse.
    // 0,35 → 0,8 : de face, au centre, il grossit (les légendes défilent).
    // 0,8 → 1 : un tour complet qui montre le dos, puis il s'efface.
    const a = ease(entre(p, 0, 0.35));
    const b = ease(entre(p, 0.35, 0.8));
    const c = ease(entre(p, 0.8, 1));
    const flotte = rendu ? 0 : Math.sin(temps * 0.0012) * 0.025;
    pivot.position.y = rendu ? 0 : lisse(0.02, 0, a) + flotte;
    pivot.position.x = 0;
    const echelle = lisse(0.92, 1.0, a) * lisse(1.0, 1.32, b) * lisse(1, 0.9, c);
    pivot.scale.setScalar(echelle);
    tel.rotation.y = lisse(-0.62, 0, a) + mxC * 0.25 + c * Math.PI * 2;
    tel.rotation.x = lisse(0.32, 0.04, a) - myC * 0.15;
    tel.rotation.z = lisse(0.12, 0, a);
    ombre.position.y = pivot.position.y - (H / 2) * echelle - 0.22;
    ombre.scale.setScalar(echelle);
  };

  let anime = false;
  function rendre() {
    if (anime) return;
    requestAnimationFrame((t) => {
      poser(t);
      renderer.render(scene, camera);
    });
  }

  if (rendu) {
    // Rendu fixe pour l'image des téléphones (?rendu=angle).
    const angle = new URLSearchParams(location.search).get('rendu') ?? 'face';
    p = pCible = angle === 'face' ? 0.5 : angle === 'dos' ? 0.9 : 0.12;
    document.documentElement.classList.add('tel3d');
    toile.style.background = 'transparent';
    appliquerTheme();
    taille();
    return;
  }

  addEventListener('pointermove', (e) => {
    mx = (e.clientX / innerWidth - 0.5) * 2;
    my = (e.clientY / innerHeight - 0.5) * 2;
  });
  const zone = document.querySelector<HTMLElement>('[data-scene]');
  const hero = document.querySelector<HTMLElement>('[data-hero]');
  const majDefilement = () => {
    if (!zone || !hero) return;
    // L'ouverture a son propre téléphone (l'image du collage) : le 3D
    // n'apparaît qu'en entrant dans la scène, puis s'efface après elle.
    const debut = zone.offsetTop - innerHeight;
    const fin = zone.offsetTop + zone.offsetHeight - innerHeight;
    pCible = Math.min(1, Math.max(0, (scrollY - debut) / Math.max(1, fin - debut)));
    const avant = (scrollY - (zone.offsetTop - innerHeight * 0.5)) / (innerHeight * 0.4);
    const apres = (scrollY - fin) / (innerHeight * 0.5);
    toile.style.opacity = String(Math.max(0, Math.min(1, avant, 1 - apres)));
  };
  addEventListener('scroll', majDefilement, { passive: true });
  majDefilement();
  appliquerTheme();
  taille();

  anime = true;
  const boucle = (t: number) => {
    p = lisse(p, pCible, 0.09);
    mxC = lisse(mxC, mx, 0.05);
    myC = lisse(myC, my, 0.05);
    if (toile.style.opacity !== '0') {
      poser(t);
      renderer.render(scene, camera);
    }
    requestAnimationFrame(boucle);
  };
  requestAnimationFrame(boucle);
  document.documentElement.classList.add('tel3d');
}
