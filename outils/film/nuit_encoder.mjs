// nuit_encoder.mjs PNG_DIR SORTIE
import fs from 'node:fs'; import { createRequire } from 'node:module'; const sharp = createRequire('/home/claude/labs-film/labs/package.json')('sharp'), [D, O] = process.argv.slice(2);
for (const f of fs.readdirSync(D).filter((x) => /nuit-.*png$/.test(x))) { const o = `${O}/${f.replace('.png', '.avif')}`; await sharp(`${D}/${f}`).avif({ quality: 64, chromaSubsampling: '4:4:4', effort: 5 }).toFile(o); console.log(f, fs.statSync(o).size); }
