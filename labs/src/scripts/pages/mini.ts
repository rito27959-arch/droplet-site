// Le noyau des pages : un seul triangle, un shader, des images. Pas de bibliothèque : 3 Ko.
import { reglette } from '../film/gamme';

export const borne = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x)), doux = (x: number) => { x = borne(x); return x * x * (3 - 2 * x); }, part = (x: number, a: number, b: number) => borne((x - a) / (b - a));
export const anime = () => document.documentElement.classList.contains('anime');
/** « m » en hauteur, « k » en largeur : la même règle que les images de la page. */
export const vue = () => (innerWidth < innerHeight * 0.85 ? 'm' : 'k');

type V = number | number[] | Float32Array;
export function mini(toile: HTMLCanvasElement, frag: string) {
  const gl = toile.getContext('webgl2', { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: 'high-performance' }); if (!gl) return null;
  const sh = (t: number, s: string) => { const o = gl.createShader(t)!; gl.shaderSource(o, '#version 300 es\n' + s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(o) ?? 'shader'); return o; };
  const p = gl.createProgram()!; gl.attachShader(p, sh(gl.VERTEX_SHADER, 'void main(){vec2 q=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(q*2.-1.,0.,1.);}'));
  gl.attachShader(p, sh(gl.FRAGMENT_SHADER, 'precision highp float;precision highp sampler2D;\n#define texture2D texture\n#define gl_FragColor sortie\nout vec4 sortie;\n' + frag)); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error('programme'); gl.useProgram(p); gl.bindVertexArray(gl.createVertexArray());
  const U: Record<string, [WebGLUniformLocation, number]> = {}; for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const a = gl.getActiveUniform(p, i)!; U[a.name.replace('[0]', '')] = [gl.getUniformLocation(p, a.name)!, a.type]; } let n = 0;
  const poser = (u: Record<string, V>) => { for (const k in u) { const l = U[k]; if (!l) continue; const v = u[k]; if (typeof v === 'number') gl.uniform1f(l[0], v); else if (l[1] === gl.FLOAT_VEC2) gl.uniform2fv(l[0], v); else if (l[1] === gl.FLOAT_VEC3) gl.uniform3fv(l[0], v); else if (l[1] === gl.FLOAT_VEC4) gl.uniform4fv(l[0], v); else if (l[1] === gl.FLOAT_MAT3) gl.uniformMatrix3fv(l[0], false, v); else if (l[1] === gl.FLOAT_MAT4) gl.uniformMatrix4fv(l[0], false, v); else gl.uniform1fv(l[0], v); } };
  return {
    gl, poser,
    /** Une image : adresse, puis lecture exacte (masque) ou lissée. */
    async image(nom: string, u: string, o: { exact?: boolean; tour?: boolean; larg?: number } = {}) { const b = await fetch(u).then((r) => { if (!r.ok) throw new Error(u); return r.blob(); }), m = await createImageBitmap(b, { colorSpaceConversion: 'none', premultiplyAlpha: 'none', ...(o.larg ? { resizeWidth: o.larg, resizeQuality: 'high' as const } : {}) }); this.tex(nom, m, o); const t: [number, number] = [m.width, m.height]; m.close(); return t; },
    tex(nom: string, m: TexImageSource | null, o: { exact?: boolean; tour?: boolean } = {}) { const i = n++; gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE); if (m) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, m); else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([255, 255, 255, 255]));
      const f = o.exact || !m ? gl.NEAREST : gl.LINEAR; gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, f); if (m && !o.exact) gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, m && !o.exact ? gl.LINEAR_MIPMAP_LINEAR : f); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, o.tour ? gl.REPEAT : gl.CLAMP_TO_EDGE); if (U[nom]) gl.uniform1i(U[nom][0], i); },
    dessiner(u: Record<string, V>) { gl.viewport(0, 0, toile.width, toile.height); poser({ uR: [toile.width, toile.height], ...u }); gl.drawArrays(gl.TRIANGLES, 0, 3); },
  };
}

/** Trois bandes bleues nées d'un coup : la vague du voyage. Repère : pixels de la toile, y vers le bas. uOn : place, âge (0 à 1), force. */
export const ONDES = 'uniform vec4 uOn;uniform vec2 uR;float ondes(vec2 p){if(uOn.w<=0.||uOn.z>=1.)return 0.;float U=uR.y/720.,r=length(uR)*.86*(1.-pow(1.-uOn.z,1.9)),x=r-distance(p,uOn.xy),t=max(78.*U*uOn.w*pow(1.-uOn.z,.9),1.5),a=1.1;float b=smoothstep(-a,a,x)*smoothstep(-a,a,t-x);b=max(b,smoothstep(-a,a,x-t*1.4)*smoothstep(-a,a,t*1.95-x));b=max(b,smoothstep(-a,a,x-t*2.35)*smoothstep(-a,a,t*2.55-x));return b*smoothstep(1.,.8,uOn.z);}';
export const HASARD = 'float hz(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}float n1(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hz(i),hz(i+vec2(1.,0.)),f.x),mix(hz(i+vec2(0.,1.)),hz(i+vec2(1.,1.)),f.x),f.y);}';
/** object-fit: cover, avec un point d'ancrage. s : pixels depuis le haut à gauche. */
export const COUVRE = 'vec2 couvre(vec2 s,float ra,vec2 an){float r=uR.x/uR.y;vec2 k=r>ra?vec2(1.,ra/r):vec2(r/ra,1.);return (s/uR-an)*k+an;}';

