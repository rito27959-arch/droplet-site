// Le découpage de la page en éclats : un diagramme de Voronoi, plus serré
// autour du point d'impact, comme une vitre qui reçoit un coup.

export type Point = [number, number];

export interface Eclat {
  /** Le contour, en pixels de la page, dans le sens trigonométrique. */
  contour: Point[];
  /** Le centre de gravité du contour. */
  centre: Point;
  /** La distance du centre au point d'impact, de 0 à 1. */
  distance: number;
  /** L'aire, en pixels². */
  aire: number;
}

/** Un hasard à graine fixe : la même page se brise toujours de la même façon. */
export function hasardFixe(graine: number) {
  let g = graine % 2147483647;
  if (g <= 0) g += 2147483646;
  return () => (g = (g * 16807) % 2147483647) / 2147483647;
}

function couper(poly: Point[], a: number, b: number, c: number): Point[] {
  // Garde la partie où a·x + b·y <= c.
  const sortie: Point[] = [];
  for (let i = 0; i < poly.length; i++) {
    const p = poly[i];
    const q = poly[(i + 1) % poly.length];
    const dp = a * p[0] + b * p[1] - c;
    const dq = a * q[0] + b * q[1] - c;
    if (dp <= 0) sortie.push(p);
    if ((dp < 0 && dq > 0) || (dp > 0 && dq < 0)) {
      const t = dp / (dp - dq);
      sortie.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]);
    }
  }
  return sortie;
}

function aireEtCentre(poly: Point[]): { aire: number; centre: Point } {
  let a = 0;
  let cx = 0;
  let cy = 0;
  for (let i = 0; i < poly.length; i++) {
    const [x0, y0] = poly[i];
    const [x1, y1] = poly[(i + 1) % poly.length];
    const f = x0 * y1 - x1 * y0;
    a += f;
    cx += (x0 + x1) * f;
    cy += (y0 + y1) * f;
  }
  a /= 2;
  if (Math.abs(a) < 1e-6) return { aire: 0, centre: poly[0] };
  return { aire: Math.abs(a), centre: [cx / (6 * a), cy / (6 * a)] };
}

export function briser(largeur: number, hauteur: number, impact: Point, nombre: number, graine = 7): Eclat[] {
  const h = hasardFixe(graine);
  const germes: Point[] = [];
  const petit = Math.min(largeur, hauteur);
  // Un tiers des germes autour de l'impact : de petits éclats au cœur.
  const pres = Math.round(nombre * 0.34);
  for (let i = 0; i < pres; i++) {
    const r = Math.pow(h(), 1.6) * petit * 0.42;
    const a = h() * Math.PI * 2;
    germes.push([impact[0] + Math.cos(a) * r, impact[1] + Math.sin(a) * r]);
  }
  // Le reste sur une grille secouée : de grands éclats sur les bords.
  const reste = nombre - pres;
  const colonnes = Math.max(2, Math.round(Math.sqrt((reste * largeur) / hauteur)));
  const lignes = Math.max(2, Math.ceil(reste / colonnes));
  for (let j = 0; j < lignes; j++) {
    for (let i = 0; i < colonnes; i++) {
      germes.push([((i + 0.15 + h() * 0.7) / colonnes) * largeur, ((j + 0.15 + h() * 0.7) / lignes) * hauteur]);
    }
  }
  const dedans = germes.filter(([x, y]) => x > 1 && x < largeur - 1 && y > 1 && y < hauteur - 1);
  const diag = Math.hypot(largeur, hauteur);

  const eclats: Eclat[] = [];
  for (let i = 0; i < dedans.length; i++) {
    const [px, py] = dedans[i];
    let poly: Point[] = [
      [0, 0],
      [largeur, 0],
      [largeur, hauteur],
      [0, hauteur],
    ];
    for (let j = 0; j < dedans.length && poly.length > 2; j++) {
      if (i === j) continue;
      const [qx, qy] = dedans[j];
      // Le demi-plan plus proche de p que de q.
      const a = qx - px;
      const b = qy - py;
      const c = (qx * qx + qy * qy - px * px - py * py) / 2;
      poly = couper(poly, a, b, c);
    }
    if (poly.length < 3) continue;
    const { aire, centre } = aireEtCentre(poly);
    if (aire < 4) continue;
    eclats.push({
      contour: poly,
      centre,
      aire,
      distance: Math.hypot(centre[0] - impact[0], centre[1] - impact[1]) / diag,
    });
  }
  return eclats;
}

/** Les arêtes communes, une seule fois chacune : le dessin de la fissure. */
export function aretes(eclats: Eclat[]): [Point, Point][] {
  const vues = new Set<string>();
  const sortie: [Point, Point][] = [];
  const cle = (p: Point) => `${Math.round(p[0])},${Math.round(p[1])}`;
  for (const e of eclats) {
    for (let i = 0; i < e.contour.length; i++) {
      const a = e.contour[i];
      const b = e.contour[(i + 1) % e.contour.length];
      const k1 = cle(a);
      const k2 = cle(b);
      const k = k1 < k2 ? `${k1}|${k2}` : `${k2}|${k1}`;
      if (vues.has(k) || k1 === k2) continue;
      vues.add(k);
      sortie.push([a, b]);
    }
  }
  return sortie;
}
