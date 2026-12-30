// defile.mjs LxH DPR PREFIXE "/fr/vision:0,1,2;…" : pages en temps réel, à n hauteurs d'écran ; erreurs, débordement
import {ouvrir} from './commun_vrai.mjs';import {execFileSync} from 'node:child_process';
const [D,DP,P,Q]=process.argv.slice(2),[W,H]=D.split('x').map(Number),n=[];
for(const l of Q.split(';')){const [u,ys]=l.split(':');const {pg,fin}=await ouvrir({W,H,DPR:+DP,mob:W<600,page:u});await pg.waitForTimeout(+(process.env.A||2500));const u2=u.replace(/\W+/g,'_');
 for(const y of ys.split(',').map(Number)){await pg.evaluate(y=>scrollTo({top:innerHeight*y,behavior:'instant'}),y);await pg.waitForTimeout(+(process.env.B||1600));const f=`/tmp/film/v/${P}${u2}_${y}.jpg`;await pg.screenshot({path:f,type:'jpeg',quality:85,timeout:120000});n.push(f)}
 console.log(u,JSON.stringify(await pg.evaluate(()=>({vit:[...document.querySelectorAll('.vit')].length,deb:document.documentElement.scrollWidth-innerWidth,h1:document.querySelectorAll('h1').length,statut:/Pas encore une soci|Not yet a registered/.test(document.body.innerText)}))));await fin()}
execFileSync('montage',[...n,'-tile',(process.env.C||9)+'x','-geometry',(process.env.T||230)+'x+4+4','-background','#444','-quality','86',`/tmp/film/${P}def.jpg`]);
