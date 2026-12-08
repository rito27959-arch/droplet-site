// Les « pages » que portent les éclats, dessinées sur des canvas à la taille
// de l'écran. Tout est noir profond ; la lumière vient du texte et de la
// goutte bleue.

export const TITRE = '"Commissioner Variable", "Inter Variable", system-ui, sans-serif';
export const TEXTE = '"Inter Variable", system-ui, sans-serif';
export const MONO = 'ui-monospace, "SF Mono", Menlo, Consolas, monospace';

export const BLEU = '#0a84ff';
export const CYAN = '#6fd3ff';

export interface Gabarit {
  l: number;
  h: number;
  dpr: number;
  mobile: boolean;
  /** La marge latérale, en pixels CSS. */
  m: number;
}

export function gabarit(l: number, h: number, dpr: number): Gabarit {
  const mobile = l < 760;
  return { l, h, dpr, mobile, m: mobile ? 22 : Math.max(48, l * 0.06) };
}

function toile(g: Gabarit) {
  const c = document.createElement('canvas');
  c.width = Math.round(g.l * g.dpr);
  c.height = Math.round(g.h * g.dpr);
  const x = c.getContext('2d')!;
  x.scale(g.dpr, g.dpr);
  x.textBaseline = 'alphabetic';
  return { c, x };
}

/** Coupe un texte en lignes qui tiennent dans `largeur`. */
export function lignes(x: CanvasRenderingContext2D, texte: string, largeur: number): string[] {
  const mots = texte.replace(/(\d) (h|km|m)\b/g, '$1\u00a0$2').split(/[ \t\n]+/);
  const sortie: string[] = [];
  let ligne = '';
  for (const mot of mots) {
    const essai = ligne ? `${ligne} ${mot}` : mot;
    if (x.measureText(essai).width > largeur && ligne) {
      sortie.push(ligne);
      ligne = mot;
    } else ligne = essai;
  }
  if (ligne) sortie.push(ligne);
  // Les langues sans espaces (chinois) : on coupe par caractères.
  if (sortie.length === 1 && x.measureText(sortie[0]).width > largeur) {
    const chars = [...sortie[0]];
    const r: string[] = [];
    let l = '';
    for (const ch of chars) {
      if (x.measureText(l + ch).width > largeur && l) {
        r.push(l);
        l = ch;
      } else l += ch;
    }
    if (l) r.push(l);
    return r;
  }
  return sortie;
}

/** Choisit la plus grande taille pour que le texte tienne en `maxLignes`. */
function ajuster(x: CanvasRenderingContext2D, texte: string, poids: number, famille: string, largeur: number, maxLignes: number, max: number, min: number) {
  let taille = max;
  let l: string[] = [];
  for (; taille >= min; taille -= 2) {
    x.font = `${poids} ${taille}px ${famille}`;
    l = lignes(x, texte, largeur);
    if (l.length <= maxLignes) break;
  }
  return { taille, l };
}

function fond(x: CanvasRenderingContext2D, g: Gabarit, lueur: [number, number, string, number][]) {
  x.fillStyle = '#000';
  x.fillRect(0, 0, g.l, g.h);
  for (const [cx, cy, couleur, r] of lueur) {
    const d = x.createRadialGradient(cx, cy, 0, cx, cy, r);
    d.addColorStop(0, couleur);
    d.addColorStop(1, 'rgba(0,0,0,0)');
    x.fillStyle = d;
    x.fillRect(0, 0, g.l, g.h);
  }
}

function arrondi(x: CanvasRenderingContext2D, px: number, py: number, l: number, h: number, r: number | number[]) {
  x.beginPath();
  x.roundRect(px, py, l, h, r);
}

export interface TextesPage {
  titre: string;
  texte: string;
  bouton: string;
  note: string;
  nom: string;
  etat: string;
  m1: string;
  m2: string;
  m3: string;
  relais: string;
}

