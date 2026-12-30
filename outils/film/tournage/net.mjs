// net.mjs PREFIXE DEF "s,…" [LxH] : toile du voyage à une définition donnée, en PNG
import {ouvrir} from './commun.mjs';
const [P,DEF,Q,D='412x892']=process.argv.slice(2),[W,H]=D.split('x').map(Number);
const {pg,fin}=await ouvrir({W,H,DPR:+(process.env.DPR||3.5),page:'/fr'+(process.env.G?'?gamme='+process.env.G:''),attend:()=>!!window.__f});pg.setDefaultTimeout(600000);
for(const s of Q.split(',').map(Number)){const t=Date.now();await pg.evaluate(async([s,d])=>{await __f.prete(s);__f.film.taille(d,true);for(let i=0;i<3;i++)__f.film.image(s,s+20,.5,0,1/48);__f.image(s,.0001)},[s,+DEF]);await pg.evaluate(()=>document.getAnimations().forEach(a=>{try{a.finish()}catch{}}));await pg.screenshot({path:`/tmp/film/v/${P}${s}.png`});console.log(s,Date.now()-t,'ms',JSON.stringify(await pg.evaluate(()=>__f.memoire())))}
await fin();
