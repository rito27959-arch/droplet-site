// ============================================================================
// LA GOUTTE — un liquide calculé en direct, pixel par pixel, sur la carte
// graphique (rendu par lancer de rayons dans un champ de distances).
//
// Jusqu'à six gouttes qui fusionnent comme du mercure (union douce), une
// surface qui frémit, la lumière d'un studio rendu dans Blender qui s'y
// reflète, et derrière elles un plan : le grand titre, vu droit, ou tordu et
// décomposé en couleurs à travers le liquide (trois indices de réfraction,
// un par couleur). Le bord se pare d'un film irisé, comme une bulle.
//
// Aucune bibliothèque : WebGL 2, un triangle plein écran, un programme.
// La résolution interne s'adapte au téléphone (on mesure le temps de chaque
// image) ; tout s'arrête si l'onglet est caché ou si l'on demande moins
// d'animations.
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
void main() { gl_Position = vec4(aPos, 0.0, 1.0); }`;

const FRAGMENT = `#version 300 es
precision highp float;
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
uniform vec2 uSouris;
uniform float uTan;
uniform vec3 uFond;
uniform vec3 uEncre;

const float CAM = 4.0;
const float PLAN = -1.8;

float smin(float a, float b, float k) {
  float h = clamp(0.5 + 0.5 * (b - a) / k, 0.0, 1.0);
  return mix(b, a, h) - k * h * (1.0 - h);
}

float frisson(vec3 p) {
  return sin(p.x * 3.1 + uT * 0.9) * sin(p.y * 2.7 - uT * 0.7) * sin(p.z * 3.3 + uT * 0.8)
       + 0.5 * sin(p.x * 7.3 - uT * 1.3) * sin(p.y * 6.1 + uT * 1.1);
}

float carte(vec3 p) {
  float d = 1e3;
  for (int i = 0; i < ${MAX}; i++) {
    if (uB[i].w < 0.003) continue;
    d = smin(d, length(p - uB[i].xyz) - uB[i].w, 0.42);
  }
  return d + frisson(p) * (0.011 + uAgite * 0.045);
}

vec3 teinte(vec3 p) {
  vec3 c = vec3(0.0);
  float s = 0.0;
  for (int i = 0; i < ${MAX}; i++) {
    if (uB[i].w < 0.003) continue;
    float w = exp(-5.0 * max(0.0, length(p - uB[i].xyz) - uB[i].w * 0.6));
    c += uC[i] * w;
    s += w;
  }
  return s > 0.0 ? c / s : vec3(1.0);
}

vec3 normale(vec3 p) {
  const vec2 e = vec2(0.0018, -0.0018);
  return normalize(e.xyy * carte(p + e.xyy) + e.yyx * carte(p + e.yyx) + e.yxy * carte(p + e.yxy) + e.xxx * carte(p + e.xxx));
}

vec3 studio(vec3 d) {
  vec2 uv = vec2(atan(d.z, d.x) * 0.15915 + 0.5, 0.5 - asin(clamp(d.y, -1.0, 1.0)) * 0.31831);
  vec3 c = texture(uEnv, uv).rgb;
  return c * (0.35 + c * 1.25);
}

// Le fond : une nuit à peine éclairée, et le grand titre.
vec3 plan(vec3 ro, vec3 rd) {
  if (rd.z > -0.0001) return uFond;
  float t = (PLAN - ro.z) / rd.z;
  vec3 p = ro + rd * t;
  float demi = (CAM - PLAN) * uTan;
  float aspect = uRes.x / uRes.y;
  vec2 uv = vec2(p.x / (demi * aspect), p.y / demi) * 0.5 + 0.5;
  vec3 c = uFond + vec3(0.012, 0.02, 0.035) * smoothstep(1.1, 0.0, length((uv - vec2(0.5, 0.62)) * vec2(aspect, 1.0)));
  if (uv.x > 0.0 && uv.x < 1.0 && uv.y > 0.0 && uv.y < 1.0) {
    float a = texture(uTexte, vec2(uv.x, 1.0 - uv.y)).r * uTexteForce;
    c = mix(c, uEncre, a);
  }
  return c;
}

