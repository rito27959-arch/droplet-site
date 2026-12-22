// ============================================================================
// LE QUARTIER DROPLET — l'accueil se joue comme un petit jeu en 3D.
//
// On conduit une moto-taxi jaune dans un quartier de Yaoundé : terre rouge,
// marché aux parasols, palmiers, motos qui passent. Chaque bâtiment cache un
// projet ; s'en approcher le fait découvrir (une carte s'affiche).
//
// Clavier : flèches ou ZQSD/WASD. Téléphone : glisser le doigt pour diriger.
// Tout est construit ici en formes simples ; aucune image externe.
// ============================================================================

import * as THREE from 'three';

export type Lieu = {
  id: string;
  nom: string;
  enseigne: string;
  couleur: string;
  x: number;
  z: number;
};

type Callbacks = {
  /** L'identifiant du lieu dont on est proche (ou null). */
  proche: (id: string | null) => void;
  /** Un lieu vient d'être découvert pour la première fois. */
  decouvert: (id: string) => void;
};

const TERRE = '#d9814f';
const ROUTE = '#e9b07a';

function graine(s: number) {
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

// Un texte peint sur une toile, pour les enseignes et les étiquettes.
function texteTexture(texte: string, fond: string, encre: string, l = 512, h = 128, taille = 64) {
  const c = document.createElement('canvas');
  c.width = l;
  c.height = h;
  const g = c.getContext('2d')!;
  g.fillStyle = fond;
  const r = 22;
  g.beginPath();
  g.roundRect(0, 0, l, h, r);
  g.fill();
  g.fillStyle = encre;
  g.font = `700 ${taille}px "Bricolage Grotesque Variable", "Schibsted Grotesk Variable", system-ui, sans-serif`;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(texte, l / 2, h / 2 + 4, l - 40);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

function mat(couleur: string, rugosite = 0.8) {
  return new THREE.MeshStandardMaterial({ color: couleur, roughness: rugosite });
}

// Une moto-taxi (« benskin ») avec son conducteur.
function moto(couleur = '#ffc400', veste = '#1f6feb') {
  const g = new THREE.Group();
  const corps = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.34, 1.3), mat(couleur, 0.4));
  corps.position.y = 0.62;
  const reservoir = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.26, 0.5), mat(couleur, 0.35));
  reservoir.position.set(0, 0.86, -0.25);
  const selle = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.12, 0.75), mat('#1b1b1f', 0.6));
  selle.position.set(0, 0.86, 0.3);
  const guidon = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.8, 8), mat('#2a2d33', 0.4));
  guidon.rotation.z = Math.PI / 2;
  guidon.position.set(0, 1.12, -0.62);
  const phare = new THREE.Mesh(new THREE.SphereGeometry(0.11, 14, 10), new THREE.MeshStandardMaterial({ color: '#fff7d6', emissive: '#fff1b0', emissiveIntensity: 0.8 }));
  phare.position.set(0, 0.95, -0.78);
  const roueGeo = new THREE.TorusGeometry(0.3, 0.11, 10, 20).rotateY(Math.PI / 2);
  const roueMat = mat('#16171a', 0.9);
  const av = new THREE.Mesh(roueGeo, roueMat);
  av.position.set(0, 0.36, -0.68);
  const ar = new THREE.Mesh(roueGeo, roueMat);
  ar.position.set(0, 0.36, 0.62);
  // Le conducteur.
  const buste = new THREE.Mesh(new THREE.CapsuleGeometry(0.2, 0.42, 4, 10), mat(veste, 0.7));
  buste.position.set(0, 1.3, 0.18);
  buste.rotation.x = -0.25;
  const tete = new THREE.Mesh(new THREE.SphereGeometry(0.19, 16, 12), mat('#5a3825', 0.7));
  tete.position.set(0, 1.78, 0.05);
  const casque = new THREE.Mesh(new THREE.SphereGeometry(0.215, 16, 12, 0, Math.PI * 2, 0, Math.PI / 1.8), mat('#e23b2e', 0.35));
  casque.position.copy(tete.position).add(new THREE.Vector3(0, 0.03, 0));
  const bras = new THREE.Mesh(new THREE.CapsuleGeometry(0.07, 0.5, 4, 8), mat(veste, 0.7));
  bras.rotation.x = Math.PI / 2.6;
  bras.position.set(0, 1.25, -0.25);
  g.add(corps, reservoir, selle, guidon, phare, av, ar, buste, tete, casque, bras);
  g.traverse((o) => {
    if ((o as THREE.Mesh).isMesh) o.castShadow = true;
  });
  g.userData.roues = [av, ar];
  return g;
}

