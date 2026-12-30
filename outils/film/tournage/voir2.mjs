// voir2.mjs LxH PREFIXE "s…" : l'accueil à des instants du film, page entière (textes compris). Q=1 toile nette
import {ouvrir} from './commun.mjs';import fs from 'node:fs';import {execFileSync} from 'node:child_process';
const [D,P,Q]=process.argv.slice(2),[W,H]=D.split('x').map(Number);
const {pg,fin}=await ouvrir({W,H,page:process.env.PAGE||'/fr',attend:()=>!!window.__f||document.documentElement.classList.contains('fixe')});
console.log(await pg.evaluate(()=>document.documentElement.className));const n=[];pg.setDefaultTimeout(60000);
for(const s of Q.split(',').map(Number)){await pg.evaluate(async s=>{await __f.prete(s);for(let i=0;i<4;i++)__f.image(s,.03)},s);await pg.evaluate(()=>document.getAnimations().forEach(a=>{try{a.finish()}catch{}}));await pg.waitForTimeout(40);const f=`/tmp/film/v/${P}${s}.jpg`;await pg.screenshot({path:f,type:'jpeg',quality:88});n.push(f);if(process.env.DIT)console.log(s,JSON.stringify(await pg.evaluate(()=>__f.memoire())))}
await fin();execFileSync('montage',[...n.flatMap(f=>['-label',f.split('/').pop().slice(P.length,-4),f]),'-tile',(process.env.COLS||8)+'x','-geometry',`${process.env.T||250}x+4+4`,'-background','#222','-fill','white','-quality','84',`/tmp/film/${P}planche.jpg`]);
