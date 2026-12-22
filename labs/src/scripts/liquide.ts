// ============================================================================
// LA GOUTTE — un liquide calculé en direct, pixel par pixel, sur la carte
// graphique.
//
// Rendu en quatre temps, à chaque image :
//
//  1. LA SCÈNE (haute dynamique, demi-résolution) : un lancer de rayons dans
//     un champ de distances. Jusqu'à six gouttes qui fusionnent comme du
//     mercure ; une surface visqueuse qui ondule (bruit déformé par lui-même).
//     Pour chaque pixel qui touche le liquide, la lumière fait le vrai
//     trajet : elle entre (réfraction), traverse l'épaisseur — et se teinte
//     d'autant plus que le liquide est épais, comme un verre coloré —, puis
//     ressort (seconde réfraction, ou réflexion totale). La sortie est
//     dispersée sur six longueurs d'onde : un arc-en-ciel continu sur les
//     bords. Le bord porte un film mince irisé dont l'épaisseur varie.
//     Derrière, un mur : le grand titre, et les CAUSTIQUES — la lumière que
//     chaque goutte concentre, comme une loupe au soleil.
//  2. LE HALO (bloom) : les hautes lumières sont réduites quatre fois, floues,
//     puis remontées.
//  3. LA FINITION : halo ajouté, courbe de film ACES, aberration chromatique
//     sur les bords de l'image, vignettage, grain.
//
// Aucune bibliothèque : WebGL 2 et cinq petits programmes. La résolution
// suit ce que l'appareil peut tenir ; tout s'arrête si l'onglet est caché ou
// si l'on demande moins d'animations.
// ============================================================================

export type Goutte = { x: number; y: number; z: number; r: number; c: [number, number, number] };
export type EtatLiquide = {
  gouttes: Goutte[];
  /** La lumière intérieure des gouttes (0 → 1). */
  lueur: number;
  /** La visibilité du grand titre derrière (0 → 1). */
  texte: number;
};

const MAX = 6;

const SOMMET = `#version 300 es
in vec2 aPos;
out vec2 vUv;
void main() { vUv = aPos * 0.5 + 0.5; gl_Position = vec4(aPos, 0.0, 1.0); }`;