/** La page « normale », avant la coupure : ce que le visiteur croit être le site. */
export function pageOuverture(g: Gabarit, t: TextesPage) {
  const { c, x } = toile(g);
  fond(x, g, [
    [g.l * 0.82, g.h * 0.2, 'rgba(10,132,255,0.20)', g.l * 0.55],
    [g.l * 0.1, g.h * 1.05, 'rgba(111,211,255,0.07)', g.l * 0.5],
  ]);

  const colonne = g.l - 2 * g.m;
  const haut = g.mobile ? 104 : Math.max(96, g.h * 0.11);
  const { taille, l } = ajuster(x, t.titre, 780, TITRE, colonne, g.mobile ? 6 : 3, g.mobile ? 58 : Math.min(g.l * 0.098, g.h * 0.17), 26);
  x.fillStyle = '#f5f7fb';
  x.letterSpacing = `${-taille * 0.035}px`;
  const interligne = taille * 0.9;
  // De droite à gauche (arabe) : la page entière se lit en miroir.
  const rtl = document.documentElement.dir === 'rtl';
  const bord = rtl ? g.l - g.m : g.m;
  if (rtl) {
    x.direction = 'rtl';
    x.textAlign = 'right';
  }
  l.forEach((ligne, i) => x.fillText(ligne, bord + (rtl ? 1 : -1) * taille * 0.04, haut + taille * 0.86 + i * interligne));
  x.letterSpacing = '0px';
  let y = g.mobile ? haut + taille + (l.length - 1) * interligne + 24 : Math.max(haut + taille + (l.length - 1) * interligne + 40, g.h * 0.66);

  const tt = g.mobile ? 16 : 19;
  x.font = `400 ${tt}px ${TEXTE}`;
  x.fillStyle = '#8d93a3';
  for (const ligne of lignes(x, t.texte, Math.min(colonne, g.mobile ? 560 : 470))) {
    y += tt * 1.5;
    x.fillText(ligne, bord, y);
  }
  y += g.mobile ? 30 : 42;

  // Le bouton, tel qu'il sera vraiment.
  x.font = `600 ${g.mobile ? 16 : 17}px ${TEXTE}`;
  const lb = x.measureText(t.bouton).width + 48;
  const hb = g.mobile ? 50 : 54;
  arrondi(x, rtl ? bord - lb : g.m, y, lb, hb, hb / 2);
  x.fillStyle = BLEU;
  x.fill();
  x.fillStyle = '#fff';
  x.fillText(t.bouton, rtl ? bord - 24 : g.m + 24, y + hb / 2 + 6);
  x.font = `400 14px ${TEXTE}`;
  x.fillStyle = '#5d6373';
  x.fillText(t.note, bord, y + hb + 30);
  x.textAlign = 'left';
  x.direction = 'ltr';

  // Le téléphone, avec la conversation.
  const th = g.mobile ? Math.min(g.h * 0.36, 330) : Math.min(g.h * 0.74, 640);
  const tl = th * 0.49;
  const tx = g.mobile ? g.l - g.m - tl * 0.9 : g.l * 0.62 + (g.l * 0.38 - tl) / 2 - g.l * 0.02;
  const ty = g.mobile ? Math.max(y + hb + 54, g.h - th - 24) : (g.h - th) / 2 + 20;
  void tx; void ty; void tl; void th;
  return c;
}

