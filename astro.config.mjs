// @ts-check
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

// L'adresse du site. Elle sert aux liens de partage (aperçus WhatsApp, X,
// Facebook), aux balises de langue et au plan du site pour Google.
//
// Le site est publié par Vercel sur https://dropletmesh.app à chaque push
// sur main. SITE_URL et BASE_PATH ne servent que pour le publier ailleurs,
// par exemple sous un sous-dossier (BASE_PATH=/droplet-site).

// Les guides ne sont écrits qu'en français et en anglais : dans les autres
// langues, la page affiche l'anglais et renvoie (canonique) vers /en/…, donc
// elle n'a rien à faire dans le plan du site.
const GUIDES = ['messaging-without-internet', 'messaging-without-phone-number'];
const AUTRES = ['de', 'es', 'it', 'pt', 'ru', 'zh', 'ar', 'hi'];

export default defineConfig({
  site: process.env.SITE_URL || 'https://dropletmesh.app',
  base: process.env.BASE_PATH || '/',
  integrations: [
    sitemap({
      filter: (page) => {
        const p = new URL(page).pathname;
        // Les invitations (/i/…) ne sont pas à indexer.
        if (p === '/i/' || p.startsWith('/i/')) return false;
        return !AUTRES.some((l) => GUIDES.some((g) => p === `/${l}/${g}/`));
      },
      i18n: {
        defaultLocale: 'fr',
        locales: { fr: 'fr', en: 'en', de: 'de', es: 'es', it: 'it', pt: 'pt', ru: 'ru', zh: 'zh', ar: 'ar', hi: 'hi' },
      },
    }),
  ],
});
