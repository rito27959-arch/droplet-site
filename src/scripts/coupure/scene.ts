// « La coupure » : la page d'accueil est une vitre. Le réseau tombe, elle se
// brise, et dans le noir un message continue de passer d'éclat en éclat.
// Au défilement, les mêmes éclats deviennent le chemin du message, un mur
// qui se retourne pour montrer le chiffré, puis se recomposent à la fin.

import * as THREE from 'three';
import { HDRLoader } from 'three/examples/jsm/loaders/HDRLoader.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import {
  BloomEffect,
  ChromaticAberrationEffect,
  DepthOfFieldEffect,
  EffectComposer,
  EffectPass,
  RenderPass,
} from 'postprocessing';
import { briser, aretes, hasardFixe, type Eclat, type Point } from './voronoi';
import * as P from './textures';

export interface TextesScene extends P.TextesPage {
  clair: string;
  vous: string;
  vuRelais: string;
  finTitre: string;
  finTexte: string;
}

type Forme = 'page' | 'debris' | 'chemin' | 'secret' | 'vide' | 'cache' | 'fin';

interface Etat {
  expo: number;
  relief: number;
  face: number;
  parallaxe: number;
  bulle: THREE.Vector3 | null;
  bulleTaille: number;
  camera: THREE.Vector3;
  vise: THREE.Vector3;
}

interface Morceau {
  mesh: THREE.Mesh;
  eclat: Eclat;
  maison: THREE.Vector3;
  vide: THREE.Vector3;
  rot: THREE.Euler;
  tourne: THREE.Vector3;
  vitesse: THREE.Vector3;
  retard: number;
  r: number;
}

const ENTRE = 0.55; // la part d'une section consacrée à la transition d'entrée

const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const clamp01 = (t: number) => Math.min(1, Math.max(0, t));
const lisse = (a: number, b: number, t: number) => {
  const x = clamp01((t - a) / (b - a));
  return x * x * (3 - 2 * x);
};

const SOMMET = /* glsl */ `
  attribute vec2 aCentre;
  varying vec2 vUv;
  varying vec2 vCentre;
  varying vec3 vMonde;
  varying vec3 vNormale;
  varying float vDos;
  void main() {
    vUv = uv;
    vCentre = aCentre;
    vDos = normal.z < 0.0 ? 1.0 : 0.0;
    vec4 m = modelMatrix * vec4(position, 1.0);
    vMonde = m.xyz;
    vNormale = normalize(mat3(modelMatrix) * normal);
    gl_Position = projectionMatrix * viewMatrix * m;
  }
`;

const FACES = /* glsl */ `
  uniform sampler2D uPage0;
  uniform sampler2D uPage1;
  uniform sampler2D uPage2;
  uniform sampler2D uDos;
  uniform float uFace;
  uniform float uExpo;
  uniform float uRelief;
  uniform float uAberration;
  uniform vec3 uLum;
  uniform float uLumForce;
  uniform float uBalayage;
  uniform sampler2D uEnv;
  uniform float uReflet;
  vec3 studio(vec3 d) {
    vec2 uv = vec2(atan(d.z, d.x) * 0.15915 + 0.5, asin(clamp(d.y, -1.0, 1.0)) * 0.31831 + 0.5);
    return texture2D(uEnv, uv).rgb;
  }
  varying vec2 vUv;
  varying vec2 vCentre;
  varying vec3 vMonde;
  varying vec3 vNormale;
  varying float vDos;

  vec3 lire(sampler2D t, vec2 uv) {
    vec2 d = vec2(uAberration, 0.0);
    return vec3(texture2D(t, uv + d).r, texture2D(t, uv).g, texture2D(t, uv - d).b);
  }

  void main() {
    vec3 c;
    if (vDos > 0.5) {
      c = lire(uDos, vec2(2.0 * vCentre.x - vUv.x, vUv.y));
    } else if (uFace < 0.5) {
      c = lire(uPage0, vUv);
    } else if (uFace < 1.5) {
      c = lire(uPage1, vUv);
    } else {
      c = lire(uPage2, vUv);
      // Un éclat de lumière qui balaie le titre recomposé.
      float bande = exp(-pow((vUv.x + vUv.y * 0.35 - uBalayage) * 9.0, 2.0));
      c += vec3(0.7, 0.9, 1.0) * bande * smoothstep(0.45, 0.9, dot(c, vec3(0.333))) * 1.2;
    }
    float d = distance(vMonde, uLum);
    float lum = uLumForce / (1.0 + d * d * 0.55);
    float face = abs(dot(vNormale, normalize(vec3(0.35, 0.55, 1.0))));
    float ombre = mix(1.0, 0.45 + 0.55 * face, uRelief);
    vec3 col = c * (uExpo + lum * 1.3) * ombre + vec3(0.43, 0.83, 1.0) * lum * 0.06;
    // Un reflet sur la tranche du verre quand l'éclat tourne.
    float reflet = pow(1.0 - abs(vNormale.z), 3.0) * uRelief;
    col += vec3(0.6, 0.85, 1.0) * reflet * (0.12 + lum);
    // Le verre : le studio s'y reflète, surtout en incidence rasante.
    vec3 vue = normalize(vMonde - cameraPosition);
    vec3 n = normalize(vNormale);
    float fresnel = 0.04 + 0.96 * pow(1.0 - abs(dot(vue, n)), 5.0);
    // À plat (page, mur, fin), le reflet reste un voile ; il éclate quand l'éclat tourne.
    col += min(studio(reflect(vue, n)), vec3(4.0)) * fresnel * uReflet * (0.12 + 0.88 * uRelief);
    gl_FragColor = vec4(col, 1.0);
  }
`;