export type Etat = { /** Course dans la scène, de 0 à 1, adoucie. */ p: number; t: number; dt: number; onde: number[]; /** Secondes depuis le dernier coup. */ coup: number; px: number; py: number };
/** Fait vivre une scène : seulement à l'écran, à la définition que l'appareil tient. ordre : appelé à chaque image. */
export function vivre(lieu: HTMLElement, toile: HTMLCanvasElement, dessiner: (e: Etat) => void, o: { lourd?: boolean; centre?: [number, number] } = {}) {
  const haut = ((navigator as { deviceMemory?: number }).deviceMemory ?? 6) >= 8, l = innerWidth, h = innerHeight, max = Math.min(devicePixelRatio || 1, 3.5, Math.sqrt((haut ? 4.8e6 : 2.4e6) / (l * h))), g = reglette(o.lourd ? Math.min(max, 1.75) : max, max, Math.min(max, 1.25), 15); let ici = false, avant = 0, p = -1, passe = false; const e: Etat = { p: 0, t: 0, dt: 0, onde: [0, 0, 1, 0], coup: 9, px: 0, py: 0 };
  const taille = () => { const L = Math.round(toile.clientWidth * g.d), H = Math.round(toile.clientHeight * g.d); if (L !== toile.width || H !== toile.height) { toile.width = L; toile.height = H; } }, voulu = () => borne((scrollY - lieu.offsetTop) / Math.max(1, lieu.offsetHeight - innerHeight));
  function pas(q: number) {
    if (!ici) return; requestAnimationFrame(pas); passe = !passe; const calme = Math.abs(voulu() - e.p) < 0.0004 && e.coup > 2.2; if (calme && passe) return; // Rien ne bouge que la flamme : une image sur deux suffit.
    const dt = Math.min(0.1, avant ? (q - avant) / 1000 : 0.016), v = voulu(); avant = q; if (p < 0) e.p = v; p = v; e.p += (v - e.p) * (1 - Math.exp(-dt * 9)); if (Math.abs(v - e.p) < 0.0003) e.p = v; e.t += dt; e.dt = dt; e.coup += dt; if (e.onde[3]) { e.onde[2] += dt / 1.9; if (e.onde[2] >= 1) e.onde[3] = 0; }
    taille(); const t0 = performance.now(); dessiner(e); if (o.lourd) { const gl = toile.getContext('webgl2')!, s = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0); gl.flush(); if (s && !attend) { attend = true; const voir = () => { if (gl.clientWaitSync(s, 0, 0) === gl.TIMEOUT_EXPIRED && performance.now() - t0 < 300) { setTimeout(voir, 1); return; } gl.deleteSync(s); attend = false; g.noter(performance.now() - t0, performance.now()); }; setTimeout(voir, 1); } else if (s) gl.deleteSync(s); }
  }
  let attend = false; new IntersectionObserver((x) => { const a = ici; ici = x[x.length - 1].isIntersecting && !document.hidden; if (ici && !a) { avant = 0; requestAnimationFrame(pas); } }).observe(lieu); document.addEventListener('visibilitychange', () => { if (document.hidden) ici = false; else { const r = lieu.getBoundingClientRect(); if (r.bottom > 0 && r.top < innerHeight && !ici) { ici = true; avant = 0; requestAnimationFrame(pas); } } });
  addEventListener('pointermove', (q) => { e.px = (q.clientX / innerWidth) * 2 - 1; e.py = (q.clientY / innerHeight) * 2 - 1; }, { passive: true });
  /** Un coup : la vague part d'un point de l'écran. */
  const frapper = (x: number, y: number, force = 0.95) => { if (e.coup < 0.45) return; const r = toile.getBoundingClientRect(); e.onde = [(x - r.left) * (toile.width / r.width), (y - r.top) * (toile.height / r.height), 0, force]; e.coup = 0; };
  taille(); dessiner(e); lieu.classList.add('vit'); toile.addEventListener('webglcontextlost', () => lieu.classList.remove('vit')); return { frapper, e };
}
