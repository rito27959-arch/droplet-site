// Innovation : on descend dans le tambour. Le vrai intérieur du voyage, calculé en direct : le message court devant, le défilement nous fait avancer.
import { BOIS_F } from '../film/shaders';
import { anime, borne, doux, mini, part, vivre, vue } from './mini';
const lieu = document.querySelector<HTMLElement>('[data-lieu="bois"]');
/** La lampe et l'ampoule de la véranda, dans le repère du tambour (d'après scene.json). */
const AMP = [0.2405, 0.9065, -0.5689], LAM = [-0.7334, 0.0513, 0.2961], TOUR = [0.96891, 0.11615, 0.21844, 0, 0.88295, -0.46947, -0.2474, 0.45488, 0.8555];
type C = { p: number[]; d: [number, number]; r: number; c: number };
const cles: Record<'m' | 'k', C[]> = { m: [{ p: [-0.30, -0.01, 0.028], d: [75, 4], r: -23, c: 71 }, { p: [-0.16, -0.035, 0.033], d: [76, 7], r: -25, c: 73 }, { p: [-0.015, -0.03, 0.04], d: [74, 9], r: -23, c: 73 }, { p: [0.11, -0.012, 0.036], d: [66, 15], r: -16, c: 68 }], k: [{ p: [-0.31, 0, 0.02], d: [74, 1], r: -23, c: 53 }, { p: [-0.165, -0.03, 0.03], d: [77, 5], r: -25, c: 56 }, { p: [-0.015, -0.025, 0.037], d: [75, 7], r: -23, c: 56 }, { p: [0.10, -0.012, 0.034], d: [66, 11], r: -15, c: 52 }] };
export async function bois() {
  if (!lieu || !anime()) return; const toile = lieu.querySelector('canvas')!, v = vue(), K = cles[v];
  const AGX = 'vec3 ton(vec3 x){x*=1.55;mat3 M=mat3(.842479,.0423283,.0423757,.0784336,.878468,.0784336,.0792237,.0791661,.879142),Mi=mat3(1.19687900512017,-.0528968517574562,-.0529716355144438,-.0980208811401368,1.15190312990417,-.0980434501171241,-.0990297440797205,-.0989611768448433,1.15107367264116);x=max(M*x,vec3(1e-10));x=(clamp(log2(x),-12.47393,4.026069)+12.47393)/16.5;vec3 x2=x*x,x4=x2*x2;vec3 y=clamp(15.5*x4*x2-40.14*x4*x+31.96*x4-6.868*x2*x+.4298*x2+.1191*x-.00232,0.,1.);float l=dot(y,vec3(.2126,.7152,.0722));y=pow(y,vec3(1.02));l=pow(l,1.02);y=l+1.12*(y-l);return clamp(Mi*y,0.,1.);}';
  const frag = BOIS_F.replace(/precision highp float;/, '').replace('uniform highp sampler2D uZ;', 'uniform sampler2D uZ;').replace('uniform vec2 uR,uNF;', 'uniform vec2 uR,uNF;' + AGX).replace(/gl_FragColor=vec4\(col,dist\);\}\s*$/, 'vec2 f=uv-.5;col*=1.-.55*(f.x*f.x*1.1+f.y*f.y);gl_FragColor=vec4(ton(max(col,0.))+(hz(gl_FragCoord.xy+fract(uT)*61.)-.5)*.02,1.);}');
  const m = mini(toile, frag); if (!m) return; m.tex('uW', null); m.tex('uZ', null); await Promise.all([m.image('uBois', '/film/bois-page.avif', { tour: true }), m.image('uRelief', '/film/relief-page.avif', { tour: true })]);
  m.poser({ uAmp: AMP, uAmpC: [5.4, 3.24, 1.566], uLam: LAM, uLamC: [0.5, 0.25, 0.0875], uCielC: [0.1054, 0.0816, 0.0748], uNF: [0.006, 500], uFente: 0.0085, uActif: 1, uDeh: [0.36, 0.31, 0.54, 1], uLoin: 400, uChoc: 0, uPoudre: 0.085 });
  const pose = (x: number) => { const i = Math.min(K.length - 2, Math.floor(x)), k = doux(x - i), a = K[i], b = K[i + 1], f = (p: number, q: number) => p + (q - p) * k; return { p: a.p.map((q, j) => f(q, b.p[j])), d: [f(a.d[0], b.d[0]), f(a.d[1], b.d[1])], r: f(a.r, b.r), c: f(a.c, b.c) }; }, R = Math.PI / 180;
  const w = vivre(lieu, toile, (e) => { const q = pose(borne(e.p) * (K.length - 1) * 0.999), A = innerWidth / innerHeight, ref = v === 'm' ? 0.5625 : 16 / 9, th = Math.tan((q.c * R) / 2) * (v === 'k' && A > ref ? ref / A : 1), y = -(q.d[0] + e.px * 1.2) * R, x = (q.d[1] - e.py * 0.8 + 0.15 * Math.sin(e.t * 0.4)) * R, z = q.r * R;
    // Lacet, site, roulis : la même caméra que le voyage. Colonnes : droite, haut, arrière.
    const cy = Math.cos(y), sy = Math.sin(y), cx = Math.cos(x), sx = Math.sin(x), cz = Math.cos(z), sz = Math.sin(z), n = [cy * cz + sy * sx * sz, cx * sz, -sy * cz + cy * sx * sz, -cy * sz + sy * sx * cz, cx * cz, sy * sz + cy * sx * cz, sy * cx, -sx, cy * cx], rot = [0, 1, 2].flatMap((c) => [0, 1, 2].map((l) => TOUR[l] * n[c * 3] + TOUR[l + 3] * n[c * 3 + 1] + TOUR[l + 6] * n[c * 3 + 2])); // Puis dans le repère du tambour, posé de travers sur ses cales.
    // Le message : il part de derrière nous à chaque coup, et court avec le défilement.
    const c = e.coup, sp = (e.p * 3.2) % 1, auto = doux(part(sp, 0.02, 0.12)) * (1 - doux(part(sp, 0.62, 0.92))) * (e.p > 0.01 && e.p < 0.97 ? 1 : 0), f = c < 0.62 ? 0.75 * doux(c / 0.05) * (1 - doux((c - 0.36) / 0.24)) : auto * 0.6, mx = c < 0.62 ? -0.5 + c * 1.9 : q.p[0] - 0.12 + sp * 0.72;
    m.dessiner({ uProjInv: [A * th, 0, 0, 0, 0, th, 0, 0, 0, 0, 0, 0, 0, 0, -1, 1], uRotL: rot, uO: q.p, uMsg: [mx, 0, 0], uMsgF: f, uT: e.t % 97, uPix: (2 * th) / toile.height }); }, { lourd: true });
  return w;
}