const TRANCHES = /* glsl */ `
  uniform float uExpo;
  uniform float uRelief;
  uniform vec3 uLum;
  uniform float uLumForce;
  uniform sampler2D uEnv;
  uniform float uReflet;
  vec3 studio(vec3 d) {
    vec2 uv = vec2(atan(d.z, d.x) * 0.15915 + 0.5, asin(clamp(d.y, -1.0, 1.0)) * 0.31831 + 0.5);
    return texture2D(uEnv, uv).rgb;
  }
  varying vec3 vMonde;
  varying vec3 vNormale;
  void main() {
    // La tranche d'un verre épais : elle renvoie le studio et laisse passer
    // une lumière teintée de bleu, comme le bord d'une vitre.
    float d = distance(vMonde, uLum);
    float lum = uLumForce / (1.0 + d * d * 0.55);
    vec3 vue = normalize(vMonde - cameraPosition);
    vec3 n = normalize(vNormale);
    vec3 reflet = studio(reflect(vue, n));
    vec3 traverse = studio(refract(vue, n, 0.66)) * vec3(0.45, 0.8, 1.0);
    vec3 col = (reflet * 0.9 + traverse * 0.5) * uReflet * uRelief
      + vec3(0.43, 0.83, 1.0) * (0.05 * uRelief + lum * 0.9);
    gl_FragColor = vec4(col, 1.0);
  }
`;

export class Coupure {
  private rendu: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private camera = new THREE.PerspectiveCamera(35, 1, 0.1, 100);
  private distance = 10;
  private L = 1; // largeur du monde visible à z = 0
  private H = 1;
  private l = 1; // largeur de l'écran en px CSS
  private h = 1;
  private morceaux: Morceau[] = [];
  private groupe = new THREE.Group();
  private fissure!: THREE.LineSegments;
  private bulle!: THREE.Mesh;
  private halo!: THREE.Sprite;
  private trainee!: THREE.Line;
  private poussiere!: THREE.Points;
  private relais: number[] = [];
  private feux: THREE.Sprite[] = [];
  private uniformes = {
    uPage0: { value: null as THREE.Texture | null },
    uPage1: { value: null as THREE.Texture | null },
    uPage2: { value: null as THREE.Texture | null },
    uDos: { value: null as THREE.Texture | null },
    uFace: { value: 0 },
    uExpo: { value: 1 },
    uRelief: { value: 0 },
    uAberration: { value: 0 },
    uLum: { value: new THREE.Vector3(0, 0, 50) },
    uLumForce: { value: 0 },
    uEnv: { value: null as THREE.Texture | null },
    uReflet: { value: 0 },
    uBalayage: { value: -2 },
  };
  private composeur: EffectComposer;
  private halo2!: BloomEffect;
  private flou: DepthOfFieldEffect | null = null;
  private prisme!: ChromaticAberrationEffect;
  /** Le mode film : le temps avance image par image (vidéo de présentation). */
  film = false;
  filmT = 0;
  private dernierSaut = -1;
  /** La page entière, d'un seul tenant : sans joints visibles tant qu'elle est intacte. */
  private plaque!: THREE.Mesh;
  /** Le téléphone : la seule chose qui ne se brise pas. */
  private tel = new THREE.Group();
  private telEcran!: THREE.CanvasTexture;
  private telToile = document.createElement('canvas');
  private telEtat: P.EtatEcran = { barres: 4, recu: false, sans: '' };
  private telPos = new THREE.Vector3();
  private telEch = 1;
  onSaut?: () => void;
  private uFissure = { uFissure: { value: 0 }, uFin: { value: 0 } };
  private matFaces: THREE.ShaderMaterial;
  private matTranches: THREE.ShaderMaterial;
  private textures: THREE.Texture[] = [];
  private sections: { el: HTMLElement; forme: Forme; haut: number; hauteur: number }[] = [];

  /** Le moment de la cassure (secondes, horloge de la scène), ou null. */
  private cassure: number | null = null;
  private impact: Point = [0, 0];
  private horloge = new THREE.Clock();
  private pointeur = new THREE.Vector2();
  private pointeurLisse = new THREE.Vector2();
  private bullePos = new THREE.Vector3(0, -20, 0);
  private bulleEchelle = 0;
  private historique: THREE.Vector3[] = [];
  private faceCourante = 0;
  private camPos = new THREE.Vector3(0, 0, 10);
  private camVise = new THREE.Vector3();
  private bulleRatio = 4;
  private calme: boolean;
  private dernier = 0;
  private enMarche = true;
  private fin = { afficheBouton: false };

  onCasse?: () => void;
  onFin?: (visible: boolean) => void;
  onEtape?: (forme: Forme, p: number) => void;

  constructor(
    private toile: HTMLCanvasElement,
    private t: TextesScene,
    private qualite: { eclats: number; dpr: number; poussiere: number },
  ) {
    this.calme = matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.rendu = new THREE.WebGLRenderer({ canvas: toile, antialias: qualite.dpr <= 1.5, alpha: false, powerPreference: 'high-performance' });
    this.rendu.outputColorSpace = THREE.LinearSRGBColorSpace;
    this.rendu.setClearColor(0x000000, 1);
    this.matFaces = new THREE.ShaderMaterial({ uniforms: this.uniformes, vertexShader: SOMMET, fragmentShader: FACES });
    this.matTranches = new THREE.ShaderMaterial({ uniforms: this.uniformes, vertexShader: SOMMET, fragmentShader: TRANCHES });
    this.scene.add(this.groupe);
    this.creerBulle();
    this.creerPoussiere();

    // L'éclairage de studio, rendu dans Blender (outils/blender/studio_nuit.py).
    const noir = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1);
    noir.needsUpdate = true;
    this.uniformes.uEnv.value = noir;
    const base = (import.meta.env.BASE_URL ?? '/').replace(/\/$/, '');
    new HDRLoader().load(`${base}/coupure/studio-nuit.hdr`, (tex) => {
      tex.minFilter = THREE.LinearFilter;
      tex.magFilter = THREE.LinearFilter;
      tex.generateMipmaps = false;
      this.uniformes.uEnv.value = tex;
      const pm = new THREE.PMREMGenerator(this.rendu);
      const env = pm.fromEquirectangular(tex).texture;
      this.scene.environment = env;
      pm.dispose();
      this.tel.traverse((o) => {
        const m = (o as THREE.Mesh).material as THREE.MeshPhysicalMaterial | undefined;
        if (m && 'envMap' in m) {
          m.envMap = env;
          m.envMapIntensity = 1.6;
          m.needsUpdate = true;
        }
      });
    });
    this.creerTelephone();