function telephone(x: CanvasRenderingContext2D, tx: number, ty: number, tl: number, th: number, t: TextesPage) {
  const r = tl * 0.17;
  x.save();
  x.shadowColor = 'rgba(10,132,255,0.35)';
  x.shadowBlur = 80;
  arrondi(x, tx, ty, tl, th, r);
  x.fillStyle = '#0d0f14';
  x.fill();
  x.restore();
  arrondi(x, tx, ty, tl, th, r);
  x.lineWidth = 1.5;
  x.strokeStyle = 'rgba(255,255,255,0.14)';
  x.stroke();
  const p = tl * 0.06;
  arrondi(x, tx + p, ty + p, tl - 2 * p, th - 2 * p, r - p);
  x.fillStyle = '#05060a';
  x.fill();
  // L'îlot.
  arrondi(x, tx + tl / 2 - tl * 0.14, ty + p + tl * 0.04, tl * 0.28, tl * 0.07, tl * 0.035);
  x.fillStyle = '#000';
  x.fill();

  const u = tl / 100;
  const gx = tx + p + 6 * u;
  const lc = tl - 2 * p - 12 * u;
  // L'en-tête : le nom et l'état.
  let y = ty + p + 26 * u;
  x.textAlign = 'center';
  x.font = `600 ${6.2 * u}px ${TEXTE}`;
  x.fillStyle = '#f5f7fb';
  x.fillText(t.nom, tx + tl / 2, y);
  x.font = `400 ${4.4 * u}px ${TEXTE}`;
  x.fillStyle = CYAN;
  x.fillText(t.etat, tx + tl / 2, y + 7 * u);
  x.textAlign = 'left';
  y += 22 * u;

  const bulle = (texte: string, moi: boolean) => {
    x.font = `400 ${5.2 * u}px ${TEXTE}`;
    const ls = lignes(x, texte, lc * 0.66);
    const lb = Math.max(...ls.map((s) => x.measureText(s).width)) + 9 * u;
    const hb = ls.length * 7 * u + 6 * u;
    const bx = moi ? gx + lc - lb : gx;
    arrondi(x, bx, y, lb, hb, 7 * u);
    x.fillStyle = moi ? BLEU : '#1c1f27';
    x.fill();
    x.fillStyle = '#fff';
    ls.forEach((s, i) => x.fillText(s, bx + 4.5 * u, y + 8.4 * u + i * 7 * u));
    y += hb + 4 * u;
  };
  bulle(t.m1, false);
  bulle(t.m2, true);
  bulle(t.m3, false);
  x.font = `400 ${3.8 * u}px ${TEXTE}`;
  x.fillStyle = '#5d6373';
  x.fillText(t.relais, gx, y + 2 * u);

  // Le champ de saisie.
  arrondi(x, gx, ty + th - p - 22 * u, lc, 11 * u, 5.5 * u);
  x.strokeStyle = 'rgba(255,255,255,0.12)';
  x.lineWidth = 1;
  x.stroke();
}

/** Le message tel que vous l'écrivez (face avant du mur). */
export function pageClair(g: Gabarit, texte: string, legende: string) {
  const { c, x } = toile(g);
  fond(x, g, [[g.l / 2, g.h / 2, 'rgba(10,132,255,0.16)', Math.max(g.l, g.h) * 0.5]]);
  const largeur = Math.min(g.l * 0.78, 1000);
  const { taille, l } = ajuster(x, texte, 500, TEXTE, largeur - 0.12 * largeur, 3, Math.min(96, g.h * 0.12), 22);
  const interligne = taille * 1.18;
  const lb = Math.max(...l.map((s) => x.measureText(s).width)) + taille * 1.3;
  const hb = l.length * interligne + taille * 0.9;
  const bx = (g.l - lb) / 2;
  const by = (g.h - hb) / 2;
  x.save();
  x.shadowColor = 'rgba(10,132,255,0.6)';
  x.shadowBlur = 90;
  arrondi(x, bx, by, lb, hb, [taille * 0.7, taille * 0.7, taille * 0.7, taille * 0.18]);
  x.fillStyle = BLEU;
  x.fill();
  x.restore();
  x.fillStyle = '#fff';
  x.font = `500 ${taille}px ${TEXTE}`;
  l.forEach((s, i) => x.fillText(s, bx + taille * 0.65, by + taille * 1.18 + i * interligne));
  x.font = `500 ${Math.max(13, taille * 0.24)}px ${TEXTE}`;
  x.fillStyle = '#8d93a3';
  x.fillText(legende, bx, by - taille * 0.45);
  return c;
}

/** Le même message, vu par un relais (face arrière du mur). */
export function pageChiffre(g: Gabarit, chiffre: string, legende: string) {
  const { c, x } = toile(g);
  fond(x, g, [[g.l / 2, g.h / 2, 'rgba(111,211,255,0.10)', Math.max(g.l, g.h) * 0.5]]);
  const t = g.mobile ? 13 : 17;
  x.font = `400 ${t}px ${MONO}`;
  const lc = x.measureText('M').width;
  const colonnes = Math.floor(g.l / lc);
  const rangs = Math.floor(g.h / (t * 1.5));
  let k = 0;
  for (let j = 0; j < rangs; j++) {
    let s = '';
    for (let i = 0; i < colonnes; i++) s += chiffre[(k++ * 7 + j) % chiffre.length];
    const centre = Math.abs(j / rangs - 0.5) * 2;
    x.fillStyle = `rgba(111,211,255,${0.06 + (1 - centre) * 0.16})`;
    x.fillText(s, 0, (j + 1) * t * 1.5);
  }
  // Le cadenas au centre, et la légende.
  const s = Math.min(g.l, g.h) * 0.12;
  const cx = g.l / 2;
  const cy = g.h / 2;
  x.fillStyle = '#000';
  arrondi(x, cx - s * 1.3, cy - s * 1.25, s * 2.6, s * 2.5, s * 0.5);
  x.fill();
  x.strokeStyle = CYAN;
  x.lineWidth = s * 0.12;
  x.beginPath();
  x.arc(cx, cy - s * 0.18, s * 0.38, Math.PI, 0);
  x.stroke();
  arrondi(x, cx - s * 0.6, cy - s * 0.2, s * 1.2, s * 0.9, s * 0.18);
  x.fillStyle = CYAN;
  x.fill();
  x.textAlign = 'center';
  x.font = `500 ${Math.max(13, s * 0.2)}px ${TEXTE}`;
  x.fillStyle = '#cfe9ff';
  x.fillText(legende, cx, cy + s * 1.05);
  x.textAlign = 'left';
  return c;
}

