// ============================================================================
// LES RÉGLAGES DU SITE — à modifier ici, nulle part ailleurs.
// ============================================================================

/** Le lien du bouton « Télécharger » : l'APK de la dernière version publiée
 *  sur GitHub (64 bits, la quasi-totalité des téléphones depuis 2017). Le
 *  jour où Droplet est sur le Play Store, mettez ici le lien de sa fiche. */
/** Pour les téléphones anciens (processeur 32 bits). */
export const LIEN_ANDROID_32 =
  'https://github.com/rito27959-arch/droplet/releases/latest/download/app-armeabi-v7a-release.apk';

export const LIEN_ANDROID =
  'https://github.com/rito27959-arch/droplet/releases/latest/download/app-arm64-v8a-release.apk';

/** Pour les émulateurs et les rares tablettes Intel. */
export const LIEN_ANDROID_X86 =
  'https://github.com/rito27959-arch/droplet/releases/latest/download/app-x86_64-release.apk';

/** Le nom sous lequel Droplet est publié (documents, pied de page).
 *  ⚠️ Si une société ou une personne en est juridiquement responsable,
 *  mettez son nom exact ici : il apparaît dans les mentions légales. */
export const EDITEUR = 'Droplet';

/** L'adresse de contact affichée dans la confidentialité, les conditions,
 *  la sécurité et l'assistance.
 *  ⚠️ Elle doit être redirigée vers une boîte que vous relevez (redirection
 *  e-mail du domaine dropletmesh.app) avant d'être annoncée. */
export const EMAIL_CONTACT = 'contact@dropletmesh.app';

/** L'adresse publique du site, telle qu'affichée dans les mentions légales. */
export const SITE_AFFICHE = 'dropletmesh.app';

/** Les fiches de Droplet sur les boutiques gratuites. Laissez `null` tant que
 *  la fiche n'est pas publiée : la page « Télécharger » affiche « Bientôt ». */
export const FICHES = {
  github: 'https://github.com/rito27959-arch/droplet/releases/latest',
  uptodown: null as string | null,
  apkpure: null as string | null,
  aptoide: null as string | null,
  appgallery: null as string | null,
  getapps: null as string | null,
  galaxy: null as string | null,
};

/** L'empreinte SHA-256 du certificat qui signe Droplet : la même pour toutes
 *  les boutiques. Elle est publique (déjà dans assetlinks.json). */
export const EMPREINTE_CERTIFICAT =
  '07:0E:D3:67:B1:46:F2:3D:89:54:2D:FB:D4:BB:BB:29:8F:88:76:B0:8B:30:13:19:78:04:08:22:C5:F5:5B:82';