// ─── 1. La scène ───────────────────────────────────────────────────────────
const SCENE = (simple: boolean) => `#version 300 es
precision highp float;
#define PAS ${simple ? 40 : 64}
#define SPECTRE ${simple ? 3 : 5}
${simple ? '#define SIMPLE' : ''}
in vec2 vUv;
out vec4 sortie;
uniform vec2 uRes;
uniform float uT;
uniform vec4 uB[${MAX}];
uniform vec3 uC[${MAX}];
uniform sampler2D uEnv;
uniform sampler2D uTexte;
uniform float uTexteForce;
uniform float uLueur;
uniform float uAgite;
uniform float uTan;
uniform vec3 uFond;
uniform vec3 uEncre;

const float CAM = 4.0;
const float PLAN = -1.8;
const vec3 SOLEIL = vec3(-0.35, 0.55, 0.76);

float smin(float a, float b, float k) {
  float h = clamp(0.5 + 0.5 * (b - a) / k, 0.0, 1.0);
  return mix(b, a, h) - k * h * (1.0 - h);
}

// La viscosité du liquide : des ondes qui se déforment l'une l'autre.
// (Quelques sinus : un bruit de gradient coûtait trop cher par pixel.)
float visqueux(vec3 p) {
  vec3 q = p * 1.7;
  float a = sin(q.x * 1.3 + uT * 0.55 + sin(q.y * 1.7 - uT * 0.35));
  float b = sin(q.y * 1.1 - uT * 0.45 + sin(q.z * 1.9 + uT * 0.3));
  float c = sin(q.z * 1.5 + uT * 0.4 + sin(q.x * 1.2 + uT * 0.25));
  return (a * b + b * c + c * a) * 0.33;
}

float carte(vec3 p) {
  float d = 1e3;
  float proche = 1e3;
  float rayon = 1.0;
  for (int i = 0; i < ${MAX}; i++) {
    if (uB[i].w < 0.003) continue;
    float di = length(p - uB[i].xyz) - uB[i].w;
    if (di < proche) { proche = di; rayon = uB[i].w; }
    d = smin(d, di, 0.5);
  }
  // Les petites gouttes restent rondes : l'ondulation suit la taille.
  return d + visqueux(p) * (0.032 + uAgite * 0.08) * smoothstep(0.12, 0.6, rayon);
}

vec3 teinte(vec3 p) {
  vec3 c = vec3(0.0);
  float s = 0.0;
  for (int i = 0; i < ${MAX}; i++) {
    if (uB[i].w < 0.003) continue;
    float w = exp(-4.0 * max(0.0, length(p - uB[i].xyz) - uB[i].w * 0.5));
    c += uC[i] * w;
    s += w;
  }
  return s > 0.0 ? c / s : vec3(1.0);
}

vec3 normale(vec3 p) {
  const vec2 e = vec2(0.002, -0.002);
  return normalize(e.xyy * carte(p + e.xyy) + e.yyx * carte(p + e.yyx) + e.yxy * carte(p + e.yxy) + e.xxx * carte(p + e.xxx));
}

// Le studio (rendu dans Blender), remonté en haute dynamique : ses
// lumières blanches valent bien plus que 1.
vec3 studio(vec3 d) {
  vec2 uv = vec2(atan(d.z, d.x) * 0.15915 + 0.5, 0.5 - asin(clamp(d.y, -1.0, 1.0)) * 0.31831);
  vec3 c = pow(texture(uEnv, uv).rgb, vec3(2.2));
  return c / max(1.0 - min(c, vec3(0.93)) * 0.95, 0.06) * 1.2;
}

// Le mur du fond : la nuit, le grand titre, et les caustiques.
vec3 mur(vec3 ro, vec3 rd) {
  if (rd.z > -0.0001) return uFond;
  float t = (PLAN - ro.z) / rd.z;
  vec3 p = ro + rd * t;
  float demi = (CAM - PLAN) * uTan;
  float aspect = uRes.x / uRes.y;
  vec2 uv = vec2(p.x / (demi * aspect), p.y / demi) * 0.5 + 0.5;
  vec3 c = uFond + vec3(0.006, 0.01, 0.018) * smoothstep(1.2, 0.0, length((uv - vec2(0.5, 0.65)) * vec2(aspect, 1.0)));
  if (uv.x > 0.0 && uv.x < 1.0 && uv.y > 0.0 && uv.y < 1.0) {
    float a = texture(uTexte, vec2(uv.x, 1.0 - uv.y)).r * uTexteForce;
    c = mix(c, uEncre, a);
  }
  // Chaque goutte concentre la lumière du studio en une tache vive, entourée
  // d'un anneau, sur le mur derrière elle (décalée selon la lumière).
  for (int i = 0; i < ${MAX}; i++) {
    float r = uB[i].w;
    if (r < 0.003) continue;
    vec2 centre = uB[i].xy + SOLEIL.xy * (uB[i].z - PLAN) * 0.55;
    float d = length(p.xy - centre) / (r * 1.25);
    float tache = exp(-d * d * 9.0) * 1.6 + exp(-pow((d - 0.62) * 9.0, 2.0)) * 0.55;
    float frisson = 0.92 + 0.08 * sin(atan(p.y - centre.y, p.x - centre.x) * 5.0 + uT * 1.3);
    // Une petite goutte ne concentre presque rien : pas d'étoile parasite.
    c += uC[i] * tache * frisson * (0.18 + uLueur * 0.6) * smoothstep(0.15, 0.55, r);
  }
  return c;
}

// Une longueur d'onde (0 = rouge, 1 = violet) en couleur.
vec3 spectre(float t) {
  return clamp(vec3(1.5 - abs(t * 4.0 - 0.5), 1.5 - abs(t * 4.0 - 2.0), 1.5 - abs(t * 4.0 - 3.5)), 0.0, 1.0);
}

void main() {
  vec2 q = vUv * 2.0 - 1.0;
  float aspect = uRes.x / uRes.y;
  vec3 ro = vec3(0.0, 0.0, CAM);
  vec3 rd = normalize(vec3(q.x * aspect * uTan, q.y * uTan, -1.0));

  // Les gouttes tiennent dans des sphères connues : un rayon qui n'en
  // croise aucune voit le mur, sans rien calculer de plus. C'est la grande
  // majorité de l'écran.
  float tMin = 1e3;
  float tMax = -1e3;
  for (int i = 0; i < ${MAX}; i++) {
    float r = uB[i].w;
    if (r < 0.003) continue;
    vec3 oc = ro - uB[i].xyz;
    float rr = r + 0.45;
    float b = dot(oc, rd);
    float h = b * b - (dot(oc, oc) - rr * rr);
    if (h < 0.0) continue;
    h = sqrt(h);
    tMin = min(tMin, -b - h);
    tMax = max(tMax, -b + h);
  }
  bool touche = false;
  float t = max(tMin, 0.0);
  if (tMax > 0.0) {
    for (int i = 0; i < PAS; i++) {
      float d = carte(ro + rd * t);
      if (d < 0.002) { touche = true; break; }
      t += d * 0.9;
      if (t > tMax) break;
    }
  }
  if (!touche) {
    sortie = vec4(mur(ro, rd), 1.0);
    return;
  }

  vec3 p = ro + rd * t;
  vec3 n = normale(p);
  vec3 tc = teinte(p);
  float cosi = max(dot(-rd, n), 0.0);
  float f = pow(1.0 - cosi, 5.0);
  float fresnel = 0.02 + 0.98 * f;

  // L'entrée dans le liquide…
  const float IOR = 1.36;
  vec3 r1 = refract(rd, n, 1.0 / IOR);
  // … la traversée (on marche à l'intérieur, là où la distance est négative)…
  vec3 pi = p - n * 0.01;
#ifdef SIMPLE
  // Sur téléphone : l'épaisseur estimée par la sphère la plus proche, et
  // la sortie approchée par la normale d'entrée.
  float epaisseur = 0.0;
  for (int i = 0; i < ${MAX}; i++) {
    float r = uB[i].w;
    if (r < 0.003) continue;
    vec3 oc = pi - uB[i].xyz;
    float b = dot(oc, r1);
    float h = b * b - (dot(oc, oc) - r * r);
    if (h > 0.0) epaisseur = max(epaisseur, -b + sqrt(h));
  }
  vec3 pe = pi + r1 * epaisseur;
  vec3 ne = -normalize(n * 0.4 + normalize(pe - p) * 0.6);
#else
  float epaisseur = 0.0;
  for (int i = 0; i < 18; i++) {
    float d = -carte(pi + r1 * epaisseur);
    if (d < 0.004) break;
    epaisseur += max(d, 0.03);
    if (epaisseur > 4.0) break;
  }
  vec3 pe = pi + r1 * epaisseur;
  vec3 ne = -normale(pe);
#endif
  // … et la sortie, dispersée : six longueurs d'onde, six indices.
  vec3 refr = vec3(0.0);
  vec3 poids = vec3(0.0);
  for (int k = 0; k < SPECTRE; k++) {
    float w = float(k) / float(SPECTRE - 1);
    float ior = mix(1.30, 1.44, w);
    vec3 r2 = refract(r1, ne, ior);
    vec3 s = dot(r2, r2) < 0.01 ? studio(reflect(r1, ne)) * 0.6 : mur(pe, r2) + studio(r2) * 0.12;
    vec3 sp = spectre(w);
    refr += s * sp;
    poids += sp;
  }
  refr /= poids;

  // Plus le liquide est épais, plus il se teinte (loi de Beer-Lambert).
  vec3 absorption = exp(-epaisseur * (1.0 - tc) * 1.6);
  vec3 coeur = tc * uLueur * 1.4 * (1.0 - exp(-epaisseur * 1.2)) * (0.35 + 0.65 * pow(cosi, 2.0));

  // Le film mince du bord : une épaisseur qui ondule, des couleurs qui glissent.
  float film = 380.0 + 260.0 * visqueux(p * 1.3 + 2.0);
  vec3 iris = 0.5 + 0.5 * cos(6.2831 * (film * (1.0 - cosi * 0.6) / vec3(650.0, 530.0, 440.0)));

  vec3 refl = studio(reflect(rd, n));
  // Un reflet net du soleil du studio.
  float eclat = pow(max(dot(reflect(rd, n), SOLEIL), 0.0), 220.0) * 18.0;

  vec3 col = refr * absorption * (1.0 - fresnel) + coeur
           + refl * fresnel * mix(vec3(1.0), iris * 1.4, 0.55)
           + iris * f * 0.25
           + vec3(eclat);
  sortie = vec4(col, 1.0);
}`;

