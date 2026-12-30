import { chromium } from '/opt/npm-tools/node_modules/playwright/index.mjs'; import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
export const root=process.env.DIST||'/home/claude/labs-film/labs/dist';
const T={'.html':'text/html','.js':'text/javascript','.css':'text/css','.avif':'image/avif','.svg':'image/svg+xml','.json':'application/json','.woff2':'font/woff2','.webp':'image/webp','.png':'image/png'};
export async function ouvrir({W,H,DPR=1,page,mob=W<H,attend}){
 const srv=http.createServer((q,s)=>{let p=path.join(root,decodeURIComponent(q.url.split('?')[0]).replace(/^\/$/,'/index.html'));if(!path.extname(p))p+='.html';if(!fs.existsSync(p)){console.log('404',q.url);s.writeHead(404);return s.end()}const d=fs.readFileSync(p);s.writeHead(200,{'content-type':T[path.extname(p)]||'application/octet-stream','content-length':d.length});s.end(d)}).listen(0);
 const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--enable-webgl','--ignore-gpu-blocklist']});
 const pg=await b.newPage({viewport:{width:W,height:H},hasTouch:mob,isMobile:mob,deviceScaleFactor:DPR});
 pg.on('pageerror',e=>console.log('ERR',e.message));pg.on('console',m=>{if(['error','warning'].includes(m.type())&&!/GPU stall|KHR_par/.test(m.text()))console.log('C',m.text().slice(0,900))});
 await pg.addInitScript(()=>{window.__film=true;window.__anim=(dt)=>{for(const a of document.getAnimations()){if(a.playState==='running')a.pause();try{const e=a.effect.getComputedTiming().endTime;a.currentTime=(a.currentTime||0)+dt*1000;if(e!==Infinity&&a.currentTime>=e)a.finish()}catch{}}}});
 await pg.goto(`http://localhost:${srv.address().port}${page}`);
 if(attend)await pg.waitForFunction(attend,null,{timeout:240000});
 return {pg,fin:async()=>{await b.close();srv.close()}};
}
