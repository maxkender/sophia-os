# Analyse du 2026-12-10 : sources à l'essai, puis mises à jour du lundi

Données : base de prod, lue le 10/12.
- **Sources :** les 51 sources passées par l'essai depuis le 13/11 (`comptes_reference.essai_depuis`).
- **Mises à jour :** les décisions du lundi (`bleo_sources_decisions`).
- **Imports :** les contenus importés par source et par semaine.
- **Réglages :** essai sur les 30 meilleurs posts ; verdict le lundi à 6 h 02, à partir de 10 posts mesurés (`source_performance`) ; tranches de 100 posts ; 8 mises à jour par jour (`lot_max`).

## En bref

- **Le tri marche.** 25 sources jugées : 16 tiennent, 9 non. Sur leurs posts de test, les verdicts collent presque toujours aux vues. Exemple : fremrag (alpha_male), 16 tests à 10 k sur 33.
- **Une erreur nette :** mindreva.uk (psychologiefaits) est jugée « ne tient pas ». Pourtant, 38 de ses 56 tests font 10 k (68 %, contre 56 % pour le label), et sa médiane en test est de 20 600 vues, contre 13 000 pour le label. Le verdict regarde le r médian, pas les 10 k.
- **Le délai vient surtout de l'attente du lundi.**
  - L'import est immédiat, et les premiers tests arrivent en 1 ou 2 jours.
  - Il faut 5 à 8 jours pour avoir 10 posts mesurés.
  - Le verdict tombe 6 à 13 jours après l'ajout de la source.
  - Aujourd'hui, 4 sources ont déjà de quoi tenir et attendent le 14/12 : frontline.history1 (r 3,5), histoiresansfiltre7 (3,3), deeppsychology8 (2,0), emmaproductivity_ (0,99 face au label).
- **Après « tient », la tranche suivante arrive vite** : dans la semaine du verdict, souvent le jour même. Mais seules les deux premières tranches rapportent :

  | Tranche | Importés | Gardés | Vues médianes chez la source |
  | --- | --- | --- | --- |
  | 1 (essai, 30 meilleurs) | 772 | 60 % | 127 000 |
  | 2 (100 suivants) | 611 | 40 % | 12 900 |
  | 3 | 325 | 20 % | 3 500 |
  | 4 | 102 | 2 % | 2 600 |

  Ensuite, la mise à jour du lundi ne ramène que les nouveaux posts du créateur. fremrag, par exemple : 0 à 3 posts par semaine.
- **La file des mises à jour est pleine depuis le 30/11.** Elle a de la place pour 8 sources par jour, soit environ 56 par semaine. Or il y avait 95 décisions la semaine du 30/11 (64 lancées) et 106 cette semaine (32 lancées au jeudi). Une décision non lancée n'est pas reportée : elle saute. Une partie de la place part dans des tranches 3 et 4 presque entièrement rejetées. Exemples : king.sokas, 92 importés et 0 gardé le 7/12 ; lena.psychologie, 100 importés et 0 gardé deux semaines de suite.
- **Le délai de 21 jours peut couper une bonne source qui n'a pas eu de créneaux de test.** deviens_indestructible (psychologiefaits) a 30 slideshows gardés, mais seulement 3 posts en 13 jours, tous à 10 k. Elle sera jugée « ratée (délai) » le 18/12 si rien ne change.

## alpha_male

- **7 sources essayées depuis le 15/11 :**
  - 2 tiennent : fremrag, épuisée après 34 posts, et behimdaily8 (130 posts, 98 gardés) ;
  - 3 ne tiennent pas : jco.mindset, daily.geez, trusttheprocces1 ;
  - 2 en cours depuis le 7/12 : disiplin.you et sztukaatrakcji.
- **Aucune source ajoutée entre le 20/11 et le 7/12.** D'où la semaine du 30/11 sans import.
- **Calendrier probable :** verdict des deux sources en cours le 14/12, tranche suivante le 14/12 ou dans les jours qui suivent, tests vers le 16-18/12.
- **Une source qui tient rapporte environ 130 posts en deux semaines, puis un filet.** Pour nourrir le label, il faut une ou deux sources neuves qui tiennent chaque semaine.

## À améliorer (à décider)

1. **Juger les essais chaque matin, pas seulement le lundi**, dès 10 posts mesurés.
   - **Gain :** 3 à 4 jours en moyenne pour toutes les sources, et jusqu'à 7 jours.
   - **Qui :** le moteur (`sources_essais_juger`, cron du lundi 6 h 02).
   - **Comment on saura :** délai entre l'ajout et le verdict (aujourd'hui 6 à 13 jours).