// ─── 2. Le halo : réduire (avec seuil au premier pas), puis remonter ───────
const REDUIRE = `#version 300 es
precision highp float;
in vec2 vUv;
out vec4 sortie;
uniform sampler2D uSource;
uniform vec2 uTexel;
uniform float uSeuil;
void main() {
  vec3 c = texture(uSource, vUv + uTexel * vec2(-1.0, -1.0)).rgb + texture(uSource, vUv + uTexel * vec2(1.0, -1.0)).rgb
         + texture(uSource, vUv + uTexel * vec2(-1.0, 1.0)).rgb + texture(uSource, vUv + uTexel * vec2(1.0, 1.0)).rgb;
  c *= 0.25;
  if (uSeuil > 0.0) {
    float l = max(c.r, max(c.g, c.b));
    c *= smoothstep(uSeuil, uSeuil * 2.0, l);
  }
  sortie = vec4(c, 1.0);
}`;

const REMONTER = `#version 300 es
precision highp float;
in vec2 vUv;
out vec4 sortie;
uniform sampler2D uSource;
uniform vec2 uTexel;
void main() {
  vec3 c = vec3(0.0);
  c += texture(uSource, vUv + uTexel * vec2(-1.0, 0.0)).rgb * 2.0;
  c += texture(uSource, vUv + uTexel * vec2(1.0, 0.0)).rgb * 2.0;
  c += texture(uSource, vUv + uTexel * vec2(0.0, -1.0)).rgb * 2.0;
  c += texture(uSource, vUv + uTexel * vec2(0.0, 1.0)).rgb * 2.0;
  c += texture(uSource, vUv + uTexel * vec2(-1.0, -1.0)).rgb;
  c += texture(uSource, vUv + uTexel * vec2(1.0, -1.0)).rgb;
  c += texture(uSource, vUv + uTexel * vec2(-1.0, 1.0)).rgb;
  c += texture(uSource, vUv + uTexel * vec2(1.0, 1.0)).rgb;
  c += texture(uSource, vUv).rgb * 4.0;
  sortie = vec4(c / 16.0, 1.0);
}`;