export class Jeu {
  private rendu: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private camera = new THREE.PerspectiveCamera(48, 1, 0.1, 300);
  private joueur: THREE.Group;
  private cap = Math.PI; // direction de la moto (radians)
  private vitesse = 0;
  private touches = new Set<string>();
  private doigt: { x: number; y: number } | null = null;
  private obstacles: { x: number; z: number; r: number }[] = [];
  private balises: { lieu: Lieu; anneau: THREE.Mesh; gemme: THREE.Mesh; etiquette?: THREE.Sprite }[] = [];
  private decouverts = new Set<string>();
  private procheId: string | null = null;
  private pnj: { g: THREE.Group; t: number; v: number }[] = [];
  private gens: THREE.Object3D[] = [];
  private actif = false;
  private visible = true;
  private raf = 0;
  private dernier = performance.now();
  private t0 = performance.now();
  private calme = matchMedia('(prefers-reduced-motion: reduce)').matches;
  private petit = matchMedia('(max-width: 760px)').matches;
  private nettoyages: (() => void)[] = [];
  private camPos = new THREE.Vector3();
  private camVise = new THREE.Vector3();
  private vue: { x: number; z: number; r: number; h: number };
  private noms = 1;

  constructor(private toile: HTMLCanvasElement, private lieux: Lieu[], private cb: Callbacks) {
    this.vue = { x: 0, z: 0, r: 40, h: 24 };
    this.rendu = new THREE.WebGLRenderer({ canvas: toile, antialias: true, powerPreference: 'high-performance' });
    this.rendu.setPixelRatio(Math.min(devicePixelRatio || 1, this.petit ? 1.6 : 2));
    this.rendu.toneMapping = THREE.ACESFilmicToneMapping;
    this.rendu.toneMappingExposure = 1.08;
    this.rendu.outputColorSpace = THREE.SRGBColorSpace;
    this.rendu.shadowMap.enabled = true;
    this.rendu.shadowMap.type = THREE.PCFSoftShadowMap;
    this.scene.background = new THREE.Color('#9fd3ff');
    this.scene.fog = new THREE.Fog('#cfe8ff', 38, 90);

    this.lumieres();
    this.monde();
    this.joueur = moto();
    this.joueur.position.set(0, 0, 13);
    this.scene.add(this.joueur);
    this.camPos.set(0, 9, 26);
    this.camVise.set(0, 1, 10);

    this.redimensionner();
    const ro = new ResizeObserver(() => this.redimensionner());
    ro.observe(toile);
    this.nettoyages.push(() => ro.disconnect());
    const io = new IntersectionObserver(([e]) => {
      this.visible = e.isIntersecting;
      if (this.visible) this.demarrer();
    });
    io.observe(toile);
    this.nettoyages.push(() => io.disconnect());

    const bas = (e: KeyboardEvent) => {
      if (!this.actif) return;
      const k = e.key.toLowerCase();
      if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'z', 'q', 's', 'd', 'w', 'a', ' '].includes(k)) {
        this.touches.add(k);
        e.preventDefault();
      }
    };
    const haut = (e: KeyboardEvent) => this.touches.delete(e.key.toLowerCase());
    addEventListener('keydown', bas);
    addEventListener('keyup', haut);
    this.nettoyages.push(() => {
      removeEventListener('keydown', bas);
      removeEventListener('keyup', haut);
    });

    // Au doigt (ou à la souris, bouton enfoncé) : on conduit vers le point touché.
    const pose = (e: PointerEvent) => {
      if (!this.actif) return;
      const r = toile.getBoundingClientRect();
      this.doigt = { x: ((e.clientX - r.left) / r.width) * 2 - 1, y: ((e.clientY - r.top) / r.height) * 2 - 1 };
    };
    const leve = () => (this.doigt = null);
    toile.addEventListener('pointerdown', (e) => {
      toile.setPointerCapture(e.pointerId);
      pose(e);
    });
    toile.addEventListener('pointermove', (e) => this.doigt && pose(e));
    toile.addEventListener('pointerup', leve);
    toile.addEventListener('pointercancel', leve);

    const cache = () => (document.hidden ? cancelAnimationFrame(this.raf) : this.demarrer());
    document.addEventListener('visibilitychange', cache);
    this.nettoyages.push(() => document.removeEventListener('visibilitychange', cache));
    this.demarrer();
  }

  /** Change ce qui réagit aux découvertes (chaque page de l'accueil branche les siens). */
  brancher(cb: Callbacks) {
    this.cb = cb;
  }

  /** La caméra vole vers un lieu (une page = un endroit du quartier). */
  viser(id: string) {
    // Les noms flottants servent à s'orienter : vue d'ensemble seulement.
    this.noms = id === 'accueil' || id === 'apercu' ? 1 : 0;
    const l = this.lieux.find((x) => x.id === id);
    if (l) this.vue = { x: l.x, z: l.z, r: 17, h: 9 };
    else if (id === 'antenne') this.vue = { x: 9, z: -27, r: 15, h: 11 };
    else if (id === 'apercu') this.vue = { x: 0, z: -2, r: 50, h: 36 };
    else this.vue = { x: 0, z: 0, r: this.petit ? 46 : 40, h: this.petit ? 30 : 24 };
  }

  /** Quitte la partie (on change de page). */
  quitter() {
    this.actif = false;
    this.touches.clear();
    this.doigt = null;
    if (this.procheId) {
      this.procheId = null;
      this.cb.proche(null);
    }
  }

  /** Le monde est-il à l'écran ? (caché sous le contenu, il ne se dessine plus) */
  montrer(v: boolean) {
    this.visible = v || this.actif;
    if (this.visible) this.demarrer();
  }

  /** Lance la partie : les touches répondent, la caméra suit la moto. */
  jouer() {
    this.actif = true;
    this.toile.focus({ preventScroll: true });
  }

  /** Emmène la moto devant un lieu (boutons d'accès rapide, clavier, lecteurs d'écran). */
  allerA(id: string) {
    const l = this.lieux.find((x) => x.id === id);
    if (!l) return;
    const d = Math.hypot(l.x, l.z) || 1;
    this.joueur.position.set(l.x - (l.x / d) * 7, 0, l.z - (l.z / d) * 7);
    if (id === 'marche') this.joueur.position.set(0, 0, 11);
    this.cap = Math.atan2(-(l.x - this.joueur.position.x), -(l.z - this.joueur.position.z));
    this.vitesse = 0;
    this.actif = true;
  }

  detruire() {
    cancelAnimationFrame(this.raf);
    this.nettoyages.forEach((f) => f());
    this.scene.traverse((o) => {
      const m = o as THREE.Mesh;
      m.geometry?.dispose?.();
      const ma = m.material as THREE.Material | THREE.Material[] | undefined;
      if (Array.isArray(ma)) ma.forEach((x) => x.dispose());
      else ma?.dispose?.();
    });
    this.rendu.dispose();
  }

  // ── Plein soleil sur Yaoundé ────────────────────────────────────────────
  private lumieres() {
    this.scene.add(new THREE.HemisphereLight('#dff0ff', '#e0a070', 1.5));
    const soleil = new THREE.DirectionalLight('#fff0d6', 2.6);
    soleil.position.set(-18, 30, 14);
    soleil.castShadow = true;
    soleil.shadow.mapSize.set(this.petit ? 1024 : 2048, this.petit ? 1024 : 2048);
    const c = soleil.shadow.camera;
    c.left = c.bottom = -40;
    c.right = c.top = 40;
    c.near = 1;
    c.far = 90;
    soleil.shadow.bias = -0.0005;
    this.scene.add(soleil);
  }

  // ── Le quartier ─────────────────────────────────────────────────────────
  private monde() {
    const alea = graine(11);

    // Le sol de terre rouge, des touffes d'herbe, les routes.
    const sol = new THREE.Mesh(new THREE.PlaneGeometry(200, 200), mat(TERRE, 1));
    sol.rotation.x = -Math.PI / 2;
    sol.receiveShadow = true;
    this.scene.add(sol);
    const herbe = new THREE.InstancedMesh(new THREE.CircleGeometry(1, 10).rotateX(-Math.PI / 2), mat('#6cbf5a', 1), 70);
    const o = new THREE.Object3D();
    for (let i = 0; i < 70; i++) {
      o.position.set((alea() - 0.5) * 80, 0.01, (alea() - 0.5) * 80);
      o.scale.set(1.5 + alea() * 4, 1, 1 + alea() * 3);
      o.rotation.y = alea() * 6;
      o.updateMatrix();
      herbe.setMatrixAt(i, o.matrix);
    }
    herbe.receiveShadow = true;
    this.scene.add(herbe);
    const routeMat = mat(ROUTE, 1);
    const routes: [number, number, number, number][] = [
      [0, 11, 70, 5], // est-ouest au sud du marché
      [0, -11, 70, 5],
      [11, 0, 5, 70],
      [-11, 0, 5, 70],
    ];
    for (const [x, z, l, p] of routes) {
      const r = new THREE.Mesh(new THREE.PlaneGeometry(l, p), routeMat);
      r.rotation.x = -Math.PI / 2;
      r.position.set(x, 0.02, z);
      r.receiveShadow = true;
      this.scene.add(r);
    }

    // Le marché, au centre : des étals sous des parasols rayés.
    const couleursParasol = [
      ['#e23b2e', '#ffd23f'],
      ['#1fa35a', '#ffd23f'],
      ['#1f6feb', '#ffffff'],
      ['#ff7a1a', '#ffffff'],
      ['#c0267a', '#ffd23f'],
    ];
    const fruits = ['#ff8a1f', '#ffd23f', '#e23b2e', '#5ac45a', '#8a3ffc'];
    const nEtals = 14;
    for (let i = 0; i < nEtals; i++) {
      const a = (i / nEtals) * Math.PI * 2 + alea() * 0.2;
      const rr = i % 2 ? 4.2 : 6.4;
      const x = Math.cos(a) * rr;
      const z = Math.sin(a) * rr;
      const etal = new THREE.Group();
      const table = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.12, 1.1), mat('#9a6339'));
      table.position.y = 0.85;
      const pied = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.85, 1), mat('#7a4a2a'));
      pied.position.y = 0.42;
      etal.add(table, pied);
      // Les fruits, en petits tas.
      const fr = fruits[Math.floor(alea() * fruits.length)];
      for (let k = 0; k < 9; k++) {
        const f = new THREE.Mesh(new THREE.SphereGeometry(0.13, 10, 8), mat(fr, 0.55));
        f.position.set(-0.6 + (k % 3) * 0.6 + (alea() - 0.5) * 0.15, 1.0 + (k > 5 ? 0.18 : 0), -0.3 + Math.floor(k / 3) * 0.3);
        etal.add(f);
      }
      // Le parasol : un cône à rayures.
      const [c1, c2] = couleursParasol[Math.floor(alea() * couleursParasol.length)];
      const cone = new THREE.ConeGeometry(1.5, 0.6, 12, 1, true);
      const cols: number[] = [];
      const pos = cone.attributes.position;
      const ca = new THREE.Color(c1);
      const cb2 = new THREE.Color(c2);
      for (let v = 0; v < pos.count; v++) {
        const ang = Math.atan2(pos.getZ(v), pos.getX(v));
        const bande = Math.floor(((ang + Math.PI) / (Math.PI * 2)) * 12) % 2;
        const c = bande ? ca : cb2;
        cols.push(c.r, c.g, c.b);
      }
      cone.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
      const parasol = new THREE.Mesh(cone, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7, side: THREE.DoubleSide, flatShading: true }));
      parasol.position.y = 2.6;
      const mat2 = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 2.4, 6), mat('#ddd'));
      mat2.position.y = 1.2;
      etal.add(parasol, mat2);
      etal.position.set(x, 0, z);
      etal.rotation.y = -a + Math.PI / 2;
      etal.traverse((m) => {
        if ((m as THREE.Mesh).isMesh) {
          m.castShadow = true;
          m.receiveShadow = true;
        }
      });
      this.scene.add(etal);
      this.obstacles.push({ x, z, r: 1.2 });
    }
    // Les gens du marché, en tissus wax colorés.
    const wax = ['#e23b2e', '#ffb000', '#1f6feb', '#14a85f', '#c0267a', '#ff7a1a', '#6b3fd6'];
    for (let i = 0; i < 22; i++) {
      const a = alea() * Math.PI * 2;
      const rr = 2.2 + alea() * 7;
      const p = new THREE.Group();
      const corps = new THREE.Mesh(new THREE.CapsuleGeometry(0.24, 0.7, 4, 10), mat(wax[Math.floor(alea() * wax.length)], 0.75));
      corps.position.y = 0.6;
      const tete = new THREE.Mesh(new THREE.SphereGeometry(0.2, 14, 10), mat('#4a2c1c', 0.7));
      tete.position.y = 1.32;
      p.add(corps, tete);
      if (alea() > 0.5) {
        const foulard = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), mat(wax[Math.floor(alea() * wax.length)], 0.7));
        foulard.position.y = 1.36;
        p.add(foulard);
      }
      p.position.set(Math.cos(a) * rr, 0, Math.sin(a) * rr);
      p.rotation.y = alea() * 6;
      p.userData.phase = alea() * 6;
      p.traverse((m) => ((m as THREE.Mesh).isMesh ? (m.castShadow = true) : 0));
      this.scene.add(p);
      this.gens.push(p);
    }

    // Les bâtiments des projets.
    for (const l of this.lieux) if (l.id !== 'marche') this.batiment(l, alea);

    // Une grande antenne relais, près du QG.
    const antenne = new THREE.Group();
    for (let k = 0; k < 8; k++) {
      const s = new THREE.Mesh(new THREE.CylinderGeometry(0.22 - k * 0.02, 0.26 - k * 0.02, 1.6, 8), mat(k % 2 ? '#e23b2e' : '#f1f3f6', 0.5));
      s.position.y = 0.8 + k * 1.6;
      s.castShadow = true;
      antenne.add(s);
    }
    antenne.position.set(9, 0, -27);
    this.scene.add(antenne);
    this.obstacles.push({ x: 9, z: -27, r: 0.8 });

    // Palmiers et manguiers.
    for (let i = 0; i < 46; i++) {
      const x = (alea() - 0.5) * 76;
      const z = (alea() - 0.5) * 76;
      if (Math.abs(x) < 13.5 && Math.abs(z) < 13.5) continue;
      if (Math.abs(x - 11) < 3.5 || Math.abs(x + 11) < 3.5 || Math.abs(z - 11) < 3.5 || Math.abs(z + 11) < 3.5) continue;
      if (this.lieux.some((l) => Math.hypot(l.x - x, l.z - z) < 8)) continue;
      const arbre = alea() > 0.5 ? this.palmier(alea) : this.manguier(alea);
      arbre.position.set(x, 0, z);
      this.scene.add(arbre);
      this.obstacles.push({ x, z, r: 0.7 });
    }

    // Des motos qui tournent sur la route.
    if (!this.calme) {
      const vestes = ['#14a85f', '#c0267a', '#ff7a1a', '#6b3fd6'];
      for (let i = 0; i < (this.petit ? 3 : 5); i++) {
        const g = moto(i % 2 ? '#ffc400' : '#ffd84d', vestes[i % vestes.length]);
        this.scene.add(g);
        this.pnj.push({ g, t: i / 5, v: 0.018 + alea() * 0.01 });
      }
    }

    // Une balise lumineuse par lieu : un anneau au sol et une gemme qui flotte.
    for (const l of this.lieux) {
      const anneau = new THREE.Mesh(
        new THREE.RingGeometry(2.6, 3, 48).rotateX(-Math.PI / 2),
        new THREE.MeshBasicMaterial({ color: l.couleur, transparent: true, opacity: 0.7, depthWrite: false }),
      );
      const bx = l.id === 'marche' ? 0 : l.x * 0.72;
      const bz = l.id === 'marche' ? 9 : l.z * 0.72;
      anneau.position.set(bx, 0.04, bz);
      const gemme = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.5),
        new THREE.MeshStandardMaterial({ color: l.couleur, emissive: l.couleur, emissiveIntensity: 0.6, roughness: 0.2, metalness: 0.2 }),
      );
      gemme.position.set(bx, 3, bz);
      gemme.castShadow = true;
      this.scene.add(anneau, gemme);
      this.balises.push({ lieu: { ...l, x: bx, z: bz }, anneau, gemme });
      // Le nom du lieu, qui flotte au-dessus.
      const etiquette = new THREE.Sprite(new THREE.SpriteMaterial({ map: texteTexture(l.nom, 'rgba(255,255,255,0.94)', '#0b1020', 512, 120, 54), depthTest: false }));
      etiquette.scale.set(5, 1.17, 1);
      etiquette.position.set(bx, 4.6, bz);
      etiquette.renderOrder = 5;
      this.scene.add(etiquette);
      this.balises[this.balises.length - 1].etiquette = etiquette;
    }
  }

  private batiment(l: Lieu, alea: () => number) {
    const g = new THREE.Group();
    const w = 7;
    const d = 5.5;
    const h = l.id === 'labs' ? 7 : 4.2 + alea() * 1.5;
    const murs = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(l.id === 'labs' ? '#f4f7fb' : '#fdf6ea', 0.85));
    murs.position.y = h / 2;
    const bande = new THREE.Mesh(new THREE.BoxGeometry(w + 0.05, 0.6, d + 0.05), mat(l.couleur, 0.6));
    bande.position.y = 0.3;
    const toit = new THREE.Mesh(new THREE.BoxGeometry(w + 0.6, 0.3, d + 0.6), mat(l.couleur, 0.5));
    toit.position.y = h + 0.15;
    const porte = new THREE.Mesh(new THREE.BoxGeometry(1.4, 2.2, 0.1), mat('#3a2b22', 0.7));
    porte.position.set(0, 1.1, d / 2 + 0.03);
    g.add(murs, bande, toit, porte);
    // Les fenêtres.
    const vitre = new THREE.MeshStandardMaterial({ color: '#bfe6ff', roughness: 0.1, metalness: 0.2, emissive: '#5ab0ff', emissiveIntensity: 0.15 });
    for (let e = 0; e < Math.floor(h / 2.2); e++) {
      for (const fx of [-2.3, 2.3]) {
        const f = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.9, 0.1), vitre);
        f.position.set(fx, 1.6 + e * 2.1, d / 2 + 0.03);
        g.add(f);
      }
    }
    // L'enseigne, lisible de loin.
    const enseigne = new THREE.Mesh(new THREE.PlaneGeometry(5.2, 1.25), new THREE.MeshBasicMaterial({ map: texteTexture(l.enseigne, l.couleur, '#ffffff') }));
    enseigne.position.set(0, h - 0.9, d / 2 + 0.06);
    g.add(enseigne);
    // Un détail par lieu.
    if (l.id === 'studio') {
      const parabole = new THREE.Mesh(new THREE.SphereGeometry(0.9, 18, 10, 0, Math.PI * 2, 0, Math.PI / 3.2), mat('#f1f3f6', 0.3));
      parabole.rotation.x = -0.9;
      parabole.position.set(2, h + 1, -1);
      g.add(parabole);
    }
    if (l.id === 'ecole') {
      const mat3 = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 6, 8), mat('#d8dde5'));
      mat3.position.set(-4.4, 3, 2);
      const drapeau = new THREE.Group();
      ['#14a85f', '#e23b2e', '#ffd23f'].forEach((c, i) => {
        const b = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 1.2), new THREE.MeshStandardMaterial({ color: c, side: THREE.DoubleSide }));
        b.position.set(-4.1 + i * 0.6 + 0.3, 5.3, 2);
        drapeau.add(b);
      });
      const etoile = new THREE.Mesh(new THREE.CircleGeometry(0.12, 5), new THREE.MeshBasicMaterial({ color: '#ffd23f', side: THREE.DoubleSide }));
      etoile.position.set(-3.2, 5.3, 2.01);
      g.add(mat3, drapeau, etoile);
    }
    if (l.id === 'garage') {
      for (let k = 0; k < 2; k++) {
        const camion = new THREE.Group();
        const cabine = new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.4, 1.4), mat(k ? '#1f6feb' : '#14a85f', 0.5));
        cabine.position.set(0, 1, 0);
        const caisse = new THREE.Mesh(new THREE.BoxGeometry(1.7, 1.8, 3), mat('#f1f3f6', 0.6));
        caisse.position.set(0, 1.25, 2.2);
        camion.add(cabine, caisse);
        for (const [rx, rz] of [[-0.8, 0], [0.8, 0], [-0.8, 2.8], [0.8, 2.8]]) {
          const r = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.4, 0.3, 14).rotateZ(Math.PI / 2), mat('#16171a', 0.9));
          r.position.set(rx, 0.4, rz);
          camion.add(r);
        }
        camion.position.set(-5.5 + k * 11, 0, 5);
        camion.rotation.y = Math.PI;
        g.add(camion);
      }
    }
    if (l.id === 'cyber') {
      const ecran = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 1.3), new THREE.MeshBasicMaterial({ color: '#7cc0ff' }));
      ecran.position.set(0, 2.9, d / 2 + 0.05);
      g.add(ecran);
    }
    g.traverse((m) => {
      if ((m as THREE.Mesh).isMesh) {
        m.castShadow = true;
        m.receiveShadow = true;
      }
    });
    g.position.set(l.x, 0, l.z);
    // La façade regarde le marché.
    g.rotation.y = Math.atan2(-l.x, -l.z);
    this.scene.add(g);
    this.obstacles.push({ x: l.x, z: l.z, r: 4.6 });
  }

  private palmier(alea: () => number) {
    const g = new THREE.Group();
    const h = 4 + alea() * 2.5;
    let y = 0;
    let x = 0;
    const pente = (alea() - 0.5) * 0.25;
    for (let k = 0; k < 6; k++) {
      const s = new THREE.Mesh(new THREE.CylinderGeometry(0.16 - k * 0.012, 0.2 - k * 0.012, h / 6, 8), mat('#9a7350', 0.9));
      s.position.set(x, y + h / 12, 0);
      s.rotation.z = -pente;
      s.castShadow = true;
      g.add(s);
      y += h / 6;
      x += pente * (h / 6);
    }
    for (let k = 0; k < 8; k++) {
      const f = new THREE.Mesh(new THREE.ConeGeometry(0.35, 2.6, 4).rotateZ(Math.PI / 2).translate(1.3, 0, 0), mat(k % 2 ? '#2f9e57' : '#3fb868', 0.8));
      f.scale.set(1, 0.25, 1);
      f.position.set(x, y, 0);
      f.rotation.y = (k / 8) * Math.PI * 2;
      f.rotation.z = -0.45;
      f.castShadow = true;
      g.add(f);
    }
    return g;
  }

  private manguier(alea: () => number) {
    const g = new THREE.Group();
    const tronc = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.3, 1.8, 8), mat('#7a5236', 0.9));
    tronc.position.y = 0.9;
    g.add(tronc);
    for (let k = 0; k < 4; k++) {
      const b = new THREE.Mesh(new THREE.IcosahedronGeometry(1 + alea() * 0.6, 1), new THREE.MeshStandardMaterial({ color: k % 2 ? '#2a9a52' : '#36ad62', roughness: 0.9, flatShading: true }));
      b.position.set((alea() - 0.5) * 1.4, 2.4 + alea() * 0.8, (alea() - 0.5) * 1.4);
      g.add(b);
    }
    g.traverse((m) => ((m as THREE.Mesh).isMesh ? (m.castShadow = true) : 0));
    return g;
  }

  // ── Boucle ──────────────────────────────────────────────────────────────
  private demarrer() {
    cancelAnimationFrame(this.raf);
    this.dernier = performance.now();
    const boucle = (now: number) => {
      if (!this.visible || document.hidden) return;
      const dt = Math.max(0, Math.min(0.05, (now - this.dernier) / 1000));
      this.dernier = now;
      this.image(dt, now);
      this.raf = requestAnimationFrame(boucle);
    };
    this.raf = requestAnimationFrame(boucle);
  }

  private redimensionner() {
    const l = this.toile.clientWidth;
    const h = this.toile.clientHeight;
    if (!l || !h) return;
    this.rendu.setSize(l, h, false);
    this.camera.aspect = l / h;
    this.camera.updateProjectionMatrix();
  }

  private conduire(dt: number) {
    const t = this.touches;
    let gaz = (t.has('arrowup') || t.has('z') || t.has('w') ? 1 : 0) - (t.has('arrowdown') || t.has('s') ? 1 : 0);
    let virage = (t.has('arrowleft') || t.has('q') || t.has('a') ? 1 : 0) - (t.has('arrowright') || t.has('d') ? 1 : 0);
    // Au doigt : on vise le point touché, vu depuis la caméra.
    if (this.doigt) {
      const cible = Math.atan2(this.doigt.x, -this.doigt.y * 1.4);
      let ecart = -cible;
      ecart = Math.atan2(Math.sin(ecart), Math.cos(ecart));
      virage = THREE.MathUtils.clamp(ecart * 2.2, -1, 1);
      gaz = Math.min(1, Math.hypot(this.doigt.x, this.doigt.y) * 1.6);
    }
    const max = 12;
    this.vitesse += gaz * 16 * dt;
    this.vitesse *= Math.exp(-dt * (gaz ? 0.8 : 2.2));
    this.vitesse = THREE.MathUtils.clamp(this.vitesse, -4, max);
    this.cap += virage * dt * (1.2 + Math.min(1, Math.abs(this.vitesse) / 5) * 1.3) * Math.sign(this.vitesse || 1);
    const p = this.joueur.position;
    p.x -= Math.sin(this.cap) * this.vitesse * dt;
    p.z -= Math.cos(this.cap) * this.vitesse * dt;
    // On ne traverse pas les murs : la moto est repoussée.
    for (const o of this.obstacles) {
      const dx = p.x - o.x;
      const dz = p.z - o.z;
      const dd = Math.hypot(dx, dz);
      const min = o.r + 0.7;
      if (dd < min && dd > 1e-4) {
        p.x = o.x + (dx / dd) * min;
        p.z = o.z + (dz / dd) * min;
        this.vitesse *= 0.6;
      }
    }
    p.x = THREE.MathUtils.clamp(p.x, -36, 36);
    p.z = THREE.MathUtils.clamp(p.z, -36, 36);
    this.joueur.rotation.set(0, this.cap, -virage * Math.min(1, Math.abs(this.vitesse) / max) * 0.35);
    for (const r of this.joueur.userData.roues as THREE.Mesh[]) r.rotation.x -= this.vitesse * dt * 3;
  }

  private image(dt: number, now: number) {
    const t = (now - this.t0) / 1000;
    if (this.actif) this.conduire(dt);
    else if (!this.calme) {
      // Avant la partie : la moto fait un petit tour devant le marché.
      this.cap = Math.PI / 2 + t * 0.25;
      this.joueur.position.set(Math.sin(t * 0.25) * 13, 0, Math.cos(t * 0.25) * 13 - 0);
      this.joueur.rotation.set(0, this.cap + Math.PI / 2 + Math.PI, -0.18);
      for (const r of this.joueur.userData.roues as THREE.Mesh[]) r.rotation.x -= dt * 12;
    }

    // La caméra : de haut et de loin avant la partie, derrière la moto pendant.
    const p = this.joueur.position;
    const k = 1 - Math.exp(-dt * (this.actif ? 4 : 1.5));
    if (this.actif) {
      const loin = this.petit ? 13 : 11;
      const cible = new THREE.Vector3(p.x + Math.sin(this.cap) * loin, (this.petit ? 9 : 7.5), p.z + Math.cos(this.cap) * loin);
      this.camPos.lerp(cible, k);
      this.camVise.lerp(new THREE.Vector3(p.x - Math.sin(this.cap) * 4, 1.2, p.z - Math.cos(this.cap) * 4), k);
    } else {
      const a = this.calme ? 0.6 : t * 0.05 + 0.6;
      const v = this.vue;
      // En défilant, la caméra monte : le monde s'éloigne sous le contenu.
      const monte = Math.min(1.5, scrollY / Math.max(1, innerHeight)) * 7;
      this.camPos.lerp(new THREE.Vector3(v.x + Math.sin(a) * v.r, v.h + monte, v.z + Math.cos(a) * v.r), k);
      this.camVise.lerp(new THREE.Vector3(v.x, 1.5 + monte * 0.4, v.z + (this.petit ? -2 : 0)), k);
    }
    this.camera.position.copy(this.camPos);
    this.camera.lookAt(this.camVise);

    // Les balises respirent ; la plus proche se signale.
    let proche: string | null = null;
    let min = Infinity;
    for (const b of this.balises) {
      b.gemme.rotation.y = t * 1.2;
      b.gemme.position.y = 3 + Math.sin(t * 2 + b.lieu.x) * 0.25;
      const s = 1 + ((t * 0.8 + b.lieu.z) % 1) * 0.25;
      b.anneau.scale.setScalar(s);
      const d = Math.hypot(p.x - b.lieu.x, p.z - b.lieu.z);
      if (this.actif && d < 4.5 && d < min) {
        min = d;
        proche = b.lieu.id;
      }
      (b.anneau.material as THREE.MeshBasicMaterial).opacity = this.decouverts.has(b.lieu.id) ? 0.35 : 0.75;
      // Le nom flottant s'efface de près, pour laisser voir l'enseigne.
      if (b.etiquette) (b.etiquette.material as THREE.SpriteMaterial).opacity = this.actif ? THREE.MathUtils.clamp((d - 7) / 6, 0, 1) : this.noms;
    }
    if (proche !== this.procheId) {
      this.procheId = proche;
      this.cb.proche(proche);
      if (proche && !this.decouverts.has(proche)) {
        this.decouverts.add(proche);
        this.cb.decouvert(proche);
      }
    }

    // La vie du quartier.
    if (!this.calme) {
      for (const g of this.gens) g.position.y = Math.max(0, Math.sin(t * 3 + g.userData.phase) * 0.04);
      for (const n of this.pnj) {
        n.t = (n.t + dt * n.v) % 1;
        // Un tour du marché par la route carrée.
        const u = n.t * 4;
        const cote = Math.floor(u);
        const f = u - cote;
        const L = 11;
        const pts = [[-L, L], [L, L], [L, -L], [-L, -L]];
        const a = pts[cote];
        const b = pts[(cote + 1) % 4];
        n.g.position.set(a[0] + (b[0] - a[0]) * f + 1.2, 0, a[1] + (b[1] - a[1]) * f + 1.2);
        n.g.rotation.y = Math.atan2(-(b[0] - a[0]), -(b[1] - a[1]));
        for (const r of n.g.userData.roues as THREE.Mesh[]) r.rotation.x -= dt * 10;
      }
    }

    this.rendu.render(this.scene, this.camera);
  }
}
