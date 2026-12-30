import {ouvrir} from './commun_vrai.mjs';
const [D,DP,u,ys,P]=process.argv.slice(2),[W,H]=D.split('x').map(Number);const {pg,fin}=await ouvrir({W,H,DPR:+DP,mob:W<600,page:u});await pg.waitForTimeout(+(process.env.A||900));
for(const y of ys.split(',').map(Number)){await pg.evaluate(y=>scrollTo({top:innerHeight*y,behavior:'instant'}),y);await pg.waitForTimeout(+(process.env.B||1200));await pg.screenshot({path:`/tmp/film/v/${P}${y}.png`,timeout:120000})}await fin();
