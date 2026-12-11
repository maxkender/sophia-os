# Paie Mellow (depuis le 03/12/2026)

## Ce qui s'est passé

Le 03/12/2026, après un problème grave chez notre prestataire de paie, la paie des posteurs du Hub hors États-Unis
est passée de Ruul à Mellow.

- **676 posteurs actifs hors US** sont passés de `canal_paie = 'ruul'` à `'mellow'`. La liste d'avant est dans le
  réglage `mellow_bascule_0312`.
- **Posteurs US** (`hub_posteurs.pays_code = 'US'`, environ 41) : ils restent sur Ruul à 30 $ par semaine. Rien ne
  change pour eux et on ne leur parle jamais de Mellow (Mellow ne paie pas les cartes émises aux US). Leur salon
  Slack est #us-payments (réglage `us_payments_salon`).
- **Anciens posteurs Ruul inactifs** (environ 77) : non touchés, toujours `canal_paie = 'ruul'`.
- **Upwork** : inchangé.

Pourquoi : le texte donné aux posteurs est dans la réponse officielle « Why do I need a Mellow account? » (portée
`mellow`) et dans le document « The move to Mellow (03/12/2026) ».

## La règle

| `profiles.canal_paie` | Qui | Paie |
|---|---|---|
| `mellow` | Hub hors US | Chaque lundi via Mellow, pour la semaine finie, sans minimum. Les semaines déjà faites sont gardées. |
| `ruul` | Hub US seulement (plus les anciens inactifs) | Ruul, inchangé (minimum 50 € par paiement, toutes les N semaines). |
| `upwork` | Contrat Upwork | Milestone chaque semaine, inchangé. |

« Posteur du Hub » veut dire `canal_paie in ('ruul', 'mellow')` : pas de contrat Upwork, relance par email +
bandeau (jamais de DM Slack), Kill par la désactivation Hub, jamais dans la paie Upwork (0930, 0937).

## Où est l'état Mellow

- `mellow_posteurs` : une ligne par posteur suivi. Elle garde l'email invité, `invite_at`, `inscrit`,
  `profil_complet`, `verifie`, `carte` / `moyen_paiement`, `pret` / `pret_at`, `blocages`, `erreur` et `lu_at`
  (dernière synchro).
- `mellow_taches` : les lignes à payer. On y trouve `cle`, `semaine`, `source` (semaine, reste Ruul, bonus),
  `montant`, `statut` (`a_creer` → `creee` → `payee`, ou `erreur` / `annulee`) et `a_verifier`.
- `mellow_evenements` : le journal des appels et des webhooks Mellow.
- `mellow_relances` : les relances d'inscription envoyées.
- Réglage `mellow` : `company_id`, `service_id`, `devise` et `invitations_actives`.
- RPC de lecture (admin) :
  - `mellow_suivi()` donne l'étape de chaque posteur (pas invité → invité → inscrit → profil → moyen → prêt). Elle
    alimente la page Mellow, carte « Suivi Mellow des posteurs ».
  - `decisions_mellow(uuid[])` donne les pastilles Mellow de la liste du jeudi.
  - `plateforme_chiffres()` et `paie_resume_plateformes()` alimentent les compteurs.

## Les interrupteurs (tous OFF le 03/12 au soir, ne pas les allumer sans Max)

- `mellow.invitations_actives = false` : aucune invitation Mellow ne part.
- `mellow_parcours = "off"` : pas de relances d'inscription Mellow.
- `mellow_parcours_bienvenue = false` : pas de message de bienvenue Mellow.
- `slack_dm_posteurs = "off"` : pas de DM Slack aux posteurs.

## La paie du lundi

1. Page Mellow (`/admin/auto/mellow`), « Préparer le lot » : appelle `mellow_lot_preparer(semaine)`. Le lot reprend
   les semaines validées, le reste Ruul d'avant et les bonus. Les bonus Mellow (`bonus.canal = 'mellow'`, ou
   `'ruul'` pour un posteur passé à Mellow) entrent dans ce lot.
2. Les lignes « à vérifier » (au-dessus du plafond, calcul à voir) ne partent qu'après « Valider » (`mellow_tache_valider`).
   Les bonus entrent directement dans le lot, sans « Valider » (Max, 07/12, migration 0990).
