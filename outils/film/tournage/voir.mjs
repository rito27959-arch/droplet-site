// voir.mjs M|K PREFIXE "s1,s2" [largeur] : photographie des instants ; planche si COLS.
import {ouvrir} from './commun.mjs';import fs from 'node:fs';
const [V,P,Q,L]=process.argv.slice(2),M=V==='M',W=+(L||(M?360:800)),H=Math.round(M?W*16/9:W*9/16);
const {pg,fin}=await ouvrir({W,H,page:'/fr/essai-film',attend:()=>!!window.__f||document.documentElement.classList.contains('fixe')});
console.log(await pg.evaluate(()=>[document.documentElement.className,JSON.stringify(window.__f?.film.info.memory)]));
const l=Q.includes(':')?(()=>{const [a,b,c]=Q.split(':').map(Number),r=[];for(let x=a;x<=b+1e-6;x+=c)r.push(+x.toFixed(3));return r})():Q.split(',').map(Number);fs.mkdirSync('/tmp/film/v',{recursive:true});const n=[];
for(const s of l){const t0=Date.now();const u=await pg.evaluate(s=>{__f.image(s);const c=document.querySelector('#film');const u=c.toDataURL('image/jpeg',.9);return [u,JSON.stringify(__f.film.etat())]},s);const f=`/tmp/film/v/${P}${s}.jpg`;fs.writeFileSync(f,Buffer.from(u[0].split(',')[1],'base64'));n.push(f);if(process.env.DIT)console.log(s,Date.now()-t0,u[1])}
await fin();const {execFileSync}=await import('node:child_process');execFileSync('montage',[...n.flatMap(f=>['-label',f.split('/').pop().slice(P.length,-4),f]),'-tile',(process.env.COLS||8)+'x','-geometry',`${process.env.T||(M?230:440)}x+4+4`,'-background','#222','-fill','white','-quality','86',`/tmp/film/${P}planche.jpg`]);
