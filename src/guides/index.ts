// ============================================================================
// LES GUIDES — des pages qui répondent à ce que les gens TAPENT dans Google :
// « messagerie sans internet », « envoyer un message sans réseau »,
// « messagerie sans numéro de téléphone ».
// ----------------------------------------------------------------------------
// L'accueil raconte Droplet ; un guide répond à une question précise, avec
// les mots de la recherche dans le titre, la description et les intertitres.
//
// ⚠️ RIEN D'INVENTÉ. Chaque phrase reprend ce que disent déjà l'accueil
// (`src/i18n/fr.ts`), l'assistance et la politique de confidentialité
// (`src/docs/fr.ts`). Si l'application change, ces pages changent aussi.
//
// Écrits en français et en anglais. Les autres langues affichent la version
// anglaise, avec une adresse canonique vers /en/… (pas de contenu en double
// pour Google).
// ============================================================================

import type { Langue } from '../i18n';
import type { Bloc } from '../docs/types';

export interface Guide {
  /** <title> : la requête d'abord, la marque ensuite. */
  titre: string;
  description: string;
  /** Le grand titre de la page. */
  h1: string;
  chapo: string;
  sections: { id: string; titre: string; blocs: Bloc[] }[];
  faq: { q: string; r: string }[];
  /** Le texte du lien vers l'autre guide. */
  lienAutre: string;
  /** Le libellé court (pied de page, fil d'Ariane). */
  court: string;
}

export type CleGuide = 'messaging-without-internet' | 'messaging-without-phone-number';
export const CLES_GUIDES: CleGuide[] = ['messaging-without-internet', 'messaging-without-phone-number'];

/** Les langues dans lesquelles les guides sont réellement écrits. */
export const LANGUES_GUIDES: Langue[] = ['fr', 'en'];

