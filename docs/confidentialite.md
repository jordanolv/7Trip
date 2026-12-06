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

Les données sont gardées tant que le compte existe. À la suppression du compte, les données
personnelles et les documents privés sont effacés ; dans les voyages partagés, le participant
devient « Ancien participant » pour que les comptes du groupe restent justes.

Pour les notifications :

- Les notifications destinées à ton compte et pas encore traitées sont supprimées avec le compte.
- Une notification déjà traitée (envoyée, ou écartée parce qu'elle n'était plus utile, était
  désactivée ou n'avait aucun téléphone où arriver) est gardée pour pouvoir examiner un problème
  d'envoi. Elle contient le nom du voyage, son texte et le lien de l'écran à ouvrir ; après la
  suppression du compte, elle n'est plus rattachée qu'à l'« Ancien participant ». Elle est
  effacée par une purge automatique du serveur, au premier passage qui suit les 30 jours écoulés
  depuis son traitement, et non à une date fixe. Si tu étais le dernier membre d'un voyage, ce
  voyage est supprimé avec ton compte, et ses notifications avec lui.
- Les notifications destinées aux autres membres d'un voyage peuvent citer ton nom affiché ou
  des informations du voyage (dépense, remboursement, sondage, planning). Elles ne sont pas
  modifiées quand tu supprimes ton compte : celles encore en attente peuvent être envoyées
  ensuite, et toutes suivent la même purge, 30 jours après leur traitement.
- L'identifiant de notification de tes téléphones est effacé avec le compte. Il peut rester
  dans le suivi des derniers envois jusqu'à ce qu'Expo ait confirmé leur remise, ou jusqu'à ce
  que ce suivi soit abandonné.
- Une notification déjà arrivée sur un téléphone y reste : 7Trip ne peut pas la retirer de
  l'appareil.

## Tes droits

Conformément au RGPD, tu peux accéder à tes données, les rectifier, les exporter ou demander
leur suppression en écrivant à jordanolv.pro@gmail.com. Tu peux aussi saisir la CNIL
(www.cnil.fr).

## Mineurs

7Trip s'adresse aux personnes de 15 ans et plus.