    // La finition d'image : halo des lumières, profondeur de champ, prisme.
    const modeste = qualite.dpr <= 1.5;
    this.composeur = new EffectComposer(this.rendu, { frameBufferType: THREE.HalfFloatType, multisampling: modeste ? 0 : 4 });
    this.composeur.addPass(new RenderPass(this.scene, this.camera));
    this.halo2 = new BloomEffect({ mipmapBlur: true, luminanceThreshold: 0.62, luminanceSmoothing: 0.25, intensity: 0, radius: 0.72 });
    this.prisme = new ChromaticAberrationEffect({ offset: new THREE.Vector2(0, 0), radialModulation: true, modulationOffset: 0.2 });
    const effets: any[] = [this.halo2];
    if (!modeste) {
      this.flou = new DepthOfFieldEffect(this.camera, { focusDistance: 8, focusRange: 3.5, bokehScale: 0, resolutionScale: 0.5 });
      effets.push(this.flou);
    }
    this.composeur.addPass(new EffectPass(this.camera, ...effets));
    this.composeur.addPass(new EffectPass(this.camera, this.prisme));
    addEventListener('pointermove', (e) => {
      this.pointeur.set((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1);
    });
  }

  /** Les sections de la page qui pilotent la scène (attribut data-forme). */
  lierSections(els: HTMLElement[]) {
    this.sections = els.map((el) => ({ el, forme: el.dataset.forme as Forme, haut: 0, hauteur: 0 }));
    this.mesurerSections();
  }

  mesurerSections() {
    for (const s of this.sections) {
      const r = s.el.getBoundingClientRect();
      s.haut = r.top + scrollY;
      s.hauteur = r.height;
    }
  }

  get estCassee() {
    return this.cassure !== null;
  }

  /** (Re)construit tout à la taille de l'écran. */
  construire(impact?: Point) {
    const l = this.toile.clientWidth || innerWidth;
    const h = this.toile.clientHeight || innerHeight;
    this.l = l;
    this.h = h;
    const dpr = Math.min(devicePixelRatio || 1, this.qualite.dpr);
    this.rendu.setPixelRatio(dpr);
    this.rendu.setSize(l, h, false);
    this.composeur.setSize(l, h, false);
    this.camera.aspect = l / h;
    this.camera.updateProjectionMatrix();
    this.H = 2 * this.distance * Math.tan(THREE.MathUtils.degToRad(this.camera.fov / 2));
    this.L = this.H * this.camera.aspect;

    const g = P.gabarit(l, h, Math.min(2, Math.max(1, devicePixelRatio || 1)));
    this.impact = impact ?? (g.mobile ? [l * 0.62, h * 0.4] : [l * 0.46, h * 0.46]);

    for (const tex of this.textures) tex.dispose();
    const tex = (c: HTMLCanvasElement) => {
      const x = new THREE.CanvasTexture(c);
      x.colorSpace = THREE.NoColorSpace;
      x.minFilter = THREE.LinearFilter;
      x.generateMipmaps = false;
      this.textures.push(x);
      return x;
    };
    this.textures = [];
    this.uniformes.uPage0.value = tex(P.pageOuverture(g, this.t));
    this.uniformes.uPage1.value = tex(P.pageClair(g, this.t.clair, this.t.vous));
    this.uniformes.uDos.value = tex(P.pageChiffre(g, P.chiffrer(this.t.clair), this.t.vuRelais));
    const fin = P.pageFin(g, this.t.finTitre, this.t.finTexte);
    this.uniformes.uPage2.value = tex(fin.c);
    document.documentElement.style.setProperty('--fin-bouton', `${Math.round(fin.basTexte + 36)}px`);

    this.decouper(l, h);

    if (this.plaque) {
      this.scene.remove(this.plaque);
      this.plaque.geometry.dispose();
    }
    const gp = new THREE.PlaneGeometry(this.L, this.H);
    gp.setAttribute('aCentre', new THREE.BufferAttribute(new Float32Array(gp.attributes.position.count * 2).fill(0.5), 2));
    this.plaque = new THREE.Mesh(gp, this.matFaces);
    this.scene.add(this.plaque);
  }

  private versMonde(x: number, y: number) {
    return new THREE.Vector3((x / this.l - 0.5) * this.L, (0.5 - y / this.h) * this.H, 0);
  }