2. **Ne plus importer la suite d'une source dont la dernière tranche a gardé moins de 10 %.** On ne prendrait alors que ses nouveaux posts.
   - **Gain :** de la place dans la file (8 par jour) et des crédits Apify et Gemini.
   - **Qui :** le moteur.
   - **Comment on saura :** part des décisions lancées dans la semaine, et taux de gardés par tranche.
3. **Ajouter les 10 k au verdict** : une source tient si sa part de tests à 10 k dépasse celle du label, même avec un r médian sous 0,95.
   - **Exemple :** mindreva.uk.
   - **Qui :** le moteur.
4. **Ne pas couper au délai une source qui n'a pas eu ses créneaux.** Si elle a moins de 5 posts, la prioriser dans les tests au lieu de la déclarer ratée.
   - **Exemple :** deviens_indestructible, 3 posts sur 3 à 10 k.
5. **Côté labels : surveiller les sources neuves par label et par semaine** (alpha_male : 0 entre le 20/11 et le 7/12).
   - **Qui :** ops et éclaireurs.

Ce rapport ne changeait rien en production. La suite, ci-dessous, a été faite le jour même.

## Suite du 10/12 : 1, 2 et 4 faits, mindreva.uk relancée

Max : « fais 1, 2 et 4 (le jugement doit rester assez facile, on a pas bcp d'imports …), et relancer mindreva.uk non ? ». Migration `1055_sources_essai_quotidien_suite_epuisee.sql`.

- **1. Jugés chaque matin.** `sources_essais_juger` passe tous les jours à 6 h 02 (cron `sources-essais-juger`, avant : le lundi seulement).
  - Une source avec 10 posts mesurés et un bon r (au-dessus de 0,95, ou de son label) est levée le matin même.
  - La suite de son catalogue part aussitôt, comme pour un essai levé à la main.
  - **Pas plus sévère :** un essai qui échoue n'est jugé que le lundi, comme avant, avec les mêmes seuils. Une source a donc toujours jusqu'au lundi pour se rattraper.
  - **Demain matin, 11/12 :** frontline.history1, histoiresansfiltre7, deeppsychology8 et emmaproductivity_ devraient être levées, au lieu du 14/12.
- **2. Sources épuisées : seulement leurs nouveaux posts.** Une source est « épuisée » quand sa dernière tranche (20 imports ou plus dans la même semaine, import fini) a gardé moins de 10 % de ses slideshows. Hors essai seulement.
  - Le lot du matin la passe après les autres et ne lui prend que ses posts publiés depuis son dernier relevé, 10 au plus.
  - **Le 10/12 :** 20 sources, dont better.with.ava (0 gardé sur 100), lena.psychologie (0 sur 100), king.sokas (0 sur 92) et maya.muscu (9 sur 100).
  - **Ce qui reste à faire :** le filtre « nouveaux posts seulement » est dans la fonction d'import. Il ne sera en place qu'une fois la branche fusionnée sur main. D'ici là, une source épuisée prend ses 10 posts manquants les plus récents, au lieu de 100 par vues.
- **4. Le délai ne coupe plus une source sans créneaux.**
  - Passé 21 jours, l'essai reste ouvert tant que la source a encore de quoi être mesurée : un contenu à tester, ou un passage posé pas encore mesuré.
  - La fin reste garantie : à 42 jours, l'ancienne règle s'applique.
  - Dans la file à juger, les contenus des sources à l'essai qui attendent leurs mesures passent maintenant avant les imports frais, juste ce qu'il faut pour leurs 10 mesures. Le 10/12, après la migration : 7 sources, 30 contenus (deviens_indestructible : 4).
  - **Essai à blanc du tirage du 11/12 (annulé, rien d'écrit) :**

    | | Avant | Après |
    | --- | --- | --- |
    | Contenus prioritaires avec un test | 6 sur 25 | 19 sur 30 |
    | Passages de test des sources à l'essai | 73 | 112 |
    | Tests, sur 1 780 créneaux | 480 | 520 |
    | Récoltes | 1 276 | 1 236 |

    Le prix : 40 récoltes de moins sur 1 276 (3 %), le temps que ces sources aient leurs 10 mesures.
- **3. (part de 10 k dans le verdict) : pas fait,** comme demandé.
- **mindreva.uk :** essai levé à la main (`sources_essai_lever`). Ses 30 slideshows étaient tous gardés. Le relevé de son profil est parti à 10 h 19 : 64 slideshows de plus sont dans la file d'import, soit tout le reste de son catalogue.

Retour arrière : voir l'en-tête de la migration. Le plus simple pour le point 2 : mettre `suite_garde_min` à 0.