const fr: Record<CleGuide, Guide> = {
  'messaging-without-internet': {
    titre: 'Messagerie sans Internet : envoyer des messages sans réseau · Droplet',
    description:
      "Envoyer des messages sans Internet, sans 4G et sans forfait : Droplet relie les téléphones Android par Bluetooth et Wi‑Fi, chiffré de bout en bout. Gratuit.",
    h1: 'Envoyer des messages sans Internet',
    chapo:
      "Plus de 4G, plus de Wi‑Fi, plus de forfait ? Avec Droplet, vos messages passent quand même : ils sautent de téléphone en téléphone jusqu'à la bonne personne.",
    court: 'Messagerie sans Internet',
    lienAutre: 'Une messagerie sans numéro de téléphone',
    sections: [
      {
        id: 'comment',
        titre: 'Comment un message passe sans réseau',
        blocs: [
          "Droplet relie les téléphones entre eux par **Bluetooth et Wi‑Fi**, sans antenne ni opérateur. Deux téléphones à portée se parlent directement.",
          "Quand la personne est trop loin, le message est confié aux téléphones Droplet autour de vous. **Chaque téléphone le relaie sans pouvoir le lire**, quelques dizaines de mètres à la fois, jusqu'à ce qu'il arrive.",
          "Le message est **chiffré sur votre téléphone** avant de partir : les relais ne transportent qu'une enveloppe scellée. Seuls vous et votre correspondant avez les clés.",
          "Et quand Internet revient, Droplet s'en sert aussi, ou passe par Tor pour cacher qui parle à qui. Vous ne choisissez rien : le meilleur chemin est pris tout seul.",
        ],
      },
      {
        id: 'ce-quil-faut',
        titre: "Ce qu'il faut",
        blocs: [
          {
            liste: [
              '**Un téléphone Android 8 ou plus.** Droplet est gratuit.',
              "**Le Bluetooth activé**, et l'autorisation de trouver les appareils à proximité.",
              "**Droplet installé chez les personnes à joindre**, et si possible autour de vous : plus il y a de téléphones Droplet, plus les messages vont loin.",
              "**Droplet retiré de l'optimisation de batterie**, pour qu'Android ne l'endorme pas. Voir [Quand le réseau tombe](/support/#sans-reseau).",
            ],
          },
        ],
      },
      {
        id: 'quand',
        titre: 'Quand ça sert',
        blocs: [
          {
            liste: [
              "**Pendant une coupure** : prévenir la famille quand les antennes sont tombées.",
              '**Dans la foule** : stade, festival, marché, quand le réseau sature.',
              '**Loin de tout** : randonnée, village, chantier, sans couverture.',
              "**Sans forfait** : en voyage ou à court de données, écrire quand même.",
            ],
          },
        ],
      },
      {
        id: 'en-plus',
        titre: "Tout ce qu'on attend d'une messagerie",
        blocs: [
          "Vocaux avec réécoute, vidéos rondes, photos, groupes (les messages de groupe voyagent aussi de proche en proche), messages éphémères, photos en vue unique, discussions verrouillées par empreinte, et dix langues.",
        ],
      },
      {
        id: 'limites',
        titre: 'Ce que Droplet ne fait pas',
        blocs: [
          {
            liste: [
              "**Les appels ne passent pas de téléphone en téléphone.** La voix demande trop de débit pour le Bluetooth sur plusieurs sauts : un appel fonctionne sur le même Wi‑Fi, ou quand vous avez Internet tous les deux.",
              "**La portée dépend des téléphones autour de vous.** Chaque saut couvre quelques dizaines de mètres, selon les murs et les appareils. Si personne n'est à portée et qu'Internet manque, le message attend sur votre téléphone et part tout seul dès qu'un chemin s'ouvre.",
              "**Pas encore sur iPhone.** Droplet est disponible sur Android.",
            ],
          },
        ],
      },
      {
        id: 'demarrer',
        titre: 'Commencer en deux minutes',
        blocs: [
          {
            liste: [
              '**Téléchargez Droplet** depuis ce site, sur votre téléphone Android.',
              "**Autorisez l'installation** si Android le demande.",
              "**Choisissez un pseudo.** Pas de numéro, pas d'e-mail.",
              "**Ajoutez vos proches** de près, par code QR ou par lien, **avant d'en avoir besoin**.",
            ],
          },
        ],
      },
    ],
    faq: [
      {
        q: 'Peut-on envoyer un message sans Internet ni réseau ?',
        r: "Oui, avec Droplet. Deux téléphones à portée se parlent directement par Bluetooth et Wi‑Fi, et chaque téléphone Droplet autour de vous étend la portée en relayant les messages.",
      },
      {
        q: 'Jusqu’où va un message sans réseau ?',
        r: "Chaque saut couvre quelques dizaines de mètres, selon les murs et les appareils. Plus il y a de téléphones Droplet autour de vous, plus le message va loin.",
      },
      {
        q: 'Les téléphones qui relaient peuvent-ils lire mes messages ?',
        r: "Non. Ils transportent un message chiffré de bout en bout dont seul le destinataire a la clé.",
      },
      {
        q: 'Faut-il un forfait ou un compte ?',
        r: "Non. Droplet est gratuit et un pseudo suffit : pas de numéro de téléphone, pas d'e-mail.",
      },
      {
        q: 'Peut-on appeler sans Internet ?',
        r: "Sur le même Wi‑Fi, oui. Les appels ne passent pas de téléphone en téléphone comme les messages : il faut le même Wi‑Fi, ou Internet des deux côtés.",
      },
    ],
  },

  'messaging-without-phone-number': {
    titre: 'Messagerie sans numéro de téléphone : discuter avec un pseudo · Droplet',
    description:
      "Une messagerie sans numéro de téléphone ni e-mail : Droplet ne demande qu'un pseudo, n'envoie pas votre carnet d'adresses et chiffre tout de bout en bout.",
    h1: 'Une messagerie sans numéro de téléphone',
    chapo:
      "Pour discuter sur Droplet, un pseudo suffit. Pas de numéro, pas d'e-mail, pas de carnet d'adresses envoyé : personne n'a besoin de savoir qui vous êtes pour vous écrire.",
    court: 'Sans numéro de téléphone',
    lienAutre: 'Envoyer des messages sans Internet',
    sections: [
      {
        id: 'ce-qui-nest-pas-demande',
        titre: 'Ce que Droplet ne demande jamais',
        blocs: [
          {
            liste: [
              'Votre numéro de téléphone',
              'Votre adresse e-mail',
              "Votre carnet d'adresses",
              "Votre position, sauf si vous l'envoyez vous-même",
              'Des données de publicité ou de suivi',
              "Des statistiques d'utilisation",
            ],
          },
          'Droplet ne construit aucun profil de vous. Le détail est dans la [politique de confidentialité](/privacy/).',
        ],
      },
      {
        id: 'ajouter',
        titre: "Comment on s'ajoute, sans numéro",
        blocs: [
          {
            liste: [
              '**De près** : approchez vos téléphones, Droplet ouverts. La personne apparaît toute seule.',
              '**Par code QR** : faites scanner le vôtre, ou scannez le sien.',
              "**À distance** : partagez votre lien d'invitation, ou cherchez son pseudo dans l'annuaire.",
            ],
          },
          "Pour être sûr que c'est la bonne personne, comparez vos **codes de sécurité**. Voir [Sécurité](/security/).",
        ],
      },
      {
        id: 'chiffrement',
        titre: 'Chiffré de bout en bout',
        blocs: [
          "Un message ne quitte votre téléphone que chiffré. Les téléphones qui le relaient, comme notre serveur quand il passe par Internet, n'en voient qu'une enveloppe scellée. **Personne d'autre ne lit vos messages, pas même nous.**",
          "Avec Tor activé, l'annuaire ne voit même pas votre adresse IP.",
        ],
      },
      {
        id: 'telephone',
        titre: 'Vos messages restent sur votre téléphone',
        blocs: [
          "L'historique vit sur votre appareil. Pour changer de téléphone, créez une sauvegarde chiffrée par votre mot de passe, ou activez la sauvegarde en ligne quotidienne, chiffrée elle aussi.",
          "Pour plus de discrétion : messages éphémères, photos en vue unique, discussions verrouillées par votre empreinte.",
        ],
      },
      {
        id: 'demarrer',
        titre: 'Commencer',
        blocs: [
          "Droplet est gratuit, pour Android 8 et plus. Installez-le, choisissez un pseudo, et c'est tout. En prime, il fonctionne aussi [sans Internet](/messaging-without-internet/).",
        ],
      },
    ],
    faq: [
      {
        q: 'Existe-t-il une messagerie sans numéro de téléphone ?',
        r: "Oui. Droplet ne demande qu'un pseudo : ni numéro de téléphone, ni adresse e-mail, et votre carnet d'adresses n'est jamais envoyé.",
      },
      {
        q: 'Comment retrouver quelqu’un sans son numéro ?',
        r: "De près en approchant les téléphones, par code QR, par lien d'invitation, ou en cherchant son pseudo dans l'annuaire.",
      },
      {
        q: 'Droplet peut-il lire mes messages ?',
        r: "Non. Les messages sont chiffrés de bout en bout : seuls vous et votre correspondant avez les clés.",
      },
      {
        q: 'Que se passe-t-il si je change de téléphone ?',
        r: "Vos messages ne sont que sur votre téléphone. Une sauvegarde chiffrée par votre mot de passe permet de tout retrouver sur le nouveau.",
      },
    ],
  },
};

