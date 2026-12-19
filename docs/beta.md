# Bêta 7Trip : TestFlight et test interne Google Play

Étape 10 de la [roadmap](roadmap.md). La bêta utilise le profil EAS `staging` : builds de
store, API `https://api.staging.7trip.fr` et web `https://staging.7trip.fr`
(voir [deploiement.md](deploiement.md)). La production n'existe pas encore.

## État au 19 décembre 2026

Ce qui est déjà en place (vérifié en lecture seule) :

- **Projet Expo** `@jordan.olv/7trip` (`extra.eas.projectId` et `owner` dans `app.json`),
  identifiant `fr.seventrip.app` sur iOS et Android, scheme `seventrip`, version `1.0.0`.
- **Numéros de build gérés par EAS** (`appVersionSource: remote`, `autoIncrement`) : derniers
  envoyés iOS 7 et Android 4, les prochains seront 8 et 5.
- **Identifiants de signature sur EAS** : certificat de distribution et profil App Store iOS
  valables jusqu'au 1er novembre 2027, clé APNs (push iOS) ; keystore Android, clé FCM V1
  (projet Firebase `trip-13b84`) pour le push Android.
- **Variable fichier EAS** `GOOGLE_SERVICES_JSON` (secrète, environnements development,
  preview et production) lue par `app.config.ts`. Le profil `staging` n'indique pas
  d'environnement : EAS prend `production`, où la variable existe.
