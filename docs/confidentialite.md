# Politique de confidentialité de 7Trip

Dernière mise à jour : 6 décembre 2026

7Trip est une application pour organiser des voyages entre amis. Elle est éditée par Jordan
Olivier, à titre personnel. Contact : jordanolv.pro@gmail.com.

## Données collectées

- **Compte** : nom affiché, adresse e-mail, mot de passe (jamais stocké en clair : seule son empreinte Argon2id est conservée).
- **Voyages** : ce que les participants y saisissent, c'est-à-dire voyages, planning, sondages
  et votes, dépenses et remboursements, documents et photos ajoutés.
- **Notifications** : l'identifiant de notification du téléphone et son fuseau horaire, pour
  envoyer les rappels à la bonne heure, ainsi que les préférences de notification.
- **Technique** : journaux du serveur (adresse IP, date, requête) gardés pour la sécurité.

7Trip ne contient ni publicité, ni outil de mesure d'audience, ni pistage. Les données ne sont
ni vendues ni utilisées pour du profilage.

## Utilisation

Les données servent uniquement à faire fonctionner l'application : afficher le voyage aux
participants qui y ont accès, calculer les équilibres de dépenses, envoyer les e-mails du compte
(vérification, mot de passe oublié) et les notifications choisies.

Ce que tu ajoutes à un voyage est visible des autres participants de ce voyage, sauf les
éléments marqués comme personnels.

## Hébergement et prestataires

- Serveur et base de données : hébergés en France (OVHcloud).
- Notifications : transmises par Expo (Expo Push), puis par Apple (APNs) ou Google (Firebase
  Cloud Messaging). Pour chaque notification, Expo reçoit son titre, son texte, le jeton de
  livraison du téléphone et le lien de l'écran de l'application à ouvrir.
- E-mails : envoyés par un prestataire d'envoi d'e-mails.

## Conservation

Les données du compte sont gardées tant que le compte existe. Les autres données (notifications,
suivis d'envoi, etc.) suivent les durées décrites dans les paragraphes correspondants ci-dessous.

À la suppression du compte :

- **Effacé** : le compte lui-même (nom, adresse e-mail, empreinte du mot de passe), ses
  sessions et codes, les identifiants de notification de ses téléphones, ses documents privés,
  ses dépenses personnelles, ses budgets personnels et ses préférences de notification.
- **Conservé dans les voyages partagés** : pour que les comptes du groupe restent justes, le
  participant reste dans le voyage sous le nom « Ancien participant » et ses contributions
  partagées y restent visibles des autres participants : dépenses partagées et remboursements,
  idées, éléments du planning, sondages et votes, documents partagés (avec leurs fichiers). Ce
  que tu y as écrit n'est pas modifié et peut donc encore contenir des informations qui
  t'identifient (ton nom dans un libellé, une description, un titre ou un fichier, par exemple).
- **Voyages supprimés entièrement** : parmi les voyages auxquels le compte participe encore au
  moment de la suppression, un voyage où il ne reste aucun autre compte actif est supprimé avec
  tout son contenu, même s'il y reste des participants invités (sans compte).

Les fichiers stockés (documents privés, et tous les fichiers des voyages supprimés) sont
d'abord retirés de l'application, puis leur effacement du stockage est tenté juste après la
suppression du compte, au mieux et sans nouvelle tentative automatique : certains échecs peuvent
ne pas être détectés, et le fichier peut alors rester dans le stockage, sans plus apparaître dans
l'application. Si le stockage des fichiers est inclus dans les sauvegardes du serveur, une copie
d'un fichier effacé peut aussi subsister dans les sauvegardes réalisées avant son effacement, le
temps de leur conservation.

Pour les notifications :

- Les notifications destinées à ton compte et pas encore traitées sont supprimées avec le compte.
- Une notification traitée (envoyée, écartée parce qu'elle n'était plus utile, était désactivée
  ou n'avait aucun téléphone où arriver, ou en échec définitif) est gardée pour pouvoir examiner
  un problème d'envoi. Elle contient le nom du voyage, son texte et le lien de l'écran à ouvrir ;
  après la suppression du compte, elle n'est plus rattachée qu'à l'« Ancien participant ». Elle
  est effacée par une purge automatique du serveur, au premier passage réussi de cette purge
  après les 30 jours écoulés depuis son traitement, et non à une date fixe. Les voyages supprimés
  avec ton compte (voir plus haut) emportent toutes leurs notifications.
- Une notification en attente peut aussi être remplacée ou supprimée avant d'être traitée : par
  exemple, une modification du planning remplace la notification encore en attente sur le même
  élément, ou la supprime pour les personnes qui ne sont plus concernées.
- Les notifications destinées aux autres membres d'un voyage peuvent citer ton nom affiché ou
  des informations du voyage (dépense, remboursement, sondage, planning). Elles gardent leur texte
  d'origine, nom affiché compris, quand tu supprimes ton compte : celles encore en attente peuvent
  être envoyées ensuite, et toutes suivent la même purge, 30 jours après leur traitement.
- L'identifiant de notification de tes téléphones est effacé avec le compte. Pour chaque
  envoi vers un téléphone accepté par Expo, 7Trip garde aussi un court suivi d'envoi, sans lien avec le
  compte, qui contient cet identifiant et le numéro de suivi d'Expo. Ce suivi sert à lire la
  réponse d'Expo, qui indique seulement si Apple ou Google ont accepté ou refusé la notification,
  et non si elle est bien arrivée sur le téléphone. Il est effacé lors d'un contrôle réussi qui
  traite ce suivi : dès qu'une réponse est obtenue (acceptation, refus ou erreur), ou sinon une fois
  passées 20 heures. Un contrôle qui échoue (Expo injoignable ou en erreur) retarde cet effacement.
- Une notification déjà arrivée sur un téléphone y reste : 7Trip ne peut pas la retirer de
  l'appareil.

## Tes droits

Conformément au RGPD, tu peux accéder à tes données, les rectifier, les exporter ou demander
leur suppression en écrivant à jordanolv.pro@gmail.com. Tu peux aussi saisir la CNIL
(www.cnil.fr).

## Mineurs

7Trip s'adresse aux personnes de 15 ans et plus.