/** La page recomposée, à la fin : le réseau revient. Le vrai bouton est en HTML, juste dessous. */
export function pageFin(g: Gabarit, titre: string, texte: string) {
  const { c, x } = toile(g);
  fond(x, g, [
    [g.l / 2, g.h * 0.46, 'rgba(10,132,255,0.22)', Math.max(g.l, g.h) * 0.48],
  ]);
  const largeur = Math.min(g.l - 2 * g.m, 1100);
  const { taille, l } = ajuster(x, titre, 760, TITRE, largeur, g.mobile ? 5 : 3, g.mobile ? 52 : Math.min(124, g.h * 0.13), 26);
  const interligne = taille * 0.98;
  const bloc = l.length * interligne;
  const y0 = g.h * 0.5 - bloc * 0.75;
  x.textAlign = 'center';
  x.fillStyle = '#f5f7fb';
  x.letterSpacing = `${-taille * 0.035}px`;
  l.forEach((s, i) => x.fillText(s, g.l / 2, y0 + taille + i * interligne));
  x.letterSpacing = '0px';
  const tt = g.mobile ? 16 : 20;
  x.font = `400 ${tt}px ${TEXTE}`;
  x.fillStyle = '#8d93a3';
  let y = y0 + taille + (l.length - 1) * interligne + 24;
  for (const s of lignes(x, texte, Math.min(largeur, 560))) {
    y += tt * 1.5;
    x.fillText(s, g.l / 2, y);
  }
  x.textAlign = 'left';
  return { c, basTexte: y };
}

/** La bulle qui traverse tout : le message. */
export function bulleMessage(texte: string) {
  const dpr = 2;
  const taille = 44;
  const m = document.createElement('canvas').getContext('2d')!;
  m.font = `500 ${taille}px ${TEXTE}`;
  const lt = m.measureText(texte).width;
  const l = Math.ceil(lt + taille * 1.3);
  const h = Math.ceil(taille * 1.9);
  const c = document.createElement('canvas');
  c.width = l * dpr;
  c.height = h * dpr;
  const x = c.getContext('2d')!;
  x.scale(dpr, dpr);
  arrondi(x, 0, 0, l, h, [h / 2, h / 2, h / 2, h * 0.14]);
  x.fillStyle = BLEU;
  x.fill();
  x.fillStyle = '#fff';
  x.font = `500 ${taille}px ${TEXTE}`;
  x.fillText(texte, taille * 0.65, h / 2 + taille * 0.36);
  return { c, ratio: l / h };
}

/** Une lueur douce, pour les halos. */
export function lueur(couleur = '111,211,255') {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const x = c.getContext('2d')!;
  const d = x.createRadialGradient(64, 64, 0, 64, 64, 64);
  d.addColorStop(0, `rgba(${couleur},1)`);
  d.addColorStop(0.25, `rgba(${couleur},0.35)`);
  d.addColorStop(1, `rgba(${couleur},0)`);
  x.fillStyle = d;
  x.fillRect(0, 0, 128, 128);
  return c;
}

/** Un faux chiffré, calculé depuis la phrase (même principe que l'ancien site). */
export function chiffrer(texte: string, longueur = 600): string {
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
  let graine = 0;
  for (const c of texte) graine = (graine * 31 + c.codePointAt(0)!) >>> 0;
  let s = '';
  for (let i = 0; i < longueur; i++) {
    graine = (graine * 1103515245 + 12345) >>> 0;
    s += alphabet[(graine >>> 16) % 64];
  }
  return s;
}


