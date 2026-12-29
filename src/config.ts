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
  uptodown: 'https://droplet.en.uptodown.com/android' as string | null,
  apkpure: 'https://apkpure.com/droplet/com.droplet.droplet' as string | null,
  aptoide: null as string | null,
  appgallery: null as string | null,
  getapps: null as string | null,
  galaxy: null as string | null,
};

/** L'empreinte SHA-256 du certificat qui signe Droplet : la même pour toutes
 *  les boutiques. Elle est publique (aussi dans id.dropletmesh.app/.well-known/assetlinks.json). */
export const EMPREINTE_CERTIFICAT =
  '99:29:BC:43:5C:3F:9D:6D:6C:C7:F4:B4:EC:FB:FA:A9:1E:1F:82:08:F3:41:BF:5F:F8:B9:3A:F8:03:79:8C:8A';