const en: Record<CleGuide, Guide> = {
  'messaging-without-internet': {
    titre: 'Messaging without internet: send messages with no signal · Droplet',
    description:
      'Send messages without internet, mobile data or a plan: Droplet connects Android phones over Bluetooth and Wi‑Fi, end-to-end encrypted. Free.',
    h1: 'Send messages without internet',
    chapo:
      'No mobile data, no Wi‑Fi, no plan? With Droplet your messages still get through: they hop from phone to phone until they reach the right person.',
    court: 'Messaging without internet',
    lienAutre: 'A messenger without a phone number',
    sections: [
      {
        id: 'how',
        titre: 'How a message travels without a network',
        blocs: [
          'Droplet connects phones directly over **Bluetooth and Wi‑Fi**, with no cell tower and no carrier. Two phones in range talk to each other directly.',
          "When the person is too far away, the message is handed to the Droplet phones around you. **Each phone relays it without being able to read it**, a few dozen metres at a time, until it arrives.",
          'The message is **encrypted on your phone** before it leaves: relays only carry a sealed envelope. Only you and the person you are writing to hold the keys.',
          'When the internet comes back, Droplet uses it too, or goes through Tor to hide who is talking to whom. You choose nothing: the best route is picked automatically.',
        ],
      },
      {
        id: 'what-you-need',
        titre: 'What you need',
        blocs: [
          {
            liste: [
              '**An Android phone running Android 8 or later.** Droplet is free.',
              '**Bluetooth turned on**, and permission to find nearby devices.',
              '**Droplet installed on the phones of the people you want to reach**, and ideally around you: the more Droplet phones nearby, the further messages travel.',
              "**Droplet excluded from battery optimisation**, so Android doesn't put it to sleep. See [When the network goes down](/support/#sans-reseau).",
            ],
          },
        ],
      },
      {
        id: 'when',
        titre: 'When it helps',
        blocs: [
          {
            liste: [
              '**During an outage**: reach your family when the towers are down.',
              '**In a crowd**: stadium, festival, market, when the network is saturated.',
              '**Off the grid**: hiking, villages, building sites, with no coverage.',
              '**Without a plan**: travelling or out of data, and still able to write.',
            ],
          },
        ],
      },
      {
        id: 'everything-else',
        titre: 'Everything you expect from a messenger',
        blocs: [
          'Voice messages you can replay before sending, round videos, photos, groups (group messages also hop from phone to phone), disappearing messages, view-once photos, fingerprint-locked chats, and ten languages.',
        ],
      },
      {
        id: 'limits',
        titre: "What Droplet doesn't do",
        blocs: [
          {
            liste: [
              "**Calls don't hop from phone to phone.** Voice needs more bandwidth than Bluetooth can carry over several hops: a call works on the same Wi‑Fi, or when you both have internet.",
              "**Range depends on the phones around you.** Each hop covers a few dozen metres, depending on walls and devices. If nobody is in range and there is no internet, the message waits on your phone and leaves on its own as soon as a route opens.",
              '**Not on iPhone yet.** Droplet is available on Android.',
            ],
          },
        ],
      },
      {
        id: 'get-started',
        titre: 'Get started in two minutes',
        blocs: [
          {
            liste: [
              '**Download Droplet** from this site on your Android phone.',
              '**Allow the installation** if Android asks.',
              '**Pick a username.** No phone number, no email.',
              '**Add the people close to you** in person, by QR code or by link, **before you need it**.',
            ],
          },
        ],
      },
    ],
    faq: [
      {
        q: 'Can you send a message without internet or a network?',
        r: 'Yes, with Droplet. Two phones in range talk directly over Bluetooth and Wi‑Fi, and every Droplet phone around you extends the range by relaying messages.',
      },
      {
        q: 'How far does a message go without a network?',
        r: 'Each hop covers a few dozen metres, depending on walls and devices. The more Droplet phones around you, the further the message goes.',
      },
      {
        q: 'Can the phones that relay my messages read them?',
        r: 'No. They carry an end-to-end encrypted message that only the recipient can open.',
      },
      {
        q: 'Do I need a plan or an account?',
        r: 'No. Droplet is free and a username is enough: no phone number, no email.',
      },
      {
        q: 'Can I call without internet?',
        r: "On the same Wi‑Fi, yes. Calls don't hop from phone to phone like messages: you need the same Wi‑Fi, or internet on both sides.",
      },
    ],
  },

  'messaging-without-phone-number': {
    titre: 'Messenger without a phone number: chat with a username · Droplet',
    description:
      'A messenger with no phone number and no email: Droplet only asks for a username, never uploads your contacts, and encrypts everything end to end.',
    h1: 'A messenger without a phone number',
    chapo:
      "On Droplet, a username is enough. No phone number, no email, no address book uploaded: nobody needs to know who you are to write to you.",
    court: 'Without a phone number',
    lienAutre: 'Send messages without internet',
    sections: [
      {
        id: 'never-asked',
        titre: 'What Droplet never asks for',
        blocs: [
          {
            liste: [
              'Your phone number',
              'Your email address',
              'Your address book',
              'Your location, unless you send it yourself',
              'Advertising or tracking data',
              'Usage statistics',
            ],
          },
          'Droplet builds no profile of you. The details are in the [privacy policy](/privacy/).',
        ],
      },
      {
        id: 'adding',
        titre: 'How people add each other without a number',
        blocs: [
          {
            liste: [
              '**In person**: bring your phones close with Droplet open. The other person appears on their own.',
              '**By QR code**: have yours scanned, or scan theirs.',
              '**From a distance**: share your invitation link, or search for their username in the directory.',
            ],
          },
          'To make sure it is the right person, compare your **safety codes**. See [Security](/security/).',
        ],
      },
      {
        id: 'encryption',
        titre: 'End-to-end encrypted',
        blocs: [
          "A message only leaves your phone encrypted. The phones that relay it, like our server when it goes over the internet, only see a sealed envelope. **Nobody else reads your messages, not even us.**",
          "With Tor turned on, the directory doesn't even see your IP address.",
        ],
      },
      {
        id: 'on-your-phone',
        titre: 'Your messages stay on your phone',
        blocs: [
          'Your history lives on your device. To switch phones, create a backup encrypted with your password, or turn on the daily online backup, encrypted as well.',
          'For extra discretion: disappearing messages, view-once photos, chats locked with your fingerprint.',
        ],
      },
      {
        id: 'get-started',
        titre: 'Get started',
        blocs: [
          "Droplet is free, for Android 8 and later. Install it, pick a username, and that's it. It also works [without internet](/messaging-without-internet/).",
        ],
      },
    ],
    faq: [
      {
        q: 'Is there a messenger that works without a phone number?',
        r: 'Yes. Droplet only asks for a username: no phone number, no email address, and your address book is never uploaded.',
      },
      {
        q: 'How do I find someone without their number?',
        r: 'In person by bringing the phones close, by QR code, by invitation link, or by searching their username in the directory.',
      },
      {
        q: 'Can Droplet read my messages?',
        r: 'No. Messages are end-to-end encrypted: only you and the person you are writing to hold the keys.',
      },
      {
        q: 'What happens if I change phones?',
        r: 'Your messages are only on your phone. A backup encrypted with your password lets you get everything back on the new one.',
      },
    ],
  },
};

/** Le guide, et la langue dans laquelle il est réellement écrit. */
export function guide(langue: Langue, cle: CleGuide): { page: Guide; ecritEn: Langue } {
  if (langue === 'fr') return { page: fr[cle], ecritEn: 'fr' };
  return { page: en[cle], ecritEn: 'en' };
}

export function estGuide(cle: string): cle is CleGuide {
  return (CLES_GUIDES as string[]).includes(cle);
}
