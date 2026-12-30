// controle.mjs : l'accueil en temps réel, trois tailles, trois gammes ; erreurs, débordement, repli
import {ouvrir} from './commun_vrai.mjs';
for(const [W,H,D,g] of [[412,892,3.5,'haut'],[390,844,3,'moyen'],[360,640,2,'leger'],[1440,900,1,'haut']]){const {pg,fin}=await ouvrir({W,H,DPR:D,page:`/fr?mesure&gamme=${g}`});await pg.waitForFunction(()=>document.documentElement.classList.contains('posee'),null,{timeout:200000});let max=0;
 for(const e of [1.5,3.2,5.6,8,10.1,12.9,14.9,17,19,20.7,23.4,26.1]){await pg.evaluate(e=>scrollTo(0,innerHeight*e),e);await pg.waitForTimeout(4500);const t=await pg.evaluate(()=>document.querySelector('pre').textContent);max=Math.max(max,+t.match(/mémoire (\d+)/)[1])}
 await pg.waitForTimeout(6000);console.log(W,H,g,'| mémoire max',max,'|',await pg.evaluate(()=>document.querySelector('pre').textContent.replace(/\n/g,' ; ')+' | '+document.documentElement.className+' | débord '+(document.documentElement.scrollWidth-innerWidth)));await fin()}
