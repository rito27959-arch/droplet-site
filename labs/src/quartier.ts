// Les lieux du quartier Droplet : où se trouve chaque projet dans le monde 3D
// (scripts/jeu.ts), et ce que sa carte raconte. Une seule source pour
// l'accueil (le jeu) et pour les autres pages (la caméra y vole).
import { products } from './products';
import { t, href, type Lang } from './i18n';

export type LieuId = 'marche' | 'cyber' | 'ecole' | 'studio' | 'garage' | 'labs';

/** Le lieu montré par chaque projet. */
export const lieuDuProjet: Record<string, LieuId> = {
  'droplet-messenger': 'marche',
  'droplet-drop': 'cyber',
  kunfox: 'ecole',
  parole: 'studio',
  nexfleet: 'garage',
};

export function lieuxQuartier(lang: Lang) {
  const j = t[lang].home.jeu;
  const produit = (slug: string) => products.find((p) => p.slug === slug)!;
  const place = (id: LieuId, x: number, z: number, couleur: string, slug: string | null) => {
    const p = slug ? produit(slug) : null;
    return {
      id,
      x,
      z,
      couleur,
      nom: j.lieux[id].nom,
      enseigne: j.lieux[id].enseigne || j.lieux[id].nom.toUpperCase(),
      intro: j.lieux[id].intro,
      titre: p ? p.name : 'Droplet Labs',
      ligne: p ? p.line[lang] : '',
      lien: p ? href(lang, `/products/${p.slug}`) : href(lang, '/founder'),
      action: p ? `${j.voir} ${p.name}` : j.fondateur,
    };
  };
  return [
    place('marche', 0, 0, produit('droplet-messenger').accent, 'droplet-messenger'),
    place('cyber', -21, -4, produit('droplet-drop').accent, 'droplet-drop'),
    place('ecole', 21, -6, produit('kunfox').accent, 'kunfox'),
    place('studio', -20, 19, produit('parole').accent, 'parole'),
    place('garage', 21, 19, produit('nexfleet').accent, 'nexfleet'),
    place('labs', 0, -25, '#0a6cff', null),
  ];
}
