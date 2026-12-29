# Modèles 3D et assets : licences

Tous les fichiers de ce dossier peuvent servir à un usage commercial. Aucune attribution n'est exigée, mais on crédite Poly Haven par honnêteté (pied de page « Crédits »).

| Fichier | Contenu | Source / auteur | Licence | Attribution requise |
|---|---|---|---|---|
| `nkul@2k.glb` | M1 nkul (tambour d'appel), LOD0, avec cales et 2 mailloches animées, textures 2048² | Modélisé par script Blender (bpy 5.3) pour Droplet Labs. La texture a été peinte par bake à partir de la texture Poly Haven `rough_wood` (polyhaven.com/a/rough_wood) et d'un bois calculé | Création originale de l'équipe. Les textures sources sont en CC0 1.0 (Poly Haven) | Non (CC0). Crédit de courtoisie : « Textures de bois : Poly Haven (CC0) » |
| `nkul@1k.glb` | Même modèle, LOD1, textures 1024² | Idem | Idem | Idem |
| `phone.glb` | M3 téléphone Android générique sans marque | Modélisé par script Blender pour Droplet Labs. La texture d'écran par défaut est une capture de Droplet Messenger (`src/assets/media/screen-messenger.png`, propriété de Droplet Labs) | Création originale | Non |
| `laptop.glb` | M4 portable 14" générique sans marque, clip `open` | Modélisé par script Blender pour Droplet Labs. La texture d'écran par défaut est une capture de NexFleet (`src/assets/media/nexfleet-missions.png`, propriété de Droplet Labs) | Création originale | Non |
| `nkul-home-hero-*.avif`, `nkul-home-hero-*.webp` | Image fixe du nkul | Rendu Blender du modèle ci-dessus | Création originale. Textures et HDRI en CC0 | Non |
| `studio_small_09_1k.hdr` | HDRI d'éclairage studio (1k) | Poly Haven, « Studio Small 09 » (polyhaven.com/a/studio_small_09) | CC0 1.0 | Non |

Licence Poly Haven vérifiée le 22/12/2026 sur polyhaven.com/license : « Our assets are all licensed as CC0 », ce qui est l'équivalent du domaine public, usage commercial compris.

Scripts sources : `/home/claude/outils/scripts/` (`nkul_high.py`, `nkul_bake.py`, `nkul_export.py`, `nkul_tone.py`, `nkul_render.py`, `phone2.py`, `devices.py`). Ils ne sont pas versionnés dans le dépôt.

## Scène « La table » (images fixes, dans `/home/claude/equipe/captures/table/`)
Ces éléments servent au rendu. Aucun n'est encore dans le site.

| Élément | Source / auteur | Licence | Attribution requise |
|---|---|---|---|
| Lampe-tempête `Lantern_01` | Poly Haven, Rajil Jose Macatangay (polyhaven.com/a/Lantern_01) | CC0 1.0 | Non |
| Bois de la table `weathered_brown_planks` | Poly Haven, Dimitrios Savva et Rico Cilliers (polyhaven.com/a/weathered_brown_planks) | CC0 1.0 | Non |
| Nkul, téléphone, verre, cahier, stylo, assiette, arachides | Modélisés par script pour Droplet Labs | Création originale | Non |
| `table/frise-masque*` | Calculés par script pour Droplet Labs | Création originale | Non |
| Écran du téléphone | Capture de Droplet Drop (`src/assets/media/screen-drop.png`) | Propriété de Droplet Labs | Non |
| Collines et lumières de la ville | Calculées par `table_fond.py`. Ce n'est pas une photo, et ce n'est pas Yaoundé | Création originale | Non |

## Scènes « La fin » (page d’essai /essai-fin) et « Effi à la porte » (page d’essai /essai-porte)

| Élément | Source / auteur | Licence | Attribution requise |
|---|---|---|---|
| Ville de la fin | Calculée par `fin_ville.py` | Création originale | Non |
| Crépi du mur | Poly Haven, `clay_plaster` (polyhaven.com/a/clay_plaster), et relief calculé | CC0 1.0 | Non |
| Lettres « EFFI » | Dessinées à partir de Bricolage Grotesque | SIL OFL 1.1 | Non, pour une image |
| Portrait | Photo du fondateur, non retouchée | Fournie par le fondateur | À voir avec lui |

## Scène « La véranda » (images dans `public/voyage`, page d’essai /essai-voyage)

| Élément | Source / auteur | Licence | Attribution requise |
|---|---|---|---|
| Chaise `plastic_monobloc_chair_01`, tabouret `wooden_stool_01` | Poly Haven, Kuutti Siitonen | CC0 1.0 | Non |
| Plante `pachira_aquatica_01` | Poly Haven, Rob Tuytel et Rico Cilliers | CC0 1.0 | Non |
| Sol `concrete_floor_worn_001` | Poly Haven, Dimitrios Savva et Rico Cilliers | CC0 1.0 | Non |
| Tôle `rusty_metal_02` | Poly Haven, Rob Tuytel | CC0 1.0 | Non |
| Pot, claustras, ampoule, charpente, ville | Modelés ou calculés pour Droplet Labs | Création originale | Non |

### Photo envisagée pour la ville : pas encore utilisée
« View of Yaoundé from Montée du Park », par **Bdx**, 21 décembre 2014, 6288 × 2402 px. Page : https://commons.wikimedia.org/wiki/File:View_of_Yaound%C3%A9_from_Mont%C3%A9e_du_Park.JPG

Licence : **CC BY-SA 4.0** (https://creativecommons.org/licenses/by-sa/4.0/), avec **partage à l'identique**. Si on l'utilise :
- crédit visible : « Photo : Bdx, Wikimedia Commons, CC BY-SA 4.0, modifiée », avec un lien vers la page et un lien vers la licence ;
- l'image modifiée (étalonnage, découpe en plans, lumières ajoutées) doit être partagée sous la même licence ;
- à trancher avant usage : jusqu'où cette obligation s'étend quand la photo est intégrée à une image complète. Une photo prise par le fondateur éviterait la question.

## Images du film (`public/film/`)

| Fichier | Source | Licence |
|---|---|---|
| `bois.avif`, `relief.avif` | Intérieur du tambour, calculé par `outils/film/interieur.py` à partir de `rough_wood` (polyhaven.com/a/rough_wood) | CC0 1.0 (Poly Haven) |
| Les autres | Rendus Blender et ville peinte de l'équipe, objets Poly Haven déjà cités | Création de l'équipe, sources CC0 1.0 |
