"""La police des titres chinois : Noto Sans CJK SC Black (SIL OFL 1.1), réduite
aux signes vraiment employés dans les titres. À relancer si ces textes changent.
Usage : python3 outils/voyage/police-sc.py   (fonttools et brotli)"""
import re, subprocess, tempfile
SOURCE = '/usr/share/fonts/opentype/noto/NotoSansCJK-Black.ttc'
i18n = open('src/i18n/zh.ts').read()
docs = '\n'.join(l for l in open('src/docs/zh.ts') if re.search(r'\b(titre|court|intertitre)\b', l))
dl = open('src/telecharger/textes.ts').read(); dl = dl[dl.rindex('metaTitre'):]
dl = '\n'.join(l for l in dl.splitlines() if re.search(r'[tT]itre|faq|\[\'', l))
signes = ''.join(sorted(set(c for c in i18n + docs + dl if ord(c) > 0x2e7f or c in '，。：？！')))
with tempfile.NamedTemporaryFile('w', suffix='.txt') as f:
    f.write(signes); f.flush()
    subprocess.run(['pyftsubset', SOURCE, '--font-number=2', f'--text-file={f.name}', '--flavor=woff2', '--layout-features=', '--output-file=src/styles/polices/titres-sc.woff2'], check=True)
plages = ','.join(f'U+{ord(c):X}' for c in signes)
open('src/styles/titres-sc.css', 'w').write("/* Fait par outils/voyage/police-sc.py : Noto Sans CJK SC Black (SIL OFL 1.1), titres chinois. */\n@font-face { font-family: 'Droplet Titres SC'; font-weight: 700 900; font-display: swap; src: url('./polices/titres-sc.woff2') format('woff2'); unicode-range: " + plages + "; }\n")
print(len(signes), 'signes')