// ─── 3. La finition ────────────────────────────────────────────────────────
const FINITION = `#version 300 es
precision highp float;
in vec2 vUv;
out vec4 sortie;
uniform sampler2D uScene;
uniform sampler2D uHalo;
uniform float uT;
uniform float uHaloForce;
vec3 aces(vec3 x) {
  return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0);
}
void main() {
  vec2 d = vUv - 0.5;
  // Une aberration chromatique douce, plus forte vers les bords.
  float a = dot(d, d) * 0.012;
  vec3 c = vec3(texture(uScene, vUv + d * a).r, texture(uScene, vUv).g, texture(uScene, vUv - d * a).b);
  c += texture(uHalo, vUv).rgb * uHaloForce;
  c = aces(c * 1.05);
  c = pow(c, vec3(1.0 / 2.2));
  c *= 1.0 - 0.38 * dot(d * 1.35, d * 1.35);
  float g = fract(sin(dot(gl_FragCoord.xy + fract(uT) * 97.0, vec2(12.9898, 78.233))) * 43758.5453);
  c += (g - 0.5) * 0.03;
  sortie = vec4(c, 1.0);
}`;

function compiler(gl: WebGL2RenderingContext, type: number, src: string) {
  const s = gl.createShader(type)!;
  gl.shaderSource(s, src);
  gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) ?? 'shader');
  return s;
}

type Programme = { p: WebGLProgram; u: (nom: string) => WebGLUniformLocation | null };
type Cible = { fb: WebGLFramebuffer; tex: WebGLTexture; l: number; h: number };