void main() {
  vec2 q = (gl_FragCoord.xy / uRes) * 2.0 - 1.0;
  float aspect = uRes.x / uRes.y;
  vec3 ro = vec3(0.0, 0.0, CAM);
  vec3 rd = normalize(vec3(q.x * aspect * uTan, q.y * uTan, -1.0));

  float t = 0.0;
  bool touche = false;
  for (int i = 0; i < 80; i++) {
    vec3 p = ro + rd * t;
    float d = carte(p);
    if (d < 0.0015) { touche = true; break; }
    t += d * 0.85;
    if (t > 7.5) break;
  }

  vec3 col;
  if (!touche) {
    col = plan(ro, rd);
  } else {
    vec3 p = ro + rd * t;
    vec3 n = normale(p);
    vec3 tc = teinte(p);
    float vue = max(dot(-rd, n), 0.0);
    float f = pow(1.0 - vue, 3.0);
    float fr = 0.03 + 0.97 * f;
    // La réfraction, décomposée : le titre se dédouble en rouge, vert, bleu.
    vec3 refr = vec3(
      plan(p, refract(rd, n, 1.0 / 1.325)).r,
      plan(p, refract(rd, n, 1.0 / 1.34)).g,
      plan(p, refract(rd, n, 1.0 / 1.356)).b
    );
    refr += studio(refract(rd, n, 1.0 / 1.33)) * 0.22;
    vec3 refl = studio(reflect(rd, n));
    // Le film irisé du bord, comme sur une bulle de savon.
    vec3 iris = 0.5 + 0.5 * cos(6.2831 * (f * 1.4 + uT * 0.025 + vec3(0.0, 0.33, 0.67)));
    // La lumière intérieure, dans la couleur de chaque projet.
    vec3 coeur = tc * (0.06 + uLueur * 0.55 * pow(vue, 1.6));
    // Le liseré : un bord net et lumineux, comme une goutte posée sur du verre.
    float lisere = smoothstep(0.55, 1.0, 1.0 - vue) * 0.35;
    col = refr * mix(vec3(1.0), tc * 1.15, 0.4) * (1.0 - fr * 0.5) + refl * (fr * 0.85) + iris * f * 0.2 + coeur
        + mix(vec3(0.75, 0.9, 1.0), tc, 0.5) * lisere;
  }

  // Vignettage et grain : la profondeur d'une photographie.
  col *= 1.0 - 0.32 * dot(q * 0.72, q * 0.72);
  float g = fract(sin(dot(gl_FragCoord.xy + fract(uT) * 91.0, vec2(12.9898, 78.233))) * 43758.5453);
  col += (g - 0.5) * 0.028;
  sortie = vec4(pow(max(col, 0.0), vec3(0.95)), 1.0);
}`;

function compiler(gl: WebGL2RenderingContext, type: number, src: string) {
  const s = gl.createShader(type)!;
  gl.shaderSource(s, src);
  gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) ?? 'shader');
  return s;
}

export class Liquide {
  private gl: WebGL2RenderingContext;
  private prog: WebGLProgram;
  private u: Record<string, WebGLUniformLocation | null> = {};
  private texTexte: WebGLTexture;
  private texEnv: WebGLTexture;
  private toileTexte = document.createElement('canvas');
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
  readonly fov = 0.42;

  constructor(private toile: HTMLCanvasElement, env: string) {
    const gl = toile.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance' });
    if (!gl) throw new Error('webgl2');
    this.gl = gl;
    const p = gl.createProgram()!;
    gl.attachShader(p, compiler(gl, gl.VERTEX_SHADER, SOMMET));
    gl.attachShader(p, compiler(gl, gl.FRAGMENT_SHADER, FRAGMENT));
    gl.bindAttribLocation(p, 0, 'aPos');
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p) ?? 'link');
    this.prog = p;
    gl.useProgram(p);
    for (const n of ['uRes', 'uT', 'uB', 'uC', 'uEnv', 'uTexte', 'uTexteForce', 'uLueur', 'uAgite', 'uSouris', 'uTan', 'uFond', 'uEncre']) {
      this.u[n] = gl.getUniformLocation(p, n);
    }
    // Un triangle qui couvre tout l'écran.
    const vb = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, vb);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

    this.texTexte = this.texture(1);
    this.texEnv = this.texture(0);
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => {
      gl.activeTexture(gl.TEXTURE0);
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
    const modeste = matchMedia('(max-width: 760px)').matches || (navigator.hardwareConcurrency ?? 8) <= 4;
    this.echelle = modeste ? 0.5 : 0.75;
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
    document.documentElement.addEventListener('pointerleave', () => (this.souris.actif = 0));
    document.addEventListener('visibilitychange', () => (document.hidden ? this.arreter() : this.demarrer()));
  }

  private texture(unite: number) {
    const gl = this.gl;
    const t = gl.createTexture()!;
    gl.activeTexture(gl.TEXTURE0 + unite);
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, 1, 1, 0, gl.RGB, gl.UNSIGNED_BYTE, new Uint8Array([0, 0, 0]));
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return t;
  }

  /** Les couleurs du thème (fond, encre du grand titre). */
  couleurs(fond: [number, number, number], encre: [number, number, number]) {
    this.fond = fond;
    this.encre = encre;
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
    if (this.lignes.length) {
      x.fillStyle = '#fff';
      x.textAlign = 'center';
      x.textBaseline = 'middle';
      const portrait = h > l;
      let taille = portrait ? l * 0.3 : h * 0.3;
      const police = (t: number) => `800 ${t}px "Bricolage Grotesque Variable", system-ui, sans-serif`;
      x.font = police(taille);
      const plusLarge = Math.max(...this.lignes.map((s) => x.measureText(s).width));
      if (plusLarge > l * 0.92) taille *= (l * 0.92) / plusLarge;
      x.font = police(taille);
      x.letterSpacing = `${-taille * 0.05}px`;
      const inter = taille * 0.86;
      const y0 = h * (portrait ? 0.27 : 0.4) - ((this.lignes.length - 1) * inter) / 2;
      this.lignes.forEach((s, i) => x.fillText(s, l / 2, y0 + i * inter));
    }
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, this.texTexte);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, c);
  }

  /** Où vont les gouttes. Le mouvement y mène en douceur. */
  viser(e: EtatLiquide) {
    for (let i = 0; i < MAX; i++) {
      const g = e.gouttes[i];
      if (g) this.cible.gouttes[i] = { ...g, c: [...g.c] as [number, number, number] };
      else this.cible.gouttes[i] = { ...this.cible.gouttes[i], r: 0 };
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
    const dpr = Math.min(devicePixelRatio || 1, 2);
    const l = Math.round(this.toile.clientWidth * dpr * this.echelle);
    const h = Math.round(this.toile.clientHeight * dpr * this.echelle);
    if (l === this.toile.width && h === this.toile.height) return;
    this.toile.width = Math.max(2, l);
    this.toile.height = Math.max(2, h);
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
  private filmT = 0;
  avancer(dt: number) {
    this.filmT += dt;
    this.dessiner(dt, this.filmT * 1000 + this.t0);
  }

  private image = (now: number) => {
    if (!this.enMarche) return;
    requestAnimationFrame(this.image);
    const dt = Math.min(0.05, (now - this.dernier) / 1000);
    this.dernier = now;
    this.dessiner(dt, now);
  };

  private dessiner(dt: number, now: number) {

    // La résolution suit ce que l'appareil peut tenir.
    this.moyenne = this.moyenne * 0.95 + dt * 1000 * 0.05;
    if (this.fixe) {
      // Qualité imposée : on ne touche à rien.
    } else if (this.moyenne > 26 && this.echelle > 0.34) {
      this.echelle *= 0.85;
      this.moyenne = 16;
      this.redimensionner();
    } else if (this.moyenne < 11 && this.echelle < 0.9) {
      this.echelle = Math.min(0.9, this.echelle * 1.08);
      this.moyenne = 16;
      this.redimensionner();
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
    this.agite *= Math.exp(-dt * 1.6);

    const gl = this.gl;
    gl.viewport(0, 0, this.toile.width, this.toile.height);
    const t = this.calme ? 0 : (now - this.t0) / 1000;
    gl.uniform2f(this.u.uRes, this.toile.width, this.toile.height);
    gl.uniform1f(this.u.uT, t);
    const bs = new Float32Array(MAX * 4);
    const cs = new Float32Array(MAX * 3);
    a.gouttes.forEach((g, i) => {
      // La dernière goutte suit le curseur : le liquide s'étire vers lui.
      if (i === MAX - 1) {
        const m = this.monde(this.sourisLisse.x, this.sourisLisse.y);
        bs.set([m.x, m.y, 0.6, 0.16 * this.sourisLisse.actif * Math.min(1, a.gouttes[0].r * 3)], i * 4);
        cs.set(a.gouttes[0].c, i * 3);
        return;
      }
      bs.set([g.x, g.y, g.z, g.r], i * 4);
      cs.set(g.c, i * 3);
    });
    gl.uniform4fv(this.u.uB, bs);
    gl.uniform3fv(this.u.uC, cs);
    gl.uniform1i(this.u.uEnv, 0);
    gl.uniform1i(this.u.uTexte, 1);
    gl.uniform1f(this.u.uTexteForce, a.texte);
    gl.uniform1f(this.u.uLueur, a.lueur);
    gl.uniform1f(this.u.uAgite, this.calme ? 0 : this.agite);
    gl.uniform2f(this.u.uSouris, this.sourisLisse.x, this.sourisLisse.y);
    gl.uniform1f(this.u.uTan, Math.tan(this.fov));
    gl.uniform3fv(this.u.uFond, this.fond);
    gl.uniform3fv(this.u.uEncre, this.encre);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
}

/** Une couleur #rrggbb en trois nombres de 0 à 1. */
export function rgb(hex: string): [number, number, number] {
  let h = hex.trim().replace('#', '');
  // « #000 » : la forme courte, que le navigateur renvoie parfois.
  if (h.length === 3) h = [...h].map((c) => c + c).join('');
  const v = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
  return (v.every((x) => Number.isFinite(x)) ? v : [0, 0, 0]) as [number, number, number];
}
