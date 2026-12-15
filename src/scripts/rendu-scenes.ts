// RENDUS HORS LIGNE (outil, jamais chargé par le site) : des scènes 3D
// photographiées une fois, pour en faire des images.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

const L = 0.75, H = 1.6, E = 0.085, R = 0.12;
function forme(w: number, h: number, r: number) {
  const s = new THREE.Shape(); const x = -w / 2, y = -h / 2;
  s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r);
  s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r); s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y);
  return s;
}
function plan(w: number, h: number, r: number) {
  const g = new THREE.ShapeGeometry(forme(w, h, r), 24); const p = g.attributes.position;
  const uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) { uv[i * 2] = (p.getX(i) + w / 2) / w; uv[i * 2 + 1] = (p.getY(i) + h / 2) / h; }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); return g;
}
function telephone(tex: THREE.Texture | null, sombre: boolean, allume = 1) {
  const g = new THREE.Group();
  const titane = new THREE.MeshPhysicalMaterial({ color: sombre ? 0x2a2b2f : 0xcfcac2, metalness: 1, roughness: 0.3, clearcoat: 0.4 });
  g.add(new THREE.Mesh(new RoundedBoxGeometry(L, H, E, 8, R), titane));
  const b = new THREE.Mesh(plan(L - 0.02, H - 0.02, R - 0.01), new THREE.MeshBasicMaterial({ color: 0x050505 }));
  b.position.z = E / 2 + 0.0005; g.add(b);
  const ec = new THREE.Mesh(plan(L - 0.06, H - 0.06, R - 0.03), tex ? new THREE.MeshBasicMaterial({ map: tex, toneMapped: false, color: new THREE.Color(allume, allume, allume) }) : new THREE.MeshBasicMaterial({ color: 0x0a0a0c }));
  ec.position.z = E / 2 + 0.001; g.add(ec);
  const il = new THREE.Mesh(plan(0.2, 0.058, 0.029), new THREE.MeshBasicMaterial({ color: 0 }));
  il.position.set(0, H / 2 - 0.085, E / 2 + 0.0015); g.add(il);
  const v = new THREE.Mesh(plan(L - 0.02, H - 0.02, R - 0.01), new THREE.MeshPhysicalMaterial({ transparent: true, opacity: 0.1, roughness: 0.03, clearcoat: 1, envMapIntensity: 1.8 }));
  v.position.z = E / 2 + 0.002; g.add(v);
  return g;
}