export class Liquide {
  private gl: WebGL2RenderingContext;
  private scene: Programme;
  private reduire: Programme;
  private remonter: Programme;
  private finition: Programme;
  private texTexte: WebGLTexture;
  private texEnv: WebGLTexture;
  private toileTexte = document.createElement('canvas');
  private cibleScene: Cible | null = null;
  private niveaux: Cible[] = [];
  private flottant: boolean;
  private courant: EtatLiquide;
  private cible: EtatLiquide;
  private souris = { x: 0, y: 0, actif: 0 };
  private sourisLisse = { x: 0, y: 0, actif: 0 };
  private agite = 0;
  private t0 = performance.now();
  private dernier = performance.now();
  private echelle: number;
  private moyenne = 16;
  private fixe = false;
  private enMarche = false;
  private calme = matchMedia('(prefers-reduced-motion: reduce)').matches;
  private lignes: string[] = [];
  private fond: [number, number, number] = [0, 0, 0];
  private encre: [number, number, number] = [0.94, 0.96, 1];
  private filmT = 0;
  readonly fov = 0.42;
  /** Téléphone ou petit processeur : rendu simplifié, résolution plus basse. */
  private modeste = matchMedia('(max-width: 760px)').matches || (navigator.hardwareConcurrency ?? 8) <= 4;

  constructor(private toile: HTMLCanvasElement, env: string) {
    const gl = toile.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance' });
    if (!gl) throw new Error('webgl2');
    this.gl = gl;
    // Haute dynamique si la carte sait écrire des nombres à virgule.
    this.flottant = !!gl.getExtension('EXT_color_buffer_float') || !!gl.getExtension('EXT_color_buffer_half_float');
    gl.getExtension('OES_texture_float_linear');

    this.scene = this.programme(SCENE(this.modeste));
    this.reduire = this.programme(REDUIRE);
    this.remonter = this.programme(REMONTER);
    this.finition = this.programme(FINITION);

    const vb = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, vb);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

