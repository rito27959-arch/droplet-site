// Vision : la vallée éteinte se rallume, colline après colline, à mesure qu'on descend. Deux images du voyage, et l'ordre des collines.
import { anime, COUVRE, HASARD, mini, ONDES, part, vivre, vue } from './mini';
const lieu = document.querySelector<HTMLElement>('[data-lieu="collines"]');
export async function collines() {
  if (!lieu || !anime()) return; const toile = lieu.querySelector('canvas')!, v = vue();
  const m = mini(toile, `uniform sampler2D uNuit,uVille,uOrdre;uniform float uP,uT,uRa,uCo;uniform vec2 uPt;${ONDES}${HASARD}${COUVRE}
void main(){vec2 s=vec2(gl_FragCoord.x,uR.y-gl_FragCoord.y),u=couvre(s,uRa,vec2(.5,.42));u=(u-.5)*(.985-.03*uP)+.5+uPt*.006;vec3 a=texture2D(uNuit,u).rgb,b=texture2D(uVille,u).rgb;float o=floor(texture2D(uOrdre,u).r*6.375+.5);
  // Chaque colline a son tour ; dans la colline, les quartiers se suivent, et le front bleu passe avant la lumière.
  float ci=step(5.5,o);if(ci>.5)o=0.;float k=uP*5.6-(o-1.),q=.06+.64*(.5*(.5+.5*sin(u.x*5.+o*1.9))+.32*n1(u*vec2(9.,14.))+.18*n1(u*vec2(38.,60.))),on=o<.5?smoothstep(.2,1.,uP):smoothstep(q,q+.10,k),f=o<.5?0.:exp(-pow((k-q+.05)/.15,2.));
  float lu=dot(b-a,vec3(.33)),vac=1.+.14*sin(uT*(.7+hz(floor(u*vec2(90.,150.)))*2.6)+hz(floor(u*vec2(90.,150.))+3.)*40.);vec3 c=mix(a,a+(b-a)*vac,on);c+=f*(vec3(.012,.11,.42)*(.35+2.*dot(a,vec3(.33)))+vec3(.10,.42,1.)*max(lu,0.)*1.6);
  // La vague découpe le ciel : trois bandes franches, comme au départ du voyage.
  float b3=ondes(s);c=mix(c,vec3(.039,.36,.92),b3*ci*.92);c+=vec3(.01,.10,.40)*b3*(1.-ci)*(.12+dot(c,vec3(.6)));
  gl_FragColor=vec4(c+(hz(s+fract(uT)*61.)-.5)*.014,1.);}`); if (!m) return;
  const [[l, h]] = await Promise.all([m.image('uNuit', `/fixe/${v}-nuit.avif`), m.image('uVille', `/fixe/${v}-ville.avif`), m.image('uOrdre', `/fixe/${v}-ordre.webp`, { exact: true })]);
  let rang = 0; const w = vivre(lieu, toile, (e) => { const p = 0.02 + e.p * 0.98, r = Math.floor(p * 5.6); if (r > rang && r <= 5) w?.frapper(innerWidth * (v === 'm' ? 0.55 : 0.52), innerHeight * (v === 'm' ? 0.6 : 0.66), 0.7); rang = r; m.dessiner({ uP: p, uT: e.t, uRa: l / h, uOn: e.onde, uCo: e.coup, uPt: [part(e.px, -1, 1) - 0.5, part(e.py, -1, 1) - 0.5] }); });
  return w;
}