  private decouper(l: number, h: number) {
    for (const m of this.morceaux) m.mesh.geometry.dispose();
    this.groupe.clear();
    this.morceaux = [];
    const eclats = briser(l, h, this.impact, this.qualite.eclats, 11);
    const hasard = hasardFixe(23);
    const epaisseur = this.H * 0.012;
    const aireMax = Math.max(...eclats.map((e) => e.aire));

    for (const e of eclats) {
      const c = this.versMonde(e.centre[0], e.centre[1]);
      const forme = new THREE.Shape(e.contour.map(([x, y]) => {
        const p = this.versMonde(x, y);
        return new THREE.Vector2(p.x - c.x, p.y - c.y);
      }));
      const biseau = Math.min(epaisseur * 0.45, Math.sqrt(e.aire) * (this.L / l) * 0.04);
      const geo = new THREE.ExtrudeGeometry(forme, {
        depth: epaisseur,
        bevelEnabled: true,
        bevelThickness: biseau,
        bevelSize: biseau,
        bevelSegments: 2,
        curveSegments: 1,
      });
      geo.translate(0, 0, -epaisseur);
      // Coordonnées de texture : la position dans la page, pour chaque sommet.
      const pos = geo.attributes.position;
      const uv = new Float32Array(pos.count * 2);
      const centre = new Float32Array(pos.count * 2);
      const cu = e.centre[0] / l;
      const cv = 1 - e.centre[1] / h;
      for (let i = 0; i < pos.count; i++) {
        uv[i * 2] = (pos.getX(i) + c.x) / this.L + 0.5;
        uv[i * 2 + 1] = (pos.getY(i) + c.y) / this.H + 0.5;
        centre[i * 2] = cu;
        centre[i * 2 + 1] = cv;
      }
      geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
      geo.setAttribute('aCentre', new THREE.BufferAttribute(centre, 2));
      const mesh = new THREE.Mesh(geo, [this.matFaces, this.matTranches]);
      mesh.position.copy(c);
      this.groupe.add(mesh);

      const r = hasard();
      const dir = new THREE.Vector3(c.x - this.versMonde(...this.impact).x, c.y - this.versMonde(...this.impact).y, 0);
      if (dir.lengthSq() < 1e-6) dir.set(hasard() - 0.5, hasard() - 0.5, 0);
      dir.normalize();
      const leger = 1 - Math.sqrt(e.aire / aireMax);
      this.morceaux.push({
        mesh,
        eclat: e,
        maison: c,
        r,
        vide: new THREE.Vector3(
          (hasard() - 0.5) * this.L * 1.5,
          (hasard() - 0.5) * this.H * 1.35,
          -1.5 - hasard() * 9 + (e.distance < 0.2 ? 3 : 0),
        ),
        rot: new THREE.Euler(hasard() * 6.28, hasard() * 6.28, hasard() * 6.28),
        tourne: new THREE.Vector3(hasard() - 0.5, hasard() - 0.5, hasard() - 0.5).multiplyScalar(0.5 + leger),
        vitesse: dir
          .multiplyScalar((1.2 + 2.6 * r) * (1.1 - e.distance))
          .add(new THREE.Vector3(0, 1.2 * hasard(), 1.5 + 4 * hasard() + (e.distance < 0.12 && hasard() < 0.5 ? 7 + 5 * hasard() : 0))),
        retard: e.distance * 0.55,
      });
    }

    // Le chemin du message : une douzaine d'éclats moyens.
    const tri = [...this.morceaux.keys()].sort((a, b) => this.morceaux[b].eclat.aire - this.morceaux[a].eclat.aire);
    const milieu = tri.slice(Math.floor(tri.length * 0.2), Math.floor(tri.length * 0.7));
    this.relais = milieu.filter((_, i) => i % Math.max(1, Math.floor(milieu.length / 11)) === 0).slice(0, 11);
    for (const f of this.feux) this.scene.remove(f);
    this.feux = this.relais.map(() => {
      const s = new THREE.Sprite(this.halo.material.clone());
      s.scale.setScalar(0);
      this.scene.add(s);
      return s;
    });

    // La fissure : toutes les arêtes, révélées depuis le point d'impact.
    if (this.fissure) {
      this.scene.remove(this.fissure);
      this.fissure.geometry.dispose();
    }
    const ar = aretes(eclats);
    const positions = new Float32Array(ar.length * 6);
    const dist = new Float32Array(ar.length * 2);
    const diag = Math.hypot(l, h);
    ar.forEach(([a, b], i) => {
      const pa = this.versMonde(a[0], a[1]);
      const pb = this.versMonde(b[0], b[1]);
      positions.set([pa.x, pa.y, 0.004, pb.x, pb.y, 0.004], i * 6);
      dist[i * 2] = Math.hypot(a[0] - this.impact[0], a[1] - this.impact[1]) / diag;
      dist[i * 2 + 1] = Math.hypot(b[0] - this.impact[0], b[1] - this.impact[1]) / diag;
    });
    const gf = new THREE.BufferGeometry();
    gf.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    gf.setAttribute('aD', new THREE.BufferAttribute(dist, 1));
    this.fissure = new THREE.LineSegments(
      gf,
      new THREE.ShaderMaterial({
        uniforms: this.uFissure,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        vertexShader: `attribute float aD; varying float vD; void main(){ vD=aD; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
        fragmentShader: `uniform float uFissure; uniform float uFin; varying float vD;
          void main(){ float a = (1.0 - smoothstep(uFissure - 0.04, uFissure, vD)) * step(0.001, uFissure) * (1.0 - uFin);
          gl_FragColor = vec4(vec3(0.75,0.92,1.0) * a, a); }`,
      }),
    );
    this.scene.add(this.fissure);
  }

  private creerBulle() {
    const b = P.bulleMessage(this.t.m3);
    this.bulleRatio = b.ratio;
    const tex = new THREE.CanvasTexture(b.c);
    tex.colorSpace = THREE.NoColorSpace;
    this.bulle = new THREE.Mesh(
      new THREE.PlaneGeometry(1, 1),
      new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false }),
    );
    this.bulle.renderOrder = 5;
    this.scene.add(this.bulle);
    const ht = new THREE.CanvasTexture(P.lueur());
    ht.colorSpace = THREE.NoColorSpace;
    this.halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: ht, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, color: 0x6fd3ff }));
    this.scene.add(this.halo);
    const n = 48;
    const gt = new THREE.BufferGeometry();
    gt.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    const alpha = new Float32Array(n);
    for (let i = 0; i < n; i++) alpha[i] = 1 - i / n;
    gt.setAttribute('aA', new THREE.BufferAttribute(alpha, 1));
    this.trainee = new THREE.Line(
      gt,
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        vertexShader: `attribute float aA; varying float vA; void main(){ vA=aA; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
        fragmentShader: `varying float vA; void main(){ gl_FragColor = vec4(vec3(0.43,0.83,1.0)*vA*0.9, vA); }`,
      }),
    );
    this.trainee.frustumCulled = false;
    this.scene.add(this.trainee);
    for (let i = 0; i < n; i++) this.historique.push(new THREE.Vector3(0, -50, 0));
  }

  private creerTelephone() {
    const corps = new THREE.Mesh(
      new RoundedBoxGeometry(1, 2.06, 0.1, 6, 0.14),
      new THREE.MeshPhysicalMaterial({ color: 0x30333b, metalness: 1, roughness: 0.3, clearcoat: 0.7, clearcoatRoughness: 0.2 }),
    );
    this.telEcran = new THREE.CanvasTexture(P.ecranTelephone(this.telToile, this.t, this.telEtat));
    this.telEcran.colorSpace = THREE.NoColorSpace;
    this.telEcran.anisotropy = 4;
    const ecran = new THREE.Mesh(
      new THREE.PlaneGeometry(0.93, 2.0),
      new THREE.MeshPhysicalMaterial({
        color: 0x000000,
        map: this.telEcran,
        emissive: 0xffffff,
        emissiveMap: this.telEcran,
        roughness: 0.06,
        metalness: 0,
        clearcoat: 1,
        transparent: true,
      }),
    );
    ecran.position.z = 0.0512;
    // Les boutons sur la tranche.
    const metal = corps.material;
    for (const [y, h, cote] of [[0.42, 0.22, 1], [0.6, 0.12, -1], [0.38, 0.18, -1], [0.14, 0.18, -1]] as const) {
      const b = new THREE.Mesh(new RoundedBoxGeometry(0.02, h, 0.04, 2, 0.008), metal);
      b.position.set(cote * 0.505, y, 0);
      this.tel.add(b);
    }
    this.tel.add(corps, ecran);
    this.scene.add(this.tel);
    const cle = new THREE.DirectionalLight(0xffffff, 0.8);
    cle.position.set(3, 4, 6);
    const contre = new THREE.DirectionalLight(0x6fd3ff, 4);
    contre.position.set(-4, 2, -3);
    this.scene.add(cle, contre);
  }

  /** La barre d'état du téléphone (4 à 0) ; le texte « Pas de service ». */
  reseau(barres: number, sans: string) {
    if (barres === this.telEtat.barres && sans === this.telEtat.sans) return;
    this.telEtat.barres = barres;
    this.telEtat.sans = sans;
    this.redessinerEcran();
  }

  private redessinerEcran() {
    P.ecranTelephone(this.telToile, this.t, this.telEtat);
    this.telEcran.needsUpdate = true;
  }

  /** Où est le téléphone, et à quelle taille, selon la forme de la scène. */
  private placeTel(nom: Forme, t: number): { pos: THREE.Vector3; ech: number } {
    const r = this.placeTelLtr(nom, t);
    if (document.documentElement.dir === 'rtl') r.pos.x *= -1;
    return r;
  }

  private placeTelLtr(nom: Forme, t: number): { pos: THREE.Vector3; ech: number } {
    const mobile = this.l < 760;
    const flotte = this.calme ? 0 : Math.sin(t * 0.8) * this.H * 0.012;
    if (nom === 'page') {
      return mobile
        ? { pos: new THREE.Vector3(this.L * 0.44, -this.H * 0.3 + flotte, 1.2), ech: (this.H * 0.34) / 2.06 }
        : { pos: new THREE.Vector3(this.L * 0.27, -this.H * 0.2 + flotte, 1.8), ech: (this.H * 0.44) / 2.06 };
    }
    if (nom === 'debris') {
      return mobile
        ? { pos: new THREE.Vector3(this.L * 0.04, this.H * 0.0 + flotte, 1.4), ech: (this.H * 0.3) / 2.06 }
        : { pos: new THREE.Vector3(this.L * 0.27, -this.H * 0.04 + flotte, 2.0), ech: (this.H * 0.4) / 2.06 };
    }
    return { pos: new THREE.Vector3(this.L * 0.3, -this.H * 1.4, -2), ech: (this.H * 0.4) / 2.06 };
  }

  private creerPoussiere() {
    const n = this.qualite.poussiere;
    const h = hasardFixe(5);
    const p = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) p.set([(h() - 0.5) * 30, (h() - 0.5) * 18, -h() * 16 + 3], i * 3);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(p, 3));
    this.poussiere = new THREE.Points(
      g,
      new THREE.PointsMaterial({ color: 0x6fd3ff, size: 0.025, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }),
    );
    this.scene.add(this.poussiere);
  }

  /** Casse la page, maintenant. */
  casser(impact?: Point) {
    if (this.cassure !== null) return;
    if (impact) this.construire(impact);
    this.cassure = this.temps();
    if (this.calme) this.cassure -= 10;
    this.onCasse?.();
  }

  /** Remet la page intacte (pour rejouer la coupure). */
  reparer() {
    this.cassure = null;
    this.telEtat.recu = false;
    this.redessinerEcran();
    this.construire();
  }

  /** Montre directement la page déjà cassée (retour en milieu de page). */
  dejaCassee() {
    if (this.cassure === null) this.cassure = this.temps() - 10;
  }

  arreter() {
    this.enMarche = false;
  }

  demarrer() {
    if (this.enMarche) return;
    this.enMarche = true;
    this.dernier = this.temps();
    requestAnimationFrame(this.image);
  }

  lancer() {
    if (!this.film) requestAnimationFrame(this.image);
  }

  private temps() {
    return this.film ? this.filmT : this.horloge.getElapsedTime();
  }

  /** En mode film : avance d'une image et dessine. */
  avancer(dt: number) {
    this.filmT += dt;
    this.enMarche = true;
    this.dessiner();
  }

  // ---------------------------------------------------------------- formes

  private formeDe(nom: Forme, m: Morceau, i: number, p: number, t: number, pos: THREE.Vector3, q: THREE.Quaternion): number {
    const e = new THREE.Euler();
    switch (nom) {
      case 'page':
      case 'fin': {
        pos.copy(m.maison);
        q.identity();
        return 1;
      }
      case 'secret': {
        const mobile = this.l < 760;
        const ech = mobile ? 0.66 : 0.6;
        const ox = mobile ? 0 : this.L * 0.2;
        const oy = mobile ? this.H * 0.17 : 0;
        pos.set(m.maison.x * ech + ox, m.maison.y * ech + oy, -0.4 + (m.r - 0.5) * 0.15);
        // Le mur se retourne de gauche à droite : le relais ne voit que du chiffré.
        const x = m.maison.x / this.L + 0.5;
        const f = lisse(0, 1, (p * 2.2 - 0.5 - x * 0.55) / 0.35);
        e.set(Math.sin(t * 0.6 + m.r * 6) * 0.02, Math.PI * f, 0);
        q.setFromEuler(e);
        return ech;
      }
      case 'chemin': {
        const j = this.relais.indexOf(i);
        if (j >= 0) {
          pos.copy(this.courbe(j / (this.relais.length - 1)));
          e.set(Math.sin(t * 0.5 + j) * 0.12, -0.35 + Math.sin(t * 0.4 + j * 2) * 0.15, (m.r - 0.5) * 0.4);
          q.setFromEuler(e);
          // Les relais déjà passés s'effacent : ils ne bouchent pas la vue.
          const passe = lisse(0.8, 1.8, p * (this.relais.length - 1) - j);
          return 0.45 * (1 - passe);
        }
        this.vide(m, t, pos, q);
        pos.z -= 10;
        pos.x *= 1.6;
        return 1;
      }
      case 'debris':
      case 'vide':
      case 'cache':
      default:
        this.vide(m, t, pos, q);
        return 1;
    }
  }

  private vide(m: Morceau, t: number, pos: THREE.Vector3, q: THREE.Quaternion) {
    const tt = this.calme ? 0 : t;
    pos.set(
      m.vide.x + Math.sin(tt * 0.21 + m.r * 9) * 0.25,
      m.vide.y + Math.cos(tt * 0.17 + m.r * 7) * 0.3,
      m.vide.z,
    );
    q.setFromEuler(new THREE.Euler(m.rot.x + tt * m.tourne.x * 0.3, m.rot.y + tt * m.tourne.y * 0.3, m.rot.z + tt * m.tourne.z * 0.3));
  }

  private courbe(u: number) {
    const mobile = this.l < 760;
    return new THREE.Vector3(
      THREE.MathUtils.lerp(mobile ? -this.L * 0.3 : this.L * 0.02, mobile ? this.L * 0.3 : this.L * 0.44, u),
      (mobile ? this.H * 0.12 : -this.H * 0.05) + Math.sin(u * Math.PI * 1.25) * this.H * 0.16,
      THREE.MathUtils.lerp(1.5, -14, Math.pow(u, 0.85)),
    );
  }

  private etatDe(nom: Forme, p: number): Etat {
    const base: Etat = {
      expo: 0.3,
      relief: 1,
      face: -1,
      parallaxe: 1,
      bulle: null,
      bulleTaille: 0,
      camera: new THREE.Vector3(0, 0, this.distance),
      vise: new THREE.Vector3(0, 0, 0),
    };
    const mobile = this.l < 760;
    switch (nom) {
      case 'page':
        return { ...base, expo: 1, relief: 0, face: 0, parallaxe: 0 };
      case 'debris':
        return {
          ...base,
          expo: 0.48,
          face: 0,
          bulle: new THREE.Vector3(mobile ? 0 : this.L * 0.16, mobile ? this.H * 0.12 : this.H * 0.06, 2.4),
          bulleTaille: 1,
        };
      case 'chemin': {
        const n = this.relais.length - 1;
        const f = clamp01(p) * n;
        const j = Math.min(n - 1, Math.floor(f));
        const saut = lisse(0.35, 1, f - j);
        if (saut > 0.5 && this.dernierSaut !== 1000 + j) {
          this.dernierSaut = 1000 + j;
          this.onSaut?.();
        }
        const a = this.courbe(j / n);
        const b = this.courbe((j + 1) / n);
        const bulle = a.clone().lerp(b, saut);
        bulle.y += Math.sin(saut * Math.PI) * 0.9 + 0.35;
        return {
          ...base,
          expo: 0.26,
          face: 0,
          bulle,
          bulleTaille: 0.85,
          camera: new THREE.Vector3(bulle.x * 0.3, bulle.y * 0.3 + 0.4, bulle.z + this.distance * 0.95),
          vise: new THREE.Vector3(bulle.x * 0.55, bulle.y * 0.5, bulle.z - 2),
        };
      }
      case 'secret':
        return {
          ...base,
          expo: 0.9,
          relief: 0.2,
          face: 1,
          parallaxe: 0.4,
          bulle: new THREE.Vector3(mobile ? 0 : this.L * 0.2, mobile ? this.H * 0.17 : 0, -3),
          bulleTaille: 0,
        };
      case 'fin':
        return { ...base, expo: 1, relief: 0, face: 2, parallaxe: 0, bulle: new THREE.Vector3(0, 0, -1), bulleTaille: 0 };
      case 'cache':
        return { ...base, expo: 0.1 };
      case 'vide':
      default:
        // Sous le texte (fonctions, essai, usages) : des débris discrets.
        return { ...base, expo: 0.22, relief: 0.35 };
    }
  }

  // ---------------------------------------------------------------- image

  private image = () => {
    if (!this.enMarche || this.film) return;
    requestAnimationFrame(this.image);
    this.dessiner();
  };

  private dessiner() {
    const t = this.temps();
    const dt = Math.min(0.05, Math.max(0, t - this.dernier));
    this.dernier = t;

    // Où en est-on dans la page ?
    const y = scrollY;
    const vh = innerHeight;
    let k = -1;
    for (let i = 0; i < this.sections.length; i++) if (this.sections[i].haut < y + vh) k = i;
    const prog = (i: number) => {
      const s = this.sections[i];
      return clamp01((y - s.haut) / Math.max(1, s.hauteur - vh));
    };
    const entree = k >= 0 ? clamp01((y + vh - this.sections[k].haut) / (vh * (1 + ENTRE))) : 1;
    let formeA: Forme = 'page';
    let formeB: Forme = 'page';
    let pA = 0;
    let pB = 0;
    if (k >= 0) {
      formeB = this.sections[k].forme;
      pB = prog(k);
      if (k > 0) {
        formeA = this.sections[k - 1].forme;
        pA = prog(k - 1);
      } else {
        formeA = formeB;
      }
    }
    // Avant la cassure, tout est une page plate et immobile.
    const casse = this.cassure !== null;
    const tc = casse ? t - this.cassure! : -1;
    if (!casse) {
      formeA = formeB = 'page';
    } else {
      if (formeA === 'page') formeA = 'debris';
      if (formeB === 'page') formeB = 'debris';
    }
    const w = k > 0 ? ease(entree) : 1;
    this.onEtape?.(formeB, pB);

    if (casse && formeB === 'cache' && (formeA === 'cache' || entree >= 1)) return;
    const eA = this.etatDe(formeA, pA);
    const eB = this.etatDe(formeB, pB);
    // La chute, juste après la cassure, l'emporte sur le défilement.
    const chute = casse ? 1 - lisse(1.0, 2.7, tc) : 0;
    const lumiere = casse ? lisse(0.2, 1.1, tc) : 0;

    const expo = THREE.MathUtils.lerp(eA.expo, eB.expo, w);
    this.uniformes.uExpo.value = casse ? THREE.MathUtils.lerp(1, expo, lumiere) : 1;
    this.uniformes.uRelief.value = casse ? THREE.MathUtils.lerp(eA.relief, eB.relief, w) * lisse(0.3, 0.9, tc) : 0;
    const face = w > 0.5 ? eB.face : eA.face;
    if (face >= 0) this.faceCourante = face;
    this.uniformes.uFace.value = this.faceCourante;
    const flash = casse ? Math.max(0, 1 - Math.abs(tc - 0.35) / 0.35) : 0;
    this.uniformes.uAberration.value = flash * 0.008;
    this.uFissure.uFissure.value = casse ? lisse(0, 0.4, tc) * 1.05 : 0;
    this.uFissure.uFin.value = casse ? lisse(0.45, 0.8, tc) : 0;

    // Les éclats.
    const pa = new THREE.Vector3();
    const pb = new THREE.Vector3();
    const qa = new THREE.Quaternion();
    const qb = new THREE.Quaternion();
    const gravite = -15;
    this.morceaux.forEach((m, i) => {
      const sa = this.formeDe(formeA, m, i, pA, t, pa, qa);
      const sb = this.formeDe(formeB, m, i, pB, t, pb, qb);
      // Un léger décalage d'un éclat à l'autre : la matière arrive en vague.
      const wi = k > 0 ? ease(clamp01((entree - m.r * 0.35) / 0.65)) : 1;
      m.mesh.position.lerpVectors(pa, pb, wi);
      m.mesh.quaternion.slerpQuaternions(qa, qb, wi);
      m.mesh.scale.setScalar(THREE.MathUtils.lerp(sa, sb, wi));
      if (chute > 0) {
        const tt = Math.max(0, tc - 0.42 - m.retard);
        const p = m.maison.clone().addScaledVector(m.vitesse, tt);
        p.y += 0.5 * gravite * tt * tt;
        if (tc > 0.42) p.add(new THREE.Vector3(0, 0, 0.02 * lisse(0.3, 0.5, tc)));
        const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(m.tourne.x * tt * 7, m.tourne.y * tt * 7, m.tourne.z * tt * 5));
        // Le tremblement juste avant la chute.
        if (tc < 0.45) p.x += Math.sin(t * 90 + i) * 0.006 * flash;
        m.mesh.position.lerp(p, chute);
        m.mesh.quaternion.slerp(q, chute);
        m.mesh.scale.setScalar(THREE.MathUtils.lerp(m.mesh.scale.x, 1, chute));
      }
    });

    // Intacte (avant la cassure, ou recomposée à la fin) : une seule plaque.
    const entiere = !casse || tc < 0.02 || (formeB === 'fin' && entree >= 1 && chute === 0);
    this.plaque.visible = entiere;
    this.groupe.visible = !entiere;

    // Le téléphone : il tient bon pendant que tout tombe autour.
    const ta = this.placeTel(casse ? formeA : 'page', t);
    const tb = this.placeTel(casse ? formeB : 'page', t);
    const telCible = ta.pos.clone().lerp(tb.pos, w);
    const telEch = THREE.MathUtils.lerp(ta.ech, tb.ech, w);
    const suivi = !casse ? 1 : 1 - Math.pow(0.03, dt);
    this.telPos.lerp(telCible, suivi);
    this.telEch = THREE.MathUtils.lerp(this.telEch, telEch, suivi);
    this.tel.position.copy(this.telPos);
    if (casse && tc < 0.5) this.tel.position.x += Math.sin(t * 80) * 0.01 * flash;
    this.tel.scale.setScalar(this.telEch);
    const mob = this.l < 760;
    const miroir = document.documentElement.dir === 'rtl' ? -1 : 1;
    this.tel.rotation.set(
      0.05 - this.pointeurLisse.y * 0.12 + (this.calme ? 0 : Math.sin(t * 0.5) * 0.03),
      miroir * ((mob ? -0.42 : -0.55) + (casse && !this.calme ? Math.sin(t * 0.3) * 0.12 : 0)) + this.pointeurLisse.x * 0.3,
      miroir * (mob ? 0.1 : 0.04),
    );
    this.tel.visible = this.telPos.y > -this.H * 1.2;
    if (casse && tc > 1.5 && !this.telEtat.recu) {
      this.telEtat.recu = true;
      this.redessinerEcran();
    }

    // Le message.
    let cible = (w > 0.5 ? eB.bulle : eA.bulle) ?? eB.bulle;
    if (cible && (formeB === 'debris' || formeA === 'debris')) {
      const rtl = document.documentElement.dir === 'rtl';
      const pres = this.tel.localToWorld(this.l < 760 ? new THREE.Vector3(0.1, 1.22, 0.3) : new THREE.Vector3(rtl ? 1.75 : -1.75, 0.72, 0.3));
      cible = formeB === 'debris' ? pres.lerp(cible, 1 - w) : cible.clone().lerp(pres, 1 - w);
    }
    const taille = casse ? THREE.MathUtils.lerp(eA.bulleTaille, eB.bulleTaille, w) * lisse(1.6, 2.1, tc) : 0;
    if (casse && tc < 2.0) {
      // Le message naît sur l'écran du téléphone, puis s'en échappe.
      this.bullePos.copy(this.tel.localToWorld(new THREE.Vector3(-0.1, 0.35, 0.08)));
      if (tc > 1.6 && this.dernierSaut !== -2) {
        this.dernierSaut = -2;
        this.onSaut?.();
      }
    } else if (cible) {
      this.bullePos.lerp(cible, 1 - Math.pow(0.004, dt));
    }
    this.bulleEchelle = THREE.MathUtils.lerp(this.bulleEchelle, taille, 1 - Math.pow(0.01, dt));
    const hb = Math.min(this.H * 0.055, this.L * 0.085) * this.bulleEchelle;
    this.bulle.position.copy(this.bullePos);
    this.bulle.scale.set(hb * this.bulleRatio, hb, 1);
    this.bulle.quaternion.copy(this.camera.quaternion);
    this.bulle.visible = this.bulleEchelle > 0.01;
    this.halo.position.copy(this.bullePos).add(new THREE.Vector3(0, 0, -0.05));
    this.halo.scale.setScalar(hb * 9 * (1 + Math.sin(t * 3) * 0.06));
    (this.halo.material as THREE.SpriteMaterial).opacity = Math.min(1, this.bulleEchelle) * 0.55;
    this.uniformes.uLum.value.copy(this.bullePos);
    this.uniformes.uLumForce.value = casse ? Math.min(1, this.bulleEchelle) * 1.6 : 0;

    // La traînée lumineuse.
    this.historique.pop();
    this.historique.unshift(this.bullePos.clone());
    const tp = this.trainee.geometry.attributes.position as THREE.BufferAttribute;
    this.historique.forEach((v, i) => tp.setXYZ(i, v.x, v.y, v.z));
    tp.needsUpdate = true;
    this.trainee.visible = this.bulleEchelle > 0.05;

    // Les relais atteints s'allument sur le chemin.
    const surChemin = formeB === 'chemin' ? w : formeA === 'chemin' ? 1 - w : 0;
    const n = this.relais.length - 1;
    this.feux.forEach((f, j) => {
      const m = this.morceaux[this.relais[j]];
      if (!m) return;
      f.position.copy(m.mesh.position).add(new THREE.Vector3(0, 0, 0.1));
      const atteint = lisse(j - 0.6, j, (formeB === 'chemin' ? pB : 1) * n);
      f.scale.setScalar(this.H * 0.12 * atteint * surChemin * (1 + Math.sin(t * 2 + j) * 0.08));
      (f.material as THREE.SpriteMaterial).opacity = 0.5;
    });

    // La poussière, visible seulement dans le noir.
    const pm = this.poussiere.material as THREE.PointsMaterial;
    pm.opacity = casse ? lumiere * (1 - lisse(0.5, 1, this.uniformes.uExpo.value)) * 0.7 : 0;
    if (!this.calme) this.poussiere.rotation.y = t * 0.01;

    // La caméra.
    const par = THREE.MathUtils.lerp(eA.parallaxe, eB.parallaxe, w) * (casse ? lumiere : 0);
    this.pointeurLisse.lerp(this.pointeur, 1 - Math.pow(0.05, dt));
    const camCible = eA.camera.clone().lerp(eB.camera, w);
    camCible.x += this.pointeurLisse.x * 0.45 * par;
    camCible.y += this.pointeurLisse.y * 0.3 * par;
    const viseCible = eA.vise.clone().lerp(eB.vise, w);
    if (chute > 0.5 || !casse) {
      this.camPos.copy(camCible);
      this.camVise.copy(viseCible);
    } else {
      this.camPos.lerp(camCible, 1 - Math.pow(0.02, dt));
      this.camVise.lerp(viseCible, 1 - Math.pow(0.02, dt));
    }
    this.camera.position.copy(this.camPos);
    if (casse && !this.calme && tc < 2.5) {
      // Le choc : la caméra encaisse, puis se reprend.
      const choc = Math.exp(-tc * 2.2) * lisse(0.3, 0.42, tc);
      this.camera.position.z -= choc * 1.1;
      this.camera.position.x += Math.sin(tc * 31) * choc * 0.08;
      this.camera.position.y += Math.cos(tc * 27) * choc * 0.06;
    }
    this.camera.lookAt(this.camVise);
    if (casse && !this.calme && tc < 2.5) this.camera.rotateZ(Math.sin(tc * 19) * Math.exp(-tc * 2.5) * 0.012 * lisse(0.3, 0.42, tc));

    // La fin : le vrai bouton apparaît quand la page est recomposée.
    const finVisible = formeB === 'fin' && w > 0.97;
    if (finVisible !== this.fin.afficheBouton) {
      this.fin.afficheBouton = finVisible;
      this.onFin?.(finVisible);
    }

    // La finition : le halo s'allume avec la coupure, la mise au point suit
    // le message, le prisme marque la cassure.
    const halo = casse ? THREE.MathUtils.lerp(0.4, 1.35, 1 - lisse(0.7, 1, this.uniformes.uExpo.value)) * lumiere : 0;
    this.halo2.intensity = (formeB === 'fin' ? THREE.MathUtils.lerp(halo, 0.35, w) : halo) * (0.4 + 0.6 * this.uniformes.uRelief.value);
    this.uniformes.uReflet.value = (casse ? 0.15 + 0.85 * lumiere : 0) * (formeB === 'fin' ? 1 - w : 1);
    if (this.flou) {
      const net = formeB === 'fin' || formeB === 'secret' ? w : 0;
      this.flou.bokehScale = casse ? 3.2 * lisse(0.6, 2.2, tc) * (1 - net) : 0;
      this.flou.target = this.bulleEchelle > 0.1 ? this.bullePos : null;
    }
    const p = flash * 0.0035 + (casse ? 0.0005 : 0);
    this.prisme.offset.set(p, p * 0.6);
    this.uniformes.uBalayage.value = formeB === 'fin' && w > 0.97 ? ((t * 0.32) % 1.9) - 0.4 : -2;
    this.composeur.render(dt);
  }
}