export interface EtatEcran {
  barres: number;
  recu: boolean;
  sans: string;
}

/** L'écran du téléphone 3D : redessiné quand le réseau tombe, puis quand le message arrive quand même. */
export function ecranTelephone(c: HTMLCanvasElement, t: TextesPage, e: EtatEcran) {
  const L = 600;
  const H = 1300;
  c.width = L;
  c.height = H;
  const x = c.getContext('2d')!;
  x.clearRect(0, 0, L, H);
  arrondi(x, 0, 0, L, H, 86);
  x.save();
  x.clip();
  const f = x.createLinearGradient(0, 0, 0, H);
  f.addColorStop(0, '#07090f');
  f.addColorStop(1, '#03040a');
  x.fillStyle = f;
  x.fillRect(0, 0, L, H);
  // L'îlot.
  arrondi(x, L / 2 - 92, 26, 184, 54, 27);
  x.fillStyle = '#000';
  x.fill();
  // La barre d'état.
  const heure = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  x.fillStyle = '#f5f7fb';
  x.font = `600 30px ${TEXTE}`;
  x.fillText(heure, 52, 64);
  x.textAlign = 'right';
  if (e.barres > 0) {
    for (let i = 0; i < 4; i++) {
      x.globalAlpha = i < e.barres ? 1 : 0.22;
      arrondi(x, L - 128 + i * 12, 66 - (i + 1) * 7, 8, (i + 1) * 7, 2);
      x.fill();
    }
    x.globalAlpha = 1;
    x.font = `600 26px ${TEXTE}`;
    x.fillText('4G', L - 52, 64);
  } else {
    x.font = `600 24px ${TEXTE}`;
    x.fillStyle = '#ff6b6b';
    x.fillText(e.sans, L - 52, 64);
  }
  x.textAlign = 'center';
  // L'en-tête de la conversation.
  arrondi(x, L / 2 - 44, 116, 88, 88, 44);
  const av = x.createLinearGradient(0, 116, 0, 204);
  av.addColorStop(0, '#5ac8fa');
  av.addColorStop(1, '#0a84ff');
  x.fillStyle = av;
  x.fill();
  x.fillStyle = '#fff';
  x.font = `600 40px ${TEXTE}`;
  x.fillText(t.nom.slice(0, 1), L / 2, 174);
  x.font = `600 32px ${TEXTE}`;
  x.fillText(t.nom, L / 2, 250);
  x.font = `400 22px ${TEXTE}`;
  x.fillStyle = e.barres > 0 ? '#8d93a3' : CYAN;
  x.fillText(t.etat, L / 2, 284);
  x.textAlign = 'left';

  let y = 340;
  const bulle = (texte: string, moi: boolean, accent = false) => {
    x.font = `400 30px ${TEXTE}`;
    const ls = lignes(x, texte, L * 0.62);
    const lb = Math.max(...ls.map((s) => x.measureText(s).width)) + 48;
    const hb = ls.length * 40 + 30;
    const bx = moi ? L - 36 - lb : 36;
    if (accent) {
      x.save();
      x.shadowColor = 'rgba(111,211,255,0.8)';
      x.shadowBlur = 40;
    }
    arrondi(x, bx, y, lb, hb, 34);
    x.fillStyle = moi ? BLEU : '#1c1f27';
    x.fill();
    if (accent) x.restore();
    x.fillStyle = '#fff';
    ls.forEach((s, i) => x.fillText(s, bx + 24, y + 48 + i * 40));
    y += hb + 16;
  };
  bulle(t.m1, false);
  bulle(t.m2, true);
  if (e.recu) {
    bulle(t.m3, false, true);
    x.font = `500 22px ${TEXTE}`;
    x.fillStyle = CYAN;
    x.fillText(`● ${t.relais}`, 40, y + 14);
  }
  // Le champ de saisie.
  arrondi(x, 36, H - 130, L - 72, 70, 35);
  x.strokeStyle = 'rgba(255,255,255,0.14)';
  x.lineWidth = 2;
  x.stroke();
  arrondi(x, L / 2 - 70, H - 30, 140, 8, 4);
  x.fillStyle = 'rgba(255,255,255,0.5)';
  x.fill();
  x.restore();
  return c;
}
