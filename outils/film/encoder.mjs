// encoder.mjs PNG_DIR SORTIE : PNG -> AVIF 4:4:4 (lumières), WebP sans perte (masques).
import fs from 'node:fs'; import { createRequire } from 'node:module';
const sharp = createRequire('/home/claude/labs-film/labs/package.json')('sharp'), [D, O] = process.argv.slice(2); let t = 0;
const Q = { ciel: 62, maison: 66, lampe: 66, lampeb: 56, alpha: 60, ville: 68, feux: 62 };
for (const f of fs.readdirSync(D).filter((x) => /^[km]-.*\.png$/.test(x))) { const n = f.slice(0, -4), p = n.split('-').slice(1).join('-'), s = sharp(`${D}/${f}`), m = p === 'collines' || p === 'relief', o = `${O}/${n}.${m ? 'webp' : 'avif'}`;
  await (m ? s.webp(p === 'collines' ? { lossless: true, effort: 5 } : { quality: 88 }) : s.avif({ quality: Q[p.replace(/^(pres|amp)-/, '')] ?? 66, chromaSubsampling: '4:4:4', effort: 5 })).toFile(o); const l = fs.statSync(o).size; t += l; console.log(n, l); } if (fs.existsSync(`${D}/amp.json`)) fs.copyFileSync(`${D}/amp.json`, `${O}/amp.json`); console.log('total', t);