    this.texEnv = this.texture();
    this.texTexte = this.texture();
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => {
      gl.bindTexture(gl.TEXTURE_2D, this.texEnv);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, img);
    };
    img.src = env;

    // Chaque goutte a sa propre couleur (un tableau neuf, jamais partagé).
    const initial: EtatLiquide = {
      gouttes: Array.from({ length: MAX }, () => ({ x: 0, y: 0, z: 0, r: 0, c: [1, 1, 1] as [number, number, number] })),
      lueur: 0,
      texte: 0,
    };
    this.courant = structuredClone(initial);
    this.cible = structuredClone(initial);
    this.echelle = this.modeste ? 0.5 : 0.8;
    const imposee = Number(new URLSearchParams(location.search).get('qualite'));
    if (imposee > 0) {
      this.echelle = imposee;
      this.fixe = true;
    }

    addEventListener('pointermove', (e) => {
      this.souris.x = (e.clientX / innerWidth) * 2 - 1;
      this.souris.y = -((e.clientY / innerHeight) * 2 - 1);
      this.souris.actif = e.pointerType === 'mouse' ? 1 : 0;
    });
    addEventListener('pointerdown', () => (this.agite = 1));
    // Sur téléphone, pencher l'appareil fait glisser la goutte (comme la souris
    // sur ordinateur). Android l'envoie sans demander ; ailleurs, rien ne change.
    addEventListener('deviceorientation', (e) => {
      if (this.calme || e.gamma == null || e.beta == null || (this.souris.actif === 1 && matchMedia('(pointer: fine)').matches)) return;
      const borne = (v: number) => Math.max(-1, Math.min(1, v));
      this.souris.x = borne(e.gamma / 28) * 0.7;
      this.souris.y = borne(-(e.beta - 50) / 28) * 0.6;
      this.souris.actif = 0.85;
    });
    document.documentElement.addEventListener('pointerleave', () => (this.souris.actif = 0));
    document.addEventListener('visibilitychange', () => (document.hidden ? this.arreter() : this.demarrer()));
  }

  private programme(fragment: string): Programme {
    const gl = this.gl;
    const p = gl.createProgram()!;
    gl.attachShader(p, compiler(gl, gl.VERTEX_SHADER, SOMMET));
    gl.attachShader(p, compiler(gl, gl.FRAGMENT_SHADER, fragment));
    gl.bindAttribLocation(p, 0, 'aPos');
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p) ?? 'link');
    const cache = new Map<string, WebGLUniformLocation | null>();
    return {
      p,
      u: (nom) => {
        if (!cache.has(nom)) cache.set(nom, gl.getUniformLocation(p, nom));
        return cache.get(nom)!;
      },
    };
  }

  private texture() {
    const gl = this.gl;
    const t = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, 1, 1, 0, gl.RGB, gl.UNSIGNED_BYTE, new Uint8Array([0, 0, 0]));
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return t;
  }

  private cibleRendu(l: number, h: number): Cible {
    const gl = this.gl;
    const tex = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D, tex);
    if (this.flottant) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, l, h, 0, gl.RGBA, gl.HALF_FLOAT, null);
    else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, l, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    const fb = gl.createFramebuffer()!;
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
    if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE && this.flottant) {
      // La carte n'écrit pas en flottant : on repasse en 8 bits.
      this.flottant = false;
      gl.deleteFramebuffer(fb);
      gl.deleteTexture(tex);
      return this.cibleRendu(l, h);
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    return { fb, tex, l, h };
  }

  private liberer() {
    const gl = this.gl;
    for (const c of [this.cibleScene, ...this.niveaux]) {
      if (!c) continue;
      gl.deleteFramebuffer(c.fb);
      gl.deleteTexture(c.tex);
    }
    this.cibleScene = null;
    this.niveaux = [];
  }

  /** Les couleurs du thème (fond, encre du grand titre). */
  couleurs(fond: [number, number, number], encre: [number, number, number]) {
    // Le rendu est linéaire : on convertit les couleurs sRGB.
    const lin = (c: [number, number, number]) => c.map((x) => Math.pow(x, 2.2)) as [number, number, number];
    this.fond = lin(fond);
    this.encre = lin(encre).map((x) => x * 1.15) as [number, number, number];
  }

  /** Le grand titre derrière les gouttes (`[]` : aucun). */
  texte(lignes: string[]) {
    this.lignes = lignes;
    this.dessinerTexte();
  }

  private dessinerTexte() {
    const gl = this.gl;
    const c = this.toileTexte;
    const l = Math.max(2, Math.round(this.toile.width));
    const h = Math.max(2, Math.round(this.toile.height));
    c.width = l;
    c.height = h;
    const x = c.getContext('2d')!;
    x.fillStyle = '#000';
    x.fillRect(0, 0, l, h);
    // En paysage, le nom tient sur une seule ligne, haut dans l'écran : le
    // texte du bas de l'ouverture ne passe plus dessus.
    const lignes = h > l ? this.lignes : [this.lignes.join(' ')];
    if (lignes.length) {
      x.fillStyle = '#fff';
      x.textAlign = 'center';
      x.textBaseline = 'middle';
      const portrait = h > l;
      let taille = portrait ? l * 0.3 : h * 0.34;
      const police = (t: number) => `800 ${t}px "Bricolage Grotesque Variable", system-ui, sans-serif`;
      x.font = police(taille);
      const plusLarge = Math.max(...lignes.map((s) => x.measureText(s).width));
      if (plusLarge > l * 0.92) taille *= (l * 0.92) / plusLarge;
      x.font = police(taille);
      x.letterSpacing = `${-taille * 0.05}px`;
      const inter = taille * 0.86;
      const y0 = h * (portrait ? 0.27 : 0.36) - ((lignes.length - 1) * inter) / 2;
      lignes.forEach((s, i) => x.fillText(s, l / 2, y0 + i * inter));
    }
    gl.bindTexture(gl.TEXTURE_2D, this.texTexte);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, c);
  }

  /** Où vont les gouttes. Le mouvement y mène en douceur. */
  viser(e: EtatLiquide) {
    for (let i = 0; i < MAX; i++) {
      const g = e.gouttes[i];
      if (g) this.cible.gouttes[i] = { ...g, c: [...g.c] as [number, number, number] };
      else this.cible.gouttes[i] = { ...this.cible.gouttes[i], c: [...this.cible.gouttes[i].c] as [number, number, number], r: 0 };
    }
    this.cible.lueur = e.lueur;
    this.cible.texte = e.texte;
    if (this.calme) this.courant = structuredClone(this.cible);
  }

  /** Coordonnées du monde (plan z = 0) d'un point de l'écran, de -1 à 1. */
  monde(x: number, y: number) {
    const aspect = this.toile.clientWidth / Math.max(1, this.toile.clientHeight);
    const demi = Math.tan(this.fov) * 4;
    return { x: x * aspect * demi, y: y * demi, aspect };
  }

  redimensionner() {
    // Jusqu'à 1,5 pixel physique par pixel CSS : net sur les écrans denses ;
    // la boucle d'adaptation redescend si l'appareil ne suit pas.
    const dpr = Math.min(devicePixelRatio || 1, 1.5);
    const l = Math.max(2, Math.round(this.toile.clientWidth * dpr * this.echelle));
    const h = Math.max(2, Math.round(this.toile.clientHeight * dpr * this.echelle));
    if (l === this.toile.width && h === this.toile.height && this.cibleScene) return;
    this.toile.width = l;
    this.toile.height = h;
    this.liberer();
    this.cibleScene = this.cibleRendu(l, h);
    let nl = l;
    let nh = h;
    for (let i = 0; i < 4; i++) {
      nl = Math.max(2, Math.round(nl / 2));
      nh = Math.max(2, Math.round(nh / 2));
      this.niveaux.push(this.cibleRendu(nl, nh));
    }
    this.dessinerTexte();
  }

  demarrer() {
    if (this.enMarche) return;
    this.enMarche = true;
    this.dernier = performance.now();
    requestAnimationFrame(this.image);
  }

  arreter() {
    this.enMarche = false;
  }

  /** Le mode film : une image, avec un pas de temps donné. */
  avancer(dt: number) {
    this.filmT += dt;
    this.dessiner(dt, this.filmT * 1000 + this.t0);
  }

  private impaire = false;
  private image = (now: number) => {
    if (!this.enMarche) return;
    requestAnimationFrame(this.image);
    // Sur téléphone, une image sur deux suffit (30 images par seconde) : le
    // liquide bouge lentement, et la batterie dit merci.
    if (this.modeste && (this.impaire = !this.impaire)) return;
    const dt = Math.min(0.05, (now - this.dernier) / 1000);
    this.dernier = now;
    this.dessiner(dt, now);
  };

  private passe(prog: Programme, cible: Cible | null, l: number, h: number) {
    const gl = this.gl;
    gl.useProgram(prog.p);
    gl.bindFramebuffer(gl.FRAMEBUFFER, cible ? cible.fb : null);
    gl.viewport(0, 0, l, h);
  }

  private dessiner(dt: number, now: number) {
    if (!this.cibleScene) this.redimensionner();

    // La résolution suit ce que l'appareil peut tenir.
    this.moyenne = this.moyenne * 0.95 + dt * 1000 * 0.05;
    if (!this.fixe) {
      if (this.moyenne > 21 && this.echelle > (this.modeste ? 0.32 : 0.45)) {
        this.echelle *= 0.8;
        this.moyenne = 16;
        this.redimensionner();
      } else if (this.moyenne < 12 && this.echelle < (this.modeste ? 0.7 : 1)) {
        this.echelle = Math.min(this.modeste ? 0.7 : 1, this.echelle * 1.06);
        this.moyenne = 16;
        this.redimensionner();
      }
    }

    // Un ressort amorti vers la cible.
    const k = this.calme ? 1 : 1 - Math.exp(-dt * 3.2);
    const a = this.courant;
    const b = this.cible;
    for (let i = 0; i < MAX; i++) {
      const g = a.gouttes[i];
      const h = b.gouttes[i];
      g.x += (h.x - g.x) * k;
      g.y += (h.y - g.y) * k;
      g.z += (h.z - g.z) * k;
      g.r += (h.r - g.r) * k;
      for (let j = 0; j < 3; j++) g.c[j] += (h.c[j] - g.c[j]) * k;
    }
    a.lueur += (b.lueur - a.lueur) * k;
    a.texte += (b.texte - a.texte) * k;
    const ks = 1 - Math.exp(-dt * 6);
    this.sourisLisse.x += (this.souris.x - this.sourisLisse.x) * ks;
    this.sourisLisse.y += (this.souris.y - this.sourisLisse.y) * ks;
    this.sourisLisse.actif += (this.souris.actif - this.sourisLisse.actif) * ks;
    this.agite *= Math.exp(-dt * 1.4);

    const gl = this.gl;
    const t = this.calme ? 0 : (now - this.t0) / 1000;
    const S = this.cibleScene!;

    // 1. La scène.
    const sc = this.scene;
    this.passe(sc, S, S.l, S.h);
    const bs = new Float32Array(MAX * 4);
    const cs = new Float32Array(MAX * 3);
    const lin = (c: number[]) => c.map((x) => Math.pow(x, 2.2));
    a.gouttes.forEach((g, i) => {
      // La dernière goutte suit le curseur : le liquide s'étire vers lui.
      if (i === MAX - 1) {
        const m = this.monde(this.sourisLisse.x, this.sourisLisse.y);
        bs.set([m.x, m.y, 0.6, 0.17 * this.sourisLisse.actif * Math.min(1, a.gouttes[0].r * 3)], i * 4);
        cs.set(lin(a.gouttes[0].c), i * 3);
        return;
      }
      bs.set([g.x, g.y, g.z, g.r], i * 4);
      cs.set(lin(g.c), i * 3);
    });
    gl.uniform2f(sc.u('uRes'), S.l, S.h);
    gl.uniform1f(sc.u('uT'), t);
    gl.uniform4fv(sc.u('uB'), bs);
    gl.uniform3fv(sc.u('uC'), cs);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.texEnv);
    gl.uniform1i(sc.u('uEnv'), 0);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, this.texTexte);
    gl.uniform1i(sc.u('uTexte'), 1);
    gl.uniform1f(sc.u('uTexteForce'), a.texte);
    gl.uniform1f(sc.u('uLueur'), a.lueur);
    gl.uniform1f(sc.u('uAgite'), this.calme ? 0 : this.agite);
    gl.uniform1f(sc.u('uTan'), Math.tan(this.fov));
    gl.uniform3fv(sc.u('uFond'), this.fond);
    gl.uniform3fv(sc.u('uEncre'), this.encre);
    gl.drawArrays(gl.TRIANGLES, 0, 3);

    // 2. Le halo : on réduit cinq fois…
    gl.activeTexture(gl.TEXTURE0);
    let source = S;
    this.niveaux.forEach((n, i) => {
      this.passe(this.reduire, n, n.l, n.h);
      gl.bindTexture(gl.TEXTURE_2D, source.tex);
      gl.uniform1i(this.reduire.u('uSource'), 0);
      gl.uniform2f(this.reduire.u('uTexel'), 0.5 / source.l, 0.5 / source.h);
      gl.uniform1f(this.reduire.u('uSeuil'), i === 0 ? (this.flottant ? 1.0 : 0.75) : 0);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      source = n;
    });
    // … puis on remonte en additionnant.
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE);
    for (let i = this.niveaux.length - 1; i > 0; i--) {
      const de = this.niveaux[i];
      const vers = this.niveaux[i - 1];
      this.passe(this.remonter, vers, vers.l, vers.h);
      gl.bindTexture(gl.TEXTURE_2D, de.tex);
      gl.uniform1i(this.remonter.u('uSource'), 0);
      gl.uniform2f(this.remonter.u('uTexel'), 1 / de.l, 1 / de.h);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    gl.disable(gl.BLEND);

    // 3. La finition, à l'écran.
    const fi = this.finition;
    this.passe(fi, null, this.toile.width, this.toile.height);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, S.tex);
    gl.uniform1i(fi.u('uScene'), 0);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, this.niveaux[0].tex);
    gl.uniform1i(fi.u('uHalo'), 1);
    gl.uniform1f(fi.u('uT'), t);
    gl.uniform1f(fi.u('uHaloForce'), 0.55);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
}

/** Une couleur #rrggbb (ou #rgb) en trois nombres de 0 à 1. */
export function rgb(hex: string): [number, number, number] {
  let h = hex.trim().replace('#', '');
  // « #000 » : la forme courte, que le navigateur renvoie parfois.
  if (h.length === 3) h = [...h].map((c) => c + c).join('');
  const v = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
  return (v.every((x) => Number.isFinite(x)) ? v : [0, 0, 0]) as [number, number, number];
}
