# Droplet Labs — official website

The website of Droplet Labs, an independent technology initiative from Yaoundé, Cameroon. Not yet a registered company: the site says so on every page.

Astro 7, TypeScript, Tailwind CSS 4, three.js, Rive (Kabi only). Static output. English at `/`, French at `/fr`.

The home page is one continuous shot, driven by scrolling: the table, inside the drum, the veranda, the power cut, the five projects, the founder's door, and the hills the visitor lights up by beating a rhythm. Every word is in the page itself: without WebGL, without scripts or with reduced motion, it reads as a sequence of images and texts. The other pages are plain HTML with a few lines of script.

## Run it

Node 22 or later.

```sh
cd labs
npm ci
npm run dev       # http://localhost:4321
npm run build     # static site in dist/
npm run preview   # serves dist/
```

## Change the content

| What | Where |
| --- | --- |
| Founder's name, contact addresses, social links | `src/config.ts` (a `null` value is simply left out) |
| Founder's portrait | `public/portrait/`: `effi-nuit` (quote), `effi-rond` (contact), `effi-clair.jpg` (share image and structured data of the founder page), `effi-porte` (door scene). Crops of real photos, never retouched. The logo on the shirt must stay out of every file, and the full photo must never enter the repository. |
| Projects: description, status, technologies, roadmap, website | `src/products.ts` |
| All other text, English and French | `src/i18n.ts` |
| Colours and type scale | `src/styles/global.css` (`:root`) |
| Share image (1200 × 630) | `public/og.jpg` |
| Product footage and screens | `public/media/` (videos cut from the Droplet film, Kabi), `public/ecrans/` (real app screens). No NexFleet capture may show the Camtel logo |

Rule for the content: only facts that can be checked. A feature still being built goes under the roadmap, never under "available".

## The film

`src/scripts/film/`: `reglages.ts` (camera keys, timing, scroll map), `scene.ts` (engine, image memory), `shaders.ts`, `son.ts` (all sounds are synthesised), `voyage.ts` (scroll spring, playback), `jeu.ts` (the hills). The founder's photo has its own renderer in `src/scripts/porte/` and never goes through the film's lens. Images come from Blender Cycles; the scripts that make them, and the tools that film the page frame by frame, are in `../outils/film/`. Still images in `public/fixe/` are taken from the film with `outils/film/tournage/fixes.mjs`: redo them after a visible change.

## Structure

```
src/
  config.ts        founder, contact, social links
  products.ts      the five projects (checked against their repositories)
  i18n.ts          every word, English and French
  layouts/Base     <head>: titles, descriptions, canonical, hreflang, Open Graph, JSON-LD
  views/           one file per page, shared by both languages
  pages/           routes, and the same under /fr
public/            images, robots.txt, licences (models/LICENCES.md)
```

## Deployment (Vercel)

Vercel project `droplet-labs`, linked to the `droplet-site` repository with **Root Directory = `labs`** and the Astro preset. Each push to `main` that touches `labs/` deploys.

- Domain: `labs.dropletmesh.app` (DNS managed by Vercel).
- Another domain later: add it to the project, then set the project variable `SITE_URL` (for example `https://dropletlabs.com`) so canonical URLs and the sitemap follow, and update the `Sitemap:` line of `public/robots.txt`.
- No secret is needed. Never put a key or token in this folder.