- **App Store Connect** : app 6829563950, groupes TestFlight « Team (Expo) » (interne),
  « Testeurs » (externe, lien public) et « T » (externe) ; informations de test remplies
  (description, e-mail de retour, contact et notes pour la revue bêta, sans compte de démo
  puisque l'inscription est libre). Builds 6 et 7 sur TestFlight, expirent fin janvier et
  mi-février 2027. Ils datent de novembre : il manque tout ce qui a été fusionné depuis.
- **Staging** : `https://api.staging.7trip.fr/v1/health` répond `ok` (base `up`), le web
  invité répond.
- **Historique EAS** : builds `staging` iOS et Android réussis en novembre, deux envois iOS
  réussis via `eas submit`, aucun envoi Android par EAS (le premier `.aab` est passé à la main
  dans la Play Console).

## Checklist

| | Dépôt | Comptes de Jordan |
|---|---|---|
| Identité de l'app | ✅ nom, slug, owner, projectId, bundle/package, scheme, version | — |
| Icône et splash | ✅ **icône provisoire** : « 7 » crème en Plus Jakarta Sans 800 italique sur vert sapin `#2F7A5D` (contraste 4,67:1), pour iOS, Android (adaptative et monochrome, glyphe dans la zone de sécurité), splash et favicon | ⬜ fournir le logo définitif avant la publication |
| Autorisations iOS | ✅ photothèque seulement, texte en français ; ni caméra ni micro ; Face ID retiré ; `ITSAppUsesNonExemptEncryption` à `false` (pas de question d'export à chaque build) | — |
| Autorisations Android | ✅ Internet, vibration, notifications, démarrage (rappels), stockage limité à Android 12 et moins ; caméra, micro et superposition retirés | — |
| Notifications | ✅ `expo-notifications`, jeton Expo lié au projectId, canal Android `default` | ✅ clés APNs et FCM V1 déjà sur EAS |
| Icône de notification Android | ✅ silhouette blanche du « 7 » (96 px), teinte vert sapin | — |
| Dépendances | ✅ alignées sur Expo 58.1.4 (`expo install --check` propre), voir plus bas | — |
| `eas.json` | ✅ profils `preview`, `staging`, `production` ; `submit.staging` (Play `internal` en brouillon, iOS `ascAppId`) | — |
| Envoi Android | ✅ rien à mettre dans le dépôt : la clé de compte de service se range sur EAS, pas de `serviceAccountKeyPath` | ⬜ compte de service Google Play (étape 1) |
| Envoi iOS | ✅ `ascAppId` ; `appleTeamId` inutile (l'équipe est connue des identifiants EAS) | ⬜ clé API App Store Connect sur EAS (étape 2) |
| Politique de confidentialité | ✅ texte à jour dans [confidentialite.md](confidentialite.md) | ⬜ URL de TestFlight à mettre à jour (étape 3) ; page web pour la production |
| Déclarations de données | ✅ préparées ci-dessous | ⬜ App Privacy et Data safety à remplir (étape 5) |
| E-mails du staging | — | ⬜ vérifier que le staging envoie vraiment les codes (étape 4) |
| Liens universels | ⬜ pas encore (production) | ⬜ capacité Associated Domains (production) |

## Actions de Jordan, dans l'ordre

1. **Google Play : compte de service pour `eas submit`.** Google Cloud Console, projet lié à la
   Play Console : créer un compte de service, puis une clé JSON. Play Console → Utilisateurs et
   autorisations → inviter l'e-mail du compte de service avec les droits de publication sur les
   canaux de test, pour l'app 7Trip. Enfin expo.dev → projet 7trip → Credentials → Android →
   `fr.seventrip.app` → « Service account key for Play Store submissions » : téléverser le
   JSON. Ne jamais le commiter (dépôt public).
2. **App Store Connect : clé API pour `eas submit`.** expo.dev → Credentials → iOS →
   `fr.seventrip.app` → « App Store Connect API Key » : téléverser la clé d'équipe déjà
   utilisée pour les builds (rôle App Manager suffisant). Sans elle, `eas submit -p ios`
   demande une connexion Apple ID ; la solution de secours est de mettre la clé dans
   `submit.staging.ios` le temps de l'envoi, sans la commiter.
3. **TestFlight : URL de la politique.** App Store Connect → TestFlight → Informations de test :
   l'URL actuelle pointe vers une ancienne version figée du fichier sur GitHub. La remplacer par
   `https://github.com/jordanolv/7Trip/blob/dev/docs/confidentialite.md` en attendant une page
   sur 7trip.fr.
4. **Staging : e-mails.** Vérifier dans Dokploy que l'API staging a `MAIL_TRANSPORT=smtp`,
   `SMTP_URL` et `MAIL_FROM` : sinon les testeurs ne reçoivent ni le code de vérification ni le
   mot de passe oublié.
5. **Play Console : contenu de l'app** (Règles → Contenu de l'app) : URL de la politique, accès
   à l'app (tout est accessible après une inscription libre), publicités (aucune), classification
   du contenu (questionnaire IARC), public cible (la politique dit 15 ans et plus), sécurité des
   données (voir plus bas), fonctionnalités financières (aucune : l'app note des dépenses entre
   amis, sans paiement). Une partie n'est exigée qu'avant la production, mais la Play Console
   bloque parfois le premier déploiement sur un canal tant que tout n'est pas rempli.
6. **Testeurs.** Play Console → Tester → Tests internes → Testeurs : créer une liste d'e-mails
   (comptes Google), copier le lien d'inscription. TestFlight : ajouter les testeurs au groupe
   « Testeurs » ou partager son lien public.
7. **Après chaque build** : déployer la version brouillon du canal interne dans la Play Console
   (étape 4 de la procédure) ; sur TestFlight, ajouter le build au groupe externe (revue bêta
   Apple pour le premier build de chaque version).

Rien à faire côté Firebase : l'app Android et la clé FCM V1 sont déjà en place.

## Procédure : build et envoi staging

Depuis `apps/mobile`, sur `dev` à jour, avec la CLI EAS connectée au compte `jordan.olv`
(`npx eas-cli@latest whoami`). Chaque build consomme un numéro (`autoIncrement`).

1. **Vérifications locales** : `pnpm --dir apps/mobile typecheck`, `pnpm --dir apps/mobile lint`,
   `pnpm --dir apps/mobile exec expo install --check`.
2. **Build Android** :

   ```bash
   npx eas-cli@latest build -p android --profile staging --non-interactive --no-wait
   ```

3. **Build iOS** : la CLI demande un terminal interactif pour les certificats, même avec la clé
   API. Sur le VPS, la passer par le script pty habituel, avec `EXPO_NO_CAPABILITY_SYNC=1` (la
   synchronisation des capacités par EAS échoue ; les capacités se règlent par l'API App Store
   Connect) :

   ```bash
   EXPO_NO_CAPABILITY_SYNC=1 npx eas-cli@latest build -p ios --profile staging --no-wait
   ```

   Répondre « non » à la configuration des notifications push : la clé APNs est déjà sur EAS.
4. **Envoi**, une fois les builds terminés (`npx eas-cli@latest build:list --limit 2`) :

   ```bash
   npx eas-cli@latest submit -p android --profile staging --latest --non-interactive
   npx eas-cli@latest submit -p ios --profile staging --latest --non-interactive
   ```

   On peut aussi ajouter `--auto-submit` aux commandes de build.
   - Android : la version arrive en **brouillon** sur le canal de tests internes. Play Console →
     Tests internes → modifier la version → Vérifier → Déployer. Les testeurs la voient en
     quelques minutes.
   - iOS : traitement Apple de 10 à 30 minutes. Ajouter le build au groupe interne s'il n'y
     arrive pas seul, puis au groupe externe (revue bêta pour le premier build d'une version,
     en général moins d'un jour) et partager le lien public.
5. **Contrôle sur téléphone** : inscription et code reçu par e-mail, création d'un voyage,
   invitation par lien, photo ajoutée aux documents (demande d'accès en français), notification
   reçue (autorisation acceptée, puis une action d'un autre participant).

## Testeurs internes

| | iOS (TestFlight) | Android (tests internes) |
|---|---|---|
| Qui | Interne : jusqu'à 100 utilisateurs de l'équipe App Store Connect. Externe : jusqu'à 10 000 personnes, par e-mail ou lien public | Jusqu'à 100 comptes Google, listés par e-mail |
| Revue | Aucune en interne ; revue bêta Apple pour le premier build de chaque version en externe | Aucune pour les tests internes |
| Installation | App TestFlight, puis l'invitation ou le lien public | Lien d'inscription, puis le Play Store avec le compte invité |
| Durée | Un build expire 90 jours après l'envoi | Pas d'expiration |
| Retours | Capture ou plantage depuis TestFlight, visibles dans App Store Connect | E-mail ou message (pas de canal intégré) |

Les testeurs utilisent le **staging** : leurs comptes et voyages vivent dans la base staging et
ne passeront pas en production.

## Déclarations de données

Tirées de [confidentialite.md](confidentialite.md) : pas de publicité, pas de mesure d'audience,
pas de pistage, rien n'est vendu ni partagé à des fins commerciales. Expo, Apple et Google ne
font qu'acheminer les notifications (prestataires).

**Apple, App Privacy** (« Données liées à l'utilisateur », finalité « Fonctionnalités de
l'app », aucune utilisée pour le suivi) :

| Catégorie Apple | Donnée 7Trip |
|---|---|
| Coordonnées → Nom | Nom affiché |
| Coordonnées → Adresse e-mail | E-mail du compte |
| Contenu utilisateur → Photos ou vidéos | Photos ajoutées aux documents |
| Contenu utilisateur → Autre contenu utilisateur | Voyages, planning, idées, sondages, dépenses, documents |
| Identifiants → ID de l'appareil | Jeton de notification (déclaration prudente, à trancher) |

**Google, sécurité des données** (collectées, non partagées, chiffrées en transit, suppression
possible) :

| Catégorie Google | Donnée 7Trip | Obligatoire |
|---|---|---|
| Informations personnelles → Nom | Nom affiché | Oui |
| Informations personnelles → Adresse e-mail | E-mail du compte | Oui |
| Photos et vidéos → Photos | Photos ajoutées | Non |
| Fichiers et documents | Documents ajoutés | Non |
| Informations financières → Autres | Dépenses et remboursements saisis | Non |
| Activité dans l'app → Autre contenu généré | Voyages, planning, idées, sondages | Non |
| Identifiants de l'appareil ou autres | Jeton de notification | Non |

Google demande aussi un **lien web de demande de suppression du compte** : la politique
(suppression dans l'app, ou par e-mail) peut servir, une page dédiée sur 7trip.fr est plus sûre
pour la production. Les journaux du serveur (adresse IP, gardés pour la sécurité) ne sont
pas utilisés pour autre chose ; leur déclaration reste à trancher.

## Dépendances

Les modules natifs du SDK 58 sont précompilés : un écart de versions entre eux a déjà fait
planter le build 6 au lancement. Avant chaque build, `pnpm --dir apps/mobile exec expo install
--check` doit répondre « Dependencies are up to date » ; sinon `expo install --fix`, puis
typecheck, lint et un test sur téléphone.

Alignées le 19 décembre 2026 : `expo` 58.1.4, `expo-router` 58.1.1, `react-native` 0.88.2,
`expo-file-system` 58.0.18, `expo-notifications` 58.1.12, `expo-secure-store` 58.0.4,
`expo-status-bar` 58.0.6, `react-native-screens` 4.31.0, `react-native-worklets` 0.13.3. Toutes
respectent le délai minimal de publication de pnpm, sans exception ajoutée dans
`pnpm-workspace.yaml`.

Écart restant, sans effet sur les builds : `pnpm peers check` signale
`@react-native/metro-config` 0.88.0 (dépendance de dev) quand `react-native` 0.88.2 attend
0.88.2. Il existait déjà avec 0.88.1 ; Expo n'utilise pas ce paquet pour le bundle.

## À refaire pour la production

- **Déployer la production** (API et web, voir [deploiement.md](deploiement.md)) : le profil
  `production` vise `https://api.7trip.fr`, qui ne répond pas encore.
- **Profil `submit.production`** dans `eas.json` (Play : canal `production` ou d'abord
  `internal` ; iOS : même `ascAppId`).
- **Politique et conditions** : publier la politique sur 7trip.fr (URL des fiches stores),
  ajouter un lien vers elle dans l'app (exigé par Apple), et écrire les conditions d'utilisation
  citées sur l'écran de connexion, ou retirer la mention.
- **Liens universels** : `ios.associatedDomains` (`applinks:7trip.fr`) et `android.intentFilters`
  avec `autoVerify`, capacité Associated Domains sur l'identifiant Apple, puis côté web
  `NUXT_APPLE_APP_ID` et `NUXT_ANDROID_SHA256` (empreinte de la clé de signature de la Play
  Console, pas celle d'EAS).
- **Logo définitif** : remplacer l'icône provisoire (fichiers de `apps/mobile/assets/images` :
  `icon.png` 1024 px opaque, `android-icon-foreground.png` et `android-icon-monochrome.png` avec
  le motif dans le cercle central de 61 %, `splash-icon.png`, `notification-icon.png` blanc sur
  transparent, `favicon.png`).
- **Fiches stores** : captures iPhone 6,9 pouces et téléphone Android, icône 512 px et image de
  présentation 1024 × 500 pour Google, description, mots-clés, URL d'assistance, catégorie
  Voyages, classification par âge.
- **Revue App Store** : la règle 1.2 (contenu créé par les utilisateurs) peut amener Apple à
  demander un moyen de signaler un contenu ou un participant ; le contenu n'étant visible que
  des membres invités, le préciser dans les notes de revue.
- **Notifications iOS** : vérifier sur un build TestFlight qu'une notification arrive bien
  (environnement APNs de production, appliqué à la signature).
- **Version** : `1.0.0` pour la première sortie ; ensuite, monter `version` dans `app.json` à
  chaque version publiée (les numéros de build restent gérés par EAS).