3. « Aperçu du paiement » ne fait partir rien.
4. « Payer » part seulement après la confirmation de Max (total et nombre affichés). Rien ne paie tout seul.

Un posteur qui n'est pas prêt chez Mellow est mis en attente par Mellow. Sa ligne part quand son compte est prêt.

## Problèmes Mellow

Pour un problème avec Mellow lui-même (compte, vérification, carte, numéro fiscal, code SMS, retrait), on envoie le
posteur à **Mellow support** : le chat de l'appli Mellow ou support@mellow.io. Les autres sujets (posts, montant, une
semaine manquante) passent par Help sur le dashboard.

## Slack

| Salon | Pour qui |
|---|---|
| #mellow-posters | Posteurs Mellow. C'est l'ancien #ruul-posters, même id C0CA5SH59N0 ; Max le renomme. |
| #us-payments | Posteurs US payés par Ruul (id C0CP8EX0CUW). |
| #upwork-posters | Posteurs Upwork. |
| #posting-help | Questions sur les posts. |

## Join (join.vikstudios.com)

La plateforme se choisit d'après le pays de la candidature (`canalPaieJoin` : US → Ruul, sinon Mellow).

Pour un candidat hors US, l'étape de paie de la checklist n'est cochée que si :
- Mellow est prêt (`mellow_posteurs.pret`) ;
- ou la ligne `join_etapes` « ruul » a été notée pour Mellow (`valeur.paie = 'mellow'`).

Un ancien Ruul READY ne coche plus cette étape. Les rappels de Join gardent l'ancienne règle, pour que le passage à
Mellow ne déclenche aucun email.

## Les nouveaux posteurs (10/12, cohorte du 14/12)

Un nouveau : une candidature Join, jamais passé sur Upwork, aucune semaine payée nulle part (1066,
`mellow_posteurs_nouveaux`). Ses textes sont dans `_shared/mellow_nouveaux.ts` :
- jamais « we're moving our payments », « sorry for the extra step » ni « the weeks you've already done are kept » ;
- une seule consigne de contact : Help sur le dashboard ;
- ce que Mellow demande : le numéro fiscal (le numéro d'identité nationale dans la plupart des pays), pas besoin
  d'être indépendant ni d'avoir une entreprise, une carte Visa ou Mastercard.

Hongrie : Mellow demande l'adóazonosító jel (10 chiffres, API `tax-document-types`), et son aide (« Freelance and
taxes: Hungary ») dit qu'un freelance hongrois doit s'enregistrer comme entrepreneur individuel. La phrase « pas
besoin d'être indépendant » n'est donc jamais écrite à un posteur de Hongrie.

Où ces textes partent :
- la bienvenue de Join (« acces ») et ses rappels de paie ;
- les relances de la fonction mellow (action `relances`) pour un nouveau ; les anciens gardent leur texte ;
- le WhatsApp `mellow_setup_new_poster` (UTILITY, 24 langues, action `soumettre_modele_mellow_nouveau`) avec les
  rappels de paie de Join. Tant qu'il n'est pas APPROVED, le rappel reste un email seul. L'ancien modèle
  `mellow_payment_setup` parle du changement de prestataire et n'est jamais envoyé aux nouveaux.
- le bloc « Get paid » du dashboard : le bouton « Resend my Mellow invitation » (fonction mellow, action
  `renvoyer_mon_invitation`, une fois par heure, noté dans `mellow_evenements`). Il invite un posteur pas encore
  invité, ou renvoie par email le lien personnel de l'invitation : Mellow refuse une 2e invitation à la même adresse.

## Le cerveau (FAQ, support)

Migration 0938. Les textes d'avant sont sauvegardés dans le réglage `cerveau_avant_0938`.

- « Comment fonctionne Vik Studios » parle des trois plateformes.
- Ajouts :
  - le document « The move to Mellow (03/12/2026) » (audience tous) ;
  - une règle pour tous les bots, « Passage à Mellow du 03/12/2026 ».
- Les autres réponses Mellow sont de portée `mellow` (réponses officielles, chatbot_contexte, consignes « POSTEUR
  MELLOW » / « SLACK, POSTEUR MELLOW »).
- Le Poster Guide Notion (`guides_notion`) l'emporte sur tout. Il est recopié toutes les heures et ne parle encore que
  de Ruul : c'est à Max de le mettre à jour dans Notion.