export async function rendre(toile: HTMLCanvasElement) {
  const q = new URLSearchParams(location.search);
  const sombre = q.get('theme') === 'sombre';
  const w = Number(q.get('w') ?? 2400), h = Number(q.get('h') ?? 1400);
  toile.width = w; toile.height = h;
  const r = new THREE.WebGLRenderer({ canvas: toile, antialias: true, alpha: true, preserveDrawingBuffer: true });
  r.outputColorSpace = THREE.SRGBColorSpace; r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.05;
  r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene();
  scene.environment = new THREE.PMREMGenerator(r).fromScene(new RoomEnvironment(), 0.04).texture;
  const charge = (n: string) => new Promise<THREE.Texture>((ok) => new THREE.TextureLoader().load(`/3d/ecran-${n}-${sombre ? 'sombre' : 'clair'}.jpg`, (t) => { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; ok(t); }));
  const [disc, liste, appel, vocal] = await Promise.all(['discussion', 'liste', 'appel', 'vocal'].map(charge));

  // Le sol, qui reçoit les ombres.
  const sol = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), new THREE.ShadowMaterial({ opacity: sombre ? 0.55 : 0.18 }));
  sol.rotation.x = -Math.PI / 2; sol.receiveShadow = true; scene.add(sol);
  const soleil = new THREE.DirectionalLight(0xfff3e6, 2.4);
  soleil.position.set(3, 8, 4); soleil.castShadow = true; soleil.shadow.mapSize.set(2048, 2048);
  soleil.shadow.camera.left = -8; soleil.shadow.camera.right = 8; soleil.shadow.camera.top = 8; soleil.shadow.camera.bottom = -8; soleil.shadow.radius = 6;
  scene.add(soleil);
  scene.add(new THREE.HemisphereLight(0xffffff, 0x444444, 0.4));

  const goutte = new THREE.Color(0x0a84ff);
  const camera = new THREE.PerspectiveCamera(26, w / h, 0.1, 100);
  const quoi = q.get('scene') ?? 'maillage';

  if (quoi === 'maillage') {
    // Sept téléphones posés à plat sur une table, reliés par des fils de lumière.
    const pos: [number, number, number, THREE.Texture][] = [
      [-3.4, 0.6, 0.3, disc], [-1.9, -0.7, -0.2, liste], [-0.4, 0.5, 0.15, vocal],
      [1.1, -0.6, -0.1, appel], [2.6, 0.55, 0.25, disc], [0.3, -1.9, 0.4, liste], [-2.6, -2.0, -0.3, appel],
    ];
    const pts: THREE.Vector3[] = [];
    pos.forEach(([x, z, rot, tex], i) => {
      const t = telephone(tex, sombre, i === 0 || i === 4 ? 1 : 0.92);
      t.rotation.x = -Math.PI / 2; t.rotation.z = rot;
      t.position.set(x, E / 2, z);
      t.traverse((m) => { (m as THREE.Mesh).castShadow = true; });
      scene.add(t); pts.push(new THREE.Vector3(x, 0.12, z));
    });
    // Les fils : un tube lumineux entre voisins, plus fort sur le chemin.
    const chemin = [0, 1, 2, 3, 4];
    const lien = (a: THREE.Vector3, b: THREE.Vector3, fort: boolean) => {
      const milieu = a.clone().add(b).multiplyScalar(0.5); milieu.y += fort ? 0.55 : 0.3;
      const courbe = new THREE.QuadraticBezierCurve3(a, milieu, b);
      const tube = new THREE.Mesh(new THREE.TubeGeometry(courbe, 64, fort ? 0.018 : 0.008, 12),
        new THREE.MeshBasicMaterial({ color: fort ? goutte : (sombre ? 0x5a6476 : 0xb8c2d2), toneMapped: false, transparent: true, opacity: fort ? 1 : 0.8 }));
      scene.add(tube);
      if (fort) {
        const halo = new THREE.Mesh(new THREE.TubeGeometry(courbe, 64, 0.06, 12), new THREE.MeshBasicMaterial({ color: goutte, transparent: true, opacity: 0.14, toneMapped: false, depthWrite: false }));
        scene.add(halo);
      }
    };
    for (let i = 0; i < chemin.length - 1; i++) lien(pts[chemin[i]], pts[chemin[i + 1]], true);
    lien(pts[1], pts[6], false); lien(pts[1], pts[5], false); lien(pts[3], pts[5], false); lien(pts[2], pts[5], false); lien(pts[6], pts[5], false);
    // Le message en route : une perle de lumière.
    const perle = new THREE.Mesh(new THREE.SphereGeometry(0.07, 32, 16), new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false }));
    const c = new THREE.QuadraticBezierCurve3(pts[2], pts[2].clone().add(pts[3]).multiplyScalar(0.5).add(new THREE.Vector3(0, 0.55, 0)), pts[3]);
    perle.position.copy(c.getPoint(0.55)); scene.add(perle);
    const aura = new THREE.Mesh(new THREE.SphereGeometry(0.22, 32, 16), new THREE.MeshBasicMaterial({ color: goutte, transparent: true, opacity: 0.25, toneMapped: false, depthWrite: false }));
    aura.position.copy(perle.position); scene.add(aura);
    camera.position.set(0, 7.2, 6.4); camera.lookAt(-0.3, 0, -0.55);
  } else if (quoi === 'trio') {
    // Trois téléphones debout, en éventail, comme une photo de produit.
    const t = [[-1.05, 0.35, liste, 0.42], [0, 0, disc, 0], [1.05, -0.35, appel, -0.42]] as const;
    t.forEach(([x, z, tex, ry], i) => {
      const p = telephone(tex as THREE.Texture, sombre);
      p.position.set(x as number, H / 2, z as number - (i === 1 ? 0 : 0.5)); p.rotation.y = ry as number;
      p.traverse((m) => { (m as THREE.Mesh).castShadow = true; });
      scene.add(p);
    });
    camera.position.set(0, 1.1, 6.6); camera.lookAt(0, 0.8, 0);
  }
  r.render(scene, camera);
  (window as any).__pret = true;
}
