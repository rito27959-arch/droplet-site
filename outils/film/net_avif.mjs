// net_avif.mjs PNG_DIR DOSSIER : chaque PNG en AVIF « maître » (qualité 93, à garder) puis en AVIF du site (DOSSIER/web). Le PNG est effacé.
import fs from 'node:fs'; import { createRequire } from 'node:module'; const sharp = createRequire('/home/claude/labs-film/labs/package.json')('sharp'), [P, D] = process.argv.slice(2);
for (const d of ['maitres', 'web']) fs.mkdirSync(`${D}/${d}`, { recursive: true });
const Q = (n) => (/alpha/.test(n) ? 60 : /-c\b/.test(n) ? 62 : +(process.env.Q || 66));
for (const f of fs.readdirSync(P).filter((x) => x.endsWith('.png'))) { const n = f.slice(0, -4), g = `${P}/${f}`; await sharp(g).avif({ quality: 93, chromaSubsampling: '4:4:4', effort: 3 }).toFile(`${D}/maitres/${n}.avif`); await sharp(g).avif({ quality: Q(n), chromaSubsampling: '4:4:4', effort: 5 }).toFile(`${D}/web/${n}.avif`); console.log(n, fs.statSync(`${D}/maitres/${n}.avif`).size >> 10, fs.statSync(`${D}/web/${n}.avif`).size >> 10, 'Ko'); fs.unlinkSync(g); }
