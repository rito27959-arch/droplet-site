<div align="center">

<img src="public/favicon.svg" width="88" height="88" alt="Droplet">

# dropletmesh.app

**The official website of Droplet — messaging without internet.**

![Astro](https://img.shields.io/badge/Astro-static-0A0A0A?style=flat-square&logo=astro&logoColor=white)
![Languages](https://img.shields.io/badge/languages-10-ff2d55?style=flat-square)
![Fonts](https://img.shields.io/badge/fonts-self--hosted-0A0A0A?style=flat-square)
![No-JS FAQ](https://img.shields.io/badge/FAQ-works%20without%20JS-0A0A0A?style=flat-square)
![Hosted on Vercel](https://img.shields.io/badge/hosted%20on-Vercel-0A0A0A?style=flat-square&logo=vercel&logoColor=white)

[**Visit dropletmesh.app**](https://dropletmesh.app) &nbsp;·&nbsp; [**Security**](https://dropletmesh.app/security/) &nbsp;·&nbsp; [**Support**](https://dropletmesh.app/support/) &nbsp;·&nbsp; [**The app**](https://github.com/rito27959-arch/droplet)

<br>

<img src="public/apercu.png" width="860" alt="dropletmesh.app — “Your messages get through, even when the network doesn't.”">

</div>

<br>

## Overview

A static [Astro](https://astro.build) site in ten languages — French at the root, the others under `/en/`, `/de/`, `/ar/`… Every app screen on the home page is made from the same HTML components, in each language, with fictional content.

## The home page: one journey, told by scrolling

```mermaid
flowchart LR
    T[The drum] --> I[Inside it] --> R[Phone to phone, network off] --> F[Five strengths] --> D[Download] --> Q[Questions]
    classDef s fill:#15110e,stroke:#0a6cff,color:#f3eee6
    class T,I,R,F,D,Q s
```

| File | What it does |
|:--|:--|
| `src/components/Accueil.astro` | The page itself: every word is real HTML, readable without 3D |
| `src/accueil/trajet.ts` | Every duration of the journey, in screen heights: the only place to change them |
| `src/scripts/voyage/` | Scroll, sound, pointer, and the Three.js scene, loaded after the first paint |
| `src/styles/marque.css`, `voyage.css`, `pages.css` | Shared type and colours, the home page, all other pages |
| `outils/voyage/` | Makes the app screens, still images and title measurements used by the scene |

## Craft

- **Works without the show** — no WebGL, no JavaScript or *Reduce motion*: the same page reads top to bottom.
- **One source for links** — every download link comes from `src/config.ts`.
- **Privacy by construction** — fonts are served by the site itself: no request to Google, no cookies, no analytics.
- **Invitation links** — `/i/#…` receives the links the app creates. Everything that identifies the inviter sits after the `#`: the browser never sends it to the server; the page reads it on the guest's phone and opens `droplet://droplet/invite?d=…`.

## Documents

| Page | French | Other languages |
|:--|:--|:--|
| Support | `/support/` | all ten languages |
| Security | `/security/` | all ten languages |
| Privacy | `/privacy/` | French and English; other languages show English with an explanatory banner |
| Terms and legal notice | `/terms/` | same as Privacy |

Text lives in `src/docs/<lang>.ts` (French is the reference). After any change, `node --experimental-strip-types outils/verif_docs.mjs <lang>` checks that a translation has the same structure as the French.

## Develop

Node.js 20 or later.

```bash
npm install
npm run dev        # http://localhost:4321, live reload
npm run build      # dist/
npm run preview    # check dist/ before publishing
```

All copy lives in `src/i18n/`, one language per file; `fr.ts` is the reference and TypeScript refuses to build if a key is missing elsewhere.

## Deployment

Live at **[dropletmesh.app](https://dropletmesh.app)**, published by Vercel on every push to `main`. `vercel.json` also redirects `/droplet.apk` to the latest GitHub release.

<br>

<div align="center">
<sub>
<a href="https://dropletmesh.app">Droplet</a> &nbsp;·&nbsp;
<a href="https://dropletid.dropletmesh.app">Droplet ID</a> &nbsp;·&nbsp;
<a href="https://drop.dropletmesh.app">Droplet Drop</a> &nbsp;·&nbsp;
<a href="https://web.dropletmesh.app">Droplet Web</a>
<br><br>
Designed and built in Yaoundé, Cameroon.
</sub>
</div>
