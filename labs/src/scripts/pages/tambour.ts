// À propos : la frise en gros plan, à la lampe ; en descendant, ses triangles s'allument un à un, la caméra recule et le soir se lève sur la ville.
import frise from '../../frise-page.json';
import { anime, borne, COUVRE, doux, HASARD, mini, ONDES, part, vivre, vue } from './mini';
const lieu = document.querySelector<HTMLElement>('[data-lieu="tambour"]');
/** Zone du gros plan dans l'image entière, et cadre d'arrivée (marge des passes retirée). */
const Z = { k: [0, 0.285, 0.53, 0.815], m: [0.335, 0.53, 0.61, 0.885] }, RA = { k: 16 / 9, m: 0.6 };
export async function tambour() {
  if (!lieu || !anime()) return; const toile = lieu.querySelector('canvas')!, v = vue(), z = Z[v], ra = RA[v];
  const T = frise[v].slice(0, 27), n = T.length, tri = new Float32Array(27 * 4); T.forEach((q, i) => { const cx = (q[0] + q[2] + q[4]) / 3, cy = (q[1] + q[3] + q[5]) / 3, r = Math.max(...[0, 2, 4].map((k) => Math.hypot((q[k] - cx) * ra, q[k + 1] - cy))); tri.set([cx, cy, r, 0], i * 4); });
  const P = new Float32Array(27 * 6); T.forEach((q, i) => P.set(q, i * 6));
  const m = mini(toile, `uniform sampler2D uSoir,uLampe,uPres;uniform vec4 uCadre,uZone;uniform vec4 uTri[27];uniform float uP3[162];uniform float uJour,uT,uRa,uVac,uN,uCo;${ONDES}${HASARD}
float bord(vec2 p,vec2 a,vec2 b){vec2 d=(b-a)*vec2(uRa,1.),q=(p-a)*vec2(uRa,1.);return (d.x*q.y-d.y*q.x)/length(d);}
void main(){vec2 s=vec2(gl_FragCoord.x,uR.y-gl_FragCoord.y),u=uCadre.xy+s/uR*uCadre.zw;vec3 L=texture2D(uLampe,u).rgb,S=texture2D(uSoir,u).rgb;
  vec2 z=(u-uZone.xy)/(uZone.zw-uZone.xy);vec2 b=smoothstep(vec2(0.),vec2(.05),z)*smoothstep(vec2(1.),vec2(.95),z);if(uZone.x<.001)b.x=smoothstep(1.,.95,z.x);L=mix(L,texture2D(uPres,z).rgb,b.x*b.y);
  vec3 c=mix(L*uVac,S*mix(1.,uVac,.35),uJour);
  // Les triangles gravés prennent feu : une braise au creux, sa lueur sur le bois autour.
  vec3 br=vec3(0.);for(int i=0;i<27;i++){vec4 t=uTri[i];if(t.w<=0.)continue;float d=length((u-t.xy)*vec2(uRa,1.))/t.z;if(d>4.)continue;vec2 A=vec2(uP3[i*6],uP3[i*6+1]),B=vec2(uP3[i*6+2],uP3[i*6+3]),C=vec2(uP3[i*6+4],uP3[i*6+5]);float e1=bord(u,A,B),e2=bord(u,B,C),e3=bord(u,C,A),sg=sign(bord(C,A,B)),q=min(min(e1*sg,e2*sg),e3*sg)/t.z,v=.85+.15*sin(uT*(2.+hz(t.xy)*3.)+hz(t.yx)*9.);
    br+=t.w*v*(smoothstep(-.02,.22,q)*mix(vec3(.72,.22,.03),vec3(1.,.62,.20),smoothstep(.05,.42,q))*(.62+1.5*dot(c,vec3(.5)))+vec3(.50,.16,.03)*exp(-d*1.4)*(.30+dot(c,vec3(.8))));}
  c=1.-(1.-c)*(1.-min(br,1.));float o=ondes(s);c+=vec3(.02,.16,.62)*o*(.10+dot(c,vec3(.55)));
  gl_FragColor=vec4(c+(hz(s+fract(uT)*61.)-.5)*.014,1.);}`); if (!m) return;
  await Promise.all([m.image('uSoir', `/fixe/${v}-tambour.avif`), m.image('uLampe', `/fixe/${v}-lampe-seule.avif`), m.image('uPres', `/fixe/${v}-frise-pres.avif`)]); m.poser({ uRa: ra, uZone: z, uP3: P });
  /** Un cadre [x, y, l, h] de l'image, au rapport de l'écran, contenu dans la zone donnée et centré sur un point. */
  const cadre = (a: number[], cx: number, cy: number) => { const r = innerWidth / innerHeight / ra; let l = a[2] - a[0], h = a[3] - a[1]; if (l / h > r) l = h * r; else h = l / r; return [borne(cx - l / 2, a[0], a[2] - l), borne(cy - h / 2, a[1], a[3] - h), l, h]; };
  const w = vivre(lieu, toile, (e) => { const p = e.p, k = doux(part(p, 0.12, 0.86)), A = cadre(z, v === 'm' ? 0.44 : 0.3, v === 'm' ? 0.66 : 0.5), B = cadre([0.05, 0.05, 0.95, 0.95], v === 'm' ? 0.47 : 0.5, 0.5), la = Math.exp(Math.log(A[2]) * (1 - k) + Math.log(B[2]) * k), q = (la - A[2]) / (B[2] - A[2] || 1), c = A.map((x, i) => x + (B[i] - x) * q);
    const feu = Math.max(part(p, 0, 0.62), e.coup < 2 ? 0.15 : 0); for (let i = 0; i < 27; i++) { const la1 = i < n ? doux((feu * (n + 3) - i) / 2.5 + (i < 5 ? 0.9 : 0)) : 0, coup = i < n && e.coup < 1.6 ? doux(part(e.coup, i * 0.028, i * 0.028 + 0.1)) * (1 - part(e.coup, 0.5 + i * 0.028, 1.4)) : 0; tri[i * 4 + 3] = Math.max(la1 * (1 - 0.55 * k), coup); }
    m.dessiner({ uCadre: c, uTri: tri, uJour: doux(part(p, 0.3, 0.9)), uT: e.t, uVac: 1 + 0.03 * Math.sin(e.t * 1.7) + 0.02 * Math.sin(e.t * 5.3 + 1), uOn: e.onde }); });
  return w;
}
