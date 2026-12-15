# Multi-applications : Sophia + Unswipe (labels partagés)

L'OS fabrique des slideshows qui promeuvent une application. Jusqu'ici :
Sophia (culture générale). Désormais aussi : **Unswipe** (reprendre le contrôle
de son temps). Ce document est la référence du modèle et de son déploiement.

> **Le mode d'emploi court est dans `docs/applications.md`** (19/11) : le
> modèle en six phrases, le catalogue des applications, où vit quoi, ajouter
> une application, ajouter un label, et l'état d'Atala (quatrième application,
> course à pied, id `…0004`, migrations 0764 et 0765). Ce document-ci garde le
> détail du moteur.

## À lire d'abord (mise à jour du 17/11)

Sept choses ont changé depuis la rédaction de ce document :

1. **Le classement des contenus, c'est BLEO, plus la tierlist** (`bleo.mode =
   actif` depuis le 1/11, voir `docs/bleo.md`). La valeur d'un contenu est par
   contenu × langue (`bleo_valeurs`) et **n'a pas d'application** : elle est
   partagée par toutes les applications qui servent le contenu. L'application
   ne fait que filtrer le tirage (`contenu_pertinences.eligible`). Les rangs et
   budgets PAR APPLICATION décrits plus bas (`contenu_tiers_application`, 0270)
   ne sont lus que par la tierlist de secours.
2. **Plus de sélecteur d'application dans le menu latéral.** L'OS n'est pas
   cloisonné par application. Les pages qui affichent une application à la
   fois (Labels & applications, Pilotage, Statistiques, les prompts de
   Traduction & placement) portent un filtre « Application » en haut de page
   (`FiltreApplication`, même choix partagé qu'avant : `ApplicationContext`).
3. **Une application s'ajoute depuis l'écran** : Labels & applications →
   « Ajouter une application » (`creerApplication`). Elle naît inactive, toutes
   langues, avec ses deux prompts vides ; un prompt vide vaut prompt absent
   (pas de notation, activation refusée). Restent dans le code : sa ligne
   au catalogue (`catalogueApplications.ts`), sa liste de concurrents
   (`_shared/concurrents.ts`), son logo et sa couleur. Depuis le 19/11, la
   ligne dépliée d'une application (« Préparation ») dit ce qui lui manque,
   et un prompt marqué `[BROUILLON …]` bloque l'activation.

4. **Les retours des relecteurs natifs savent pour quelle application ils
   valent** (0751, 18/11). `corrections_natives.application_id` : NULL = une
   correction de LANGUE, qui entre dans la traduction (commune à toutes les
   applications, `corrections_natives_bloc`) et dans les règles natives de la
   langue ; remplie = une correction propre à une application (prise sur la
   slide de l'appli, de type placement, ou qui cite l'appli), donnée au seul
   placement de cette application (`chargerRetoursApplication`, à la suite du
   prompt maître). Rangée à l'insertion par un déclencheur, modifiable dans
   Relecture native → Corrections (« Vaut pour »).
   **Où le voir** (19/11) : Traduction & placement (`/admin/chaine`). Onglet
   Langues, le panneau d'une langue suit la chaîne en trois parties :
   « 1 · Traduction » (son prompt, ce que les relecteurs natifs y ajoutent, la
   localisation scolaire), « 2 · Placement » (par application qui sert la
   langue : son prompt de placement, le même dans toutes les langues et
   éditable d'ici, puis les retours natifs de cette langue sur sa slide, tels
   que le modèle les lit) et « 3 · Relecteurs natifs » (le tri des corrections
   et les règles de la langue : les sections de Relecture native, sur cette
   seule langue). Onglet Placement : pour l'application du sélecteur, son
   prompt, les mêmes blocs de retours, un par langue, et les angles par label.
   L'aperçu recopie `blocRetoursApplication` du moteur
   (`src/features/chaine/retoursApplication.ts`, un test tient les deux
   identiques) et lit comme lui les 40 retours les plus récents.
   En tête de l'onglet Langues, « Tout retenir » passe d'un clic toutes les
   corrections proposées en « retenue », toutes langues confondues, après
   confirmation (`retenirProposees`, par filtre et non par liste d'ids). Le
   bouton « Retenir les N proposées » d'une langue passe par la même fonction.
5. **Plus de fiches langue** (décision d'Adrien du 17/11). La page Fiches n'a
   plus que trois sortes (CTA, appli, label) ; le circuit de test « fiches »
   lit à leur place les règles et corrections des relecteurs natifs. Les
   lignes `bleo_fiches` de sorte `langue` restent en base, plus lues.

6. **Une application inactive peut recevoir les recrues** (0770, 19/11).
   Recruter et publier sont deux choses : une application « en préparation »
   (inactive, déjà servie par un label slideshow) est candidate au choix
   d'application d'un nouveau compte, et le reçoit si la cible
   `repartition_applications` lui donne une part. Le compte fait son warm-up,
   puis ne publie rien tant qu'elle n'est pas activée. Voir
   `docs/applications.md` § 6.
7. **Les recrues du site sont placées par le moteur** (19/11), comme toutes
   les autres : `hub-posteurs` n'envoie plus d'application à manage-users, et
   la page Allocation ne calcule plus de plancher ni de cible « impossible ».
   Voir `docs/hub-posteurs.md`.

**Un podz pour deux applications : à éviter.** Un original ouvert à une
seconde application ne voit réécrire que sa slide d'appli, et la valeur BLEO
est commune : les vues d'une application faussent le score de l'autre. Un
label et un podz par application (comme Fathomly, Kaja, that_girl_study).
**Exception décidée par Adrien le 24/11** : un label 100 % podz (images
finies) peut servir plusieurs applications quand CHAQUE post porte une slide
par application (@traceygreen589 : Atala et Artura). Voir § « Labels 100 %
podz de plusieurs applications ».

## 1. Le modèle

- **Les comptes portent des LABELS, pas des applications.** Identité d'un compte
  (bio, lien, persona) : Sophia, toujours.
- **Un label sert une ou plusieurs applications** (`label_applications`).
  **Angles de placement** par paire label × application (`angles_placement`,
  migration 0285 ; décision du 2026-10-13, qui revient sur celle du
  2026-10-08, statuts test / actif le 2026-10-14) : une consigne libre, ajoutée
  au prompt de placement de l'application pour les slideshows de ce label
  (ex. weird_alpha × Unswipe = « insister sur le côté … »). ACTIF = utilisé
  partout ; EN TEST = lu seulement par le test à blanc « contenus ». Sans
  angle actif : placement seul, prompt identique octet pour octet. Voir
  § « Angle de placement ». La pertinence ne le lit pas :
  `contenu_pertinences.angles` reste en base, toujours écrite à `null`.
  - **Aucune application cochée = disponible pour personne** (0330, 21/10).
    C'est ainsi qu'on met un label de côté sans rien supprimer (medical_study,
    faceless_study). Avant, un label sans ligne servait Sophia par héritage.
  - **Seuil de pertinence par label × application**
    (`label_applications.pertinence_min`, 50 par défaut, jamais moins) : à
    l'import, un contenu entre dans le pool d'une application si son score
    atteint le seuil le plus exigeant de ses labels, ou s'il entre en tier A
    ou mieux. Réglable dans Pilotage → Labels. Sophia n'a pas de seuil.
  - Label système (`hook`) et labels manuels (`labels.manuel`, ex. UGCV, jamais tirés) : aucune application.
  - Démarrer Unswipe = créer des labels **dédiés** cochés Unswipe seul. Ne pas
    retirer Sophia d'un label existant : tous ses comptes passeraient en 100 %
    Unswipe.
- **Sources et contenus ne sont plus rattachés à une application.** Un post
  TikTok importé une fois sert toutes les applications de ses labels.
  (`application_id` reste sur ces tables, figé à Sophia, pour les lecteurs
  historiques — bundles figés manage-users / papier-cm, persona, UGC vidéo,
  recrutement. Ne PAS le supprimer.)
- **Pertinence par contenu × application** (`contenu_pertinences`) : notée pour
  chaque application servie par les labels du contenu et dotée d'un prompt de
  pertinence (active ou non : un label coché pour Unswipe l'est exprès, et
  préparer le stock avant l'activation évite de perdre des contenus). Une
  application sans prompt n'est pas notée — jamais de repli sur le prompt
  Sophia. Une note par passage d'import (un appel modèle), Sophia d'abord.
  - `contenus.pertinence_score` = pertinence de la PORTE d'import = **max** des
    applications servies (identique au score Sophia pour un contenu Sophia seul).
    Un contenu n'est rejeté que s'il n'est pertinent pour AUCUNE application.
  - `eligible` = la note d'import calculée avec CE score passe le seuil
    (`elo_seuil_import`), ou import forcé. **Hors Sophia, il faut EN PLUS une
    pertinence ≥ 50** (`PERTINENCE_MIN_HORS_SOPHIA`, décision du 2026-10-09),
    import forcé compris : la note est dominée par les vues et la piste du
    compte source, un TikTok très vu passait hors sujet. Sophia : aucun
    plancher (son pool n'écarte que les lignes explicitement non éligibles).
    Un contenu hors Sophia sous le plancher pour TOUTES ses applications est
    rejeté dès l'étape 4 (aucun pool ne pourrait le servir). Effet indirect sur
    un compte mixte : une réserve Unswipe plus petite envoie plus de créneaux en
    repli Sophia (`repli_motif = reserve_vide`) — à surveiller. Le plancher
    vaut pour les lignes notées à partir du 2026-10-09 (0 ligne non-Sophia en
    base à cette date).
  - Pool **Sophia** : exclut seulement une ligne Sophia **explicitement** non
    éligible (pas de ligne = éligible : stock historique, créations manuelles,
    variations). Pool **autre application** : il FAUT une ligne éligible.
- **Prompts distincts par application** : `pertinence` / `placement_sophia`
  (Sophia, clés historiques), `pertinence_<slug>` / `placement_<slug>` (autres).
  Un prompt manquant pour une application non-Sophia = échec franc (jamais de
  repli silencieux sur le texte Sophia).
- **Tierlist et budget de passages : PAR APPLICATION (0270).** Chaque
  application a son rang, son budget, son cycle et sa mesure `m`, sur ses
  seuls posts : un post Unswipe ne consomme jamais le budget Sophia, et
  inversement. Sophia garde `contenus.tier & co` ; les autres applications
  vivent dans `contenu_tiers_application`, avec un tier d'entrée tiré de LEUR
  note d'import (voir `docs/tierlist.md` § « Par application »). Le rang
  Sophia d'un contenu partagé vient de la pertinence Sophia, plus du max.
  **Restent partagés** : le classement des comptes, l'ELO langue
  (`contenu_langues.score` / `nb_passages`, donc les variations), « déjà
  posté » (ordre des bandes de tirage) et l'écart de 7 jours entre deux
  applications sur un même contenu.
- **Deck placé** : Sophia reste dans `contenu_langues.slides` (inchangé). Les
  autres applications dans `contenu_langue_decks` (contenu × langue × variante),
  cuits à partir d'une base SANS placement (`slides_base` : OCR source, ou
  traduction propre de la langue écrite par ce chemin).
- **Concurrents, par application** (`_shared/concurrents.ts`,
  `motifConcurrentApplication`) :
  - Sophia : « vent now », « readup » (inchangé).
  - Unswipe : ceux de Sophia + les applis de temps d'écran — Unscroll, Opal
    (hors bijou / ongles / couleur), one sec (« one sec app », « onesec »),
    ScreenZen, AppBlock / AppBlocker, Clearspace (collés), Brick (« the
    brick », « brick app », « brick phone blocker » ; jamais « brick by
    brick »), Freedom (« freedom app », « Freedom blocks… »), Forest
    (« forest app » ou une ligne de titre « 3. forest »). Pas « jomo ».
    Mesuré sur les 77 212 slides du stock (2026-10-08) : aucun faux positif
    relevé avec ces conditions (sans elles : « brick by brick », « forest
    bathing », « a clear space », « freedom » au sens courant…) ; Unscroll est
    de loin le plus cité (97 slides, 82 contenus), puis Freedom (8), Forest (4),
    Brick (2).
  - micabo (0272) : ceux de Sophia + les applis d'étude de la table
    `concurrents` de micabo-os (19 noms au 2026-10-09 : Wilgo, Quizlet, Anki,
    Knowunity, StudySmarter, Studocu, Brainly, Gauth, Photomath, Turbo AI,
    StudyFetch, Revisely, Mindgrasp, Flashka, ElibroAI, Aistote, Nerdmask,
    Astra AI, PeECH), en mots entiers Unicode. « anki » jamais après « şu / o /
    bu / her » (« şu anki rekor » est du turc courant), « astra » jamais après
    « ad », « studysmarter » collé seulement. Mesuré sur les slides de
    micabo-os : Wilgo (83 slides), PeECH (29), Quizlet (11), ElibroAI (8).
  - **Position imposée** : comme pour Sophia, la première slide (hors
    couverture) qui cite un concurrent de l'application est la SEULE position
    permise du placement, même hors des 3 dernières slides ; le prompt demande
    de la remplacer entièrement. Elle est lue sur la base de la langue cible,
    sinon sur la base source (positions identiques entre langues). Sans
    concurrent : une des 3 dernières slides.
  - Une SEULE slide concurrente par contenu : une seconde slide qui cite un
    concurrent de l'application, ou une couverture qui en cite un, rend le
    contenu inéligible pour cette application (`ineligible`, en cache ; Sophia
    continue de le servir), de même qu'un deck dont la slide imposée serait la
    seule à porter du texte. Le nettoyage (`retirerConcurrent`) travaille
    LIGNE par ligne, puis phrase par phrase dans la ligne : sur un texte d'OCR
    coupé en lignes, une phrase ou une parenthèse à cheval sur deux lignes
    n'était retirée qu'à moitié (« (i use », « content worth your time /
    Open » d'une carte App Store incrustée). Mesuré sur le stock : un seul
    contenu a deux slides concurrentes, aucune couverture n'en cite. La slide
    imposée reste lisible pour le modèle, une variante qui cite un concurrent
    est rejetée, et le deck final repasse au nettoyage. Un deck en cache qui
    cite un concurrent est recuit.
  - Hashtags : ceux d'une ligne de langue sont PARTAGÉS par toutes les
    applications. Quand c'est le deck Unswipe qui les génère (ligne encore
    sans hashtags), sa base est nettoyée des concurrents d'Unswipe, pas
    seulement de ceux de Sophia ; le deck Sophia de cette langue les reprend
    tels quels. Assumé : retirer « forest app » du texte que voit le modèle des
    hashtags est sans danger pour un post Sophia. Aucun effet tant qu'aucun
    label ne sert Unswipe.
- **Répartition par compte : DEUX NIVEAUX.**
  1. **Le label** dit ce que le compte PEUT promouvoir : `label_applications`
     (aucune application cochée = personne), restreint aux applications actives,
     ciblant sa langue (`applications.langues`, `NULL` = toutes), et à Sophia
     seule pour un compte UGC.
  2. **La répartition du compte** (`comptes.parts_applications` jsonb,
     `{"sophia":70,"unswipe":30}`) choisit parmi ce que les labels permettent.
     - `NULL` (toute la flotte aujourd'hui, comportement inchangé) : 100 %
       Sophia si un label du compte sert Sophia ; sinon l'application (ou les
       applications, à parts égales) que ses labels servent et qui sont
       éligibles — un compte dont les labels ne servent QUE Unswipe publie
       100 % Unswipe sans aucun réglage.
     - **Explicite (non `NULL`) : règle stricte.** Seules les applications à
       part > 0 peuvent JAMAIS être publiées sur ce compte. Un compte réglé
       100 % Unswipe dont le label sert à la fois Sophia et Unswipe ne fait
       QUE de l'Unswipe : jamais de repli Sophia, même réserve Unswipe vide.
       La part d'une application à part > 0 inéligible va aux AUTRES
       applications à part > 0 (un 70/30 dont Unswipe est éteinte publie
       100 % Sophia), jamais à une application à 0 %. Si aucune application à
       part > 0 n'est éligible (inactive, langue non ciblée, aucun label ne la
       sert, compte UGC), `partsEffectives` rend `{}` : le compte ne publie
       rien ce jour-là, sort « non servable » avec une raison claire, et son
       quota ne baisse pas. Un compte mixte (Sophia 70 / Unswipe 30) garde le
       repli entre ses applications à part > 0.
  Tenue par **fenêtre glissante** (déficit) sur ses 10 derniers posts : en
  70/30, toute suite de 10 posts compte 7/3.
  Admin → Posters (ligne du compte dépliée) montre la carte « Répartition par
  application » dès qu'un label du compte sert une autre application que
  Sophia, y compris pour un compte 100 % Unswipe (pas de curseur : « Appliqué :
  Unswipe 100 % », ou en rouge « il ne publiera rien » avec TOUTES les causes :
  application désactivée, langue non ciblée — les deux à la fois dans l'état
  laissé par 0258 —, compte UGC), et dès qu'une répartition est enregistrée,
  même sur un compte dont les labels ne servent que Sophia. Elle reflète le
  moteur : plus aucune mention de repli Sophia quand la répartition donne 0 % à
  Sophia (aide dédiée, et avertissement dès que le curseur laisse Sophia à
  0 %), et le rouge « il ne publiera rien » quand aucune application à part > 0
  n'est éligible. Un compte Sophia pur sans répartition ne la voit pas.
- **Chemin historique** : un compte dont les parts effectives sont 100 % Sophia
  (le cas de tous les comptes tant qu'on ne règle rien) suit exactement le code
  d'avant — pas de fenêtre lue, pas de deck d'application.
- **Repli** : si l'application demandée ne peut pas être servie, le créneau
  passe sur Sophia et le passage le dit (`application_visee_id`, `repli_motif`)
  — SEULEMENT si Sophia a une part effective dans la répartition du compte
  (toujours vrai pour une répartition `NULL` dont un label sert Sophia). Une
  répartition explicite sans part Sophia n'a pas de pool Sophia (labels Sophia
  du moteur vides) : le créneau reste vide.
  Motifs : `reserve_vide`, `deck_ineligible` (base polluée par une pub Sophia,
  seconde slide ou couverture concurrente…), `deck_echec` (prompt manquant,
  placement impossible, traduction en échec, panne…), `budget` (la nuit a
  dépassé son budget de cuisson des decks non-Sophia : aucune nouvelle cuisson après 60 s de lot, arrêt de toute cuisson à 90 s).
  Pilotage les affiche. Un compte qu'aucun repli ne peut servir (labels 100 %
  Unswipe, Unswipe inactive ; ou répartition explicite à 0 % Sophia) ne baisse
  pas son quota et sort de la chaîne du drain, pour ne pas bloquer les autres
  — sauf si seul le budget de cuisson a manqué : il reste alors dans la
  chaîne, et un lot suivant (budget neuf) le reprend. Sa raison précise
  (« Compte 100 % Unswipe : Unswipe est désactivée… », « … ne cible pas la
  langue de ce compte… », réserve vide, deck refusé ou en échec avec la raison
  du dernier deck, budget ; pour une répartition explicite, « Répartition
  Unswipe 100 % : réserve Unswipe vide pour ses labels. Pas de repli Sophia :
  la répartition du compte lui donne 0 %. », ou « aucun label de ce compte ne
  sert Unswipe ») est écrite dans `assignation_journal` (0267) ; le panneau
  Minuit la lit. Sans ligne de journal, son diagnostic reconnaît lui-même un
  compte sans repli Sophia (aucun label ne la sert, ou sa répartition lui
  donne 0 %), et compte le pool Sophia d'un compte mixte sur ses seuls labels
  qui servent Sophia. Une recharge (post révoqué) ne ressert l'application du
  post que si la répartition explicite lui laisse une part ; sinon le créneau
  suit la répartition. Sonde du schéma illisible : un compte dont la
  répartition demande une autre application que Sophia lève (rejoué), jamais
  servi en Sophia.
- **Journal de la nuit (`assignation_journal`), pour TOUS les comptes** : le
  drain de minuit écrit désormais le verdict de chaque compte qu'il traite,
  Sophia compris (avant, seule l'assignation globale l'écrivait, et minuit
  passe par le drain). Le bouton « Pourquoi » du panneau Minuit affiche donc,
  pour un compte Sophia incomplet aussi, la raison de la nuit (« 1/2 créé(s).
  <diagnostic du pool> ») ou « Minuit a échoué sur ce compte : … » au lieu
  d'une raison reconstituée sur l'état courant. Les posts, decks et quotas
  Sophia ne changent pas : seul ce texte change. Une assignation TEST n'écrit
  rien ; une assignation forcée (recharge posteur, révocation, post de plus)
  garde le verdict de la nuit et ne l'écrit que s'il manque ; une
  réassignation manuelle ordinaire le remplace.
- **Rappels J+7** : un rappel recopie les slides de sa source, pub comprise.
  Il n'est pas programmé si les labels actuels du compte ne servent plus
  l'application de la source (compte passé en « Unswipe seul » avec une
  source Sophia), ni — deux niveaux — si sa répartition explicite ne donne
  plus de part effective à cette application (`partsEffectives` sur les
  applications servies par ses labels : un compte réglé 100 % Unswipe ne
  rejoue pas un ancien post Sophia). Répartition `NULL` : règle d'avant, sans
  lecture du catalogue des applications (la répartition du compte, elle, est
  lue : une ligne `comptes` par compte à rappel). Refus noté dans les erreurs
  de l'étape, la source reste candidate. Un rappel DÉJÀ posé avant le
  changement de labels ou de répartition reste en place (voir § 3, étape 6).
- **Même contenu, deux applications** : autorisé, y compris sur le même compte,
  mais pas à moins de 7 jours d'écart (stats et doublons TikTok).
- **Unswipe = slideshows classiques uniquement** : un compte UGC reste Sophia.
- **Filtre « Application »** (en haut des pages concernées ; avant le 17/11 :
  un sélecteur dans le menu latéral) : filtre les prompts, les stats et la
  réserve. Plus les labels, sources, contenus ni comptes.
- **Choix à la création d'un compte** (admin, Head of Ops, DM, HM : c'est le
  créateur qui est associé à une application, pas son recruteur). On ne
  choisit PAS le label : on choisit seulement l'**application du compte**
  (bloc « Application du compte », `ChoixApplicationsCreation`, dans les
  formulaires de création de Posters, de la fiche d'un créateur sans compte et
  de /embauche). Une CARTE cliquable par application ACTIVE (Sophia d'abord),
  AUCUNE cochée d'avance : « Créer » sans choix affiche « tu dois choisir
  l'application » et n'envoie rien (catalogue en lecture ou illisible :
  choix exigé aussi, jamais Sophia d'office). Le bloc n'apparaît qu'à partir
  de deux applications actives,
  pour un compte perso seulement, jamais pour un HM UGC AI vidéo. Le label est
  ensuite tiré par manage-users :
  1. File des créateurs DE CETTE APPLICATION pour la langue du compte
     (`reglages.file_labels_comptes.par_application[slug].par_langue[langue]`),
  2. puis sa file générale (`par_application[slug].items`),
  3. sinon le choix ÉQUILIBRÉ parmi les labels qui servent cette application
     (cochée dans `label_applications` ; la colonne
     historique `labels.application_id` n'est plus lue) : sans hasard, la
     langue du compte suit la part de chaque label (√stock × performance des
     28 derniers jours rapportée à la langue des posts, part plafonnée à 1/2),
     jamais 3 fois le même label sur 4 comptes de la langue, et pas celui du
     dernier compte tant qu'un autre est en retard
     (`_shared/choix_label_equilibre.ts`, chiffres lus par
     `stats_choix_label_creation`, migration 0275 ; si la lecture échoue,
     repli sur l'ancien « moins utilisé »).

  Contrat du corps (inchangé) :
  - Sophia → AUCUNE clé de plus : corps d'avant à l'octet près, donc même
    résultat qu'aujourd'hui (File Sophia de la langue, puis File générale
    Sophia, puis choix équilibré parmi les labels Sophia). Toutes les embauches
    d'aujourd'hui passent par là ;
  - autre application → `parts_applications = { <slug>: 100 }`, jamais
    `label_id` (le front ne l'envoie plus). Répartition exclusive : le compte
    ne publie que pour cette application, sans repli Sophia, et n'est jamais
    UGC ;
  - 409 `NO_LABELS_APPLICATION` si aucun label ne sert l'application. Le
    formulaire bloque l'envoi avant : « Aucun label slideshow ne sert <App> »
    (à cocher dans Pilotage → Labels). Une application qui ne cible pas la
    langue du compte donne une information, pas un blocage ;
  - compte CM ou UGC vidéo → 400 `CHOIX_COMPTE_INCOMPATIBLE`. Après la
    création, la répartition se change sur la carte du compte (admin).
- **File des créateurs par application** (page Allocation ; avant : Réglages
  → « Warmup & file de labels ») : un sélecteur d'application (actives et en
  préparation, Sophia par défaut ; ajout par nombre de comptes et affichage
  par groupes depuis le 19/11, voir `docs/applications.md` § 6) choisit
  la File éditée (`par_application[slug]`, file générale + files par langue,
  même ergonomie qu'avant). Les labels proposés à l'ajout sont ceux qui
  servent l'application choisie ; une entrée déjà en File dont le label ne la
  sert plus est signalée (badge « ne sert pas <App> »), pas masquée. La case
  « Compte UGC » n'existe que pour Sophia. La tranche Sophia s'écrit exactement
  comme avant (`par_application.sophia` ET la file racine `items` /
  `par_langue`, que lisent les lecteurs historiques).

## 2. Schéma (migration 0256, additive)

| Objet | Rôle |
|---|---|
| `applications.langues text[]`, `applications.actif bool` | langues ciblées (`NULL` = toutes), interrupteur |
| `label_applications(label_id, application_id, angle)` | applications servies par un label ; `angle` : obsolète depuis 0285 (plus lue ; une écriture non vide est refusée par un déclencheur) |
| `angles_placement(id, label_id, application_id, texte, statut, created_by)` (0285) | angles de placement d'une paire label × application : `statut` `actif` (au plus un par paire, index unique partiel) ou `test` ; ajout par `ajouter_angle_placement(label, application, texte, actif)`, activation par `activer_angle_placement(id)` (une transaction chacune) |
| `contenu_pertinences(contenu_id, application_id, score, raison, note, eligible, angles, prompt_cle)` | pertinence par application (`angles` : toujours `null`) |
| `contenu_langue_decks(contenu_langue_id, contenu_id, langue, application_id, variante, statut, raison, slides, placement)` | deck placé hors Sophia (`statut` : `pret` / `echec` / `ineligible` ; `placement.angle` : angle utilisé, absent sans angle) |
| `contenu_langues.angle_placement` (0279) | angle utilisé pour poser Sophia sur ce deck (NULL = sans angle, ou posé avant 0279) |
| `passages.application_id` (défaut Sophia), `passages.application_visee_id`, `passages.repli_motif` | application promue, repli |
| `posts.application_id` (défaut Sophia) | copie pour les pages posteur/admin |
| `comptes.parts_applications jsonb` | répartition ; écriture réservée admin (trigger) |
| vue `label_application_reserve` | réserve par label × application |
| vue `stats_posts` + colonne `application_id` (en fin) | stats par application |

Migration 0270 (tiers par application, additive ; parties A puis B) :

| Objet | Rôle |
|---|---|
| `contenu_tiers_application(contenu_id, application_id, tier, passages_prevus, tier_cycle, tier_maj_at, tier_rapport)` | tier d'un contenu pour une application hors Sophia (CHECK `<> Sophia`, RLS admin) |
| vue `contenu_application_tier_etat` | avancement par contenu × application, sur ses passages ; tier d'entrée paresseux tant qu'aucune ligne n'est écrite ; aucune ligne pour un posteur (note et éligibilité réservées à l'admin) |
| vue `contenu_application_a_requalifier` | ses cycles terminés |
| `tier_initial_note(numeric)`, `passages_du_tier(text)` | miroirs SQL de `tierInitialDepuisNote` / `PASSAGES_PAR_TIER` |
| `contenu_tier_etat` (modifiée) | ne compte plus que les passages Sophia (preuve d'invariance dans la migration) |
| `label_application_reserve` (modifiée) | restants propres à chaque application : les réserves ne se recouvrent plus |
| `reglages.tierlist_applications_dernier_run` | trace de l'étape de minuit `tierlist_applications` |

Constantes : Sophia = `00000000-0000-4000-8000-000000000001`,
micabo = `00000000-0000-4000-8000-000000000002` (supprimée en 0257, recréée
INACTIVE en 0272), Unswipe = `00000000-0000-4000-8000-000000000003` (0258),
Atala = `00000000-0000-4000-8000-000000000004` (0764, INACTIVE), Artura =
`…0005` (0846), Calyra = `…0006` (0879), Bovary = `…0007` (1106,
INACTIVE). La liste de
référence est le catalogue (`src/features/moteur/catalogueApplications.ts`).

Logique pure partagée : `src/features/moteur/multiApp.ts` (tests vitest) et sa
copie Deno `supabase/functions/_shared/multi_app.ts` (synchro testée). Lectures
base : `supabase/functions/_shared/applications_moteur.ts`, qui sonde la
présence de 0256 et retombe sur le comportement 100 % Sophia si la migration
n'est pas passée. Une panne n'est JAMAIS prise pour une absence (Edge, et
front : `estErreurSchemaAbsent`) : tout 5xx et les codes PGRST000 à PGRST003
(dont le 503 PGRST002 « Could not query the database for the schema cache »)
rendent la sonde « illisible ». Seuls
comptent comme absence les codes 42P01, PGRST205, 42703, PGRST204, un 404, ou
un message explicite (« relation / column … does not exist », « Could not find
the table / … column »).

## 3. Déploiement (ordre impératif)

Les fonctions Edge se déploient au merge sur `main` ; les migrations se passent
à la main (SQL Editor ou MCP), hors fenêtres nocturnes (21:50–23:15 UTC,
03:55–04:15 UTC).

1. ✅ (2026-10-02) **Appliquer 0256 AVANT le merge** (additive : rien ne change pour le code en
   place). Filet de sécurité si l'ordre est inversé : le code sonde le schéma
   (lecture GET de `label_applications`, `applications.langues/actif`,
   `passages.application_id`) et reste sur le chemin 100 % Sophia tant que
   0256 manque. Une sonde illisible (réseau, 5xx) n'est pas une absence :
   l'assignation relit alors directement `label_applications` pour les labels
   du compte (deux essais). Tous ses labels servent Sophia → chemin d'avant,
   inchangé. Un label qui ne sert pas Sophia (compte 100 % Unswipe ou mixte),
   ou une relecture elle aussi en panne → le compte part en échec et sera
   rejoué (rattrapage de 4 h), sans baisse de quota et sans jamais recevoir un
   deck Sophia. Ce dernier cas vaut aussi pour un compte Sophia pur : c'est le
   seul écart avec le code d'avant, limité à une panne qui couvre la sonde et
   la relecture (1 à 2 s) puis cesse avant les lectures du pool — sans savoir
   ce que servent ses labels, le servir en Sophia serait parier. La révocation
   ADMIN d'un post lève de même (à rejouer) sur une sonde illisible, avant
   toute écriture : prise pour Sophia, elle rejetterait le slideshow d'un post
   Unswipe pour toute la flotte. De même, un compte qui demande une autre
   application, un import ou un deck échouent et sont rejoués — sans bascule
   silencieuse vers Sophia.
2. **Merger** la branche (Edge auto-déployées, front Vercel). Sophia tourne à
   l'identique : aucun compte n'a de répartition, aucun label ne sert Unswipe.
   Vérifier la nuit suivante : même volume de posts (~280/jour), pas de pic de
   quotas baissés.
3. **Admin → Sources → @barevanillascent → « Oublier ce compte » → « Tout
   supprimer »** (supprime les images micabo du stockage ; la source est visible
   sans filtre depuis le merge), puis **appliquer 0257 depuis le SQL Editor**
   (purge micabo, Hook unique, unicités globales). Rattrapage des ~950 médias
   Hook inclus.
4. **Appliquer 0258** : Unswipe créée INACTIVE, sans langue. À ce stade,
   Unswipe = 0 % partout : aucune application inactive n'est jamais choisie,
   aucun label ne la sert, aucun compte n'a de part.
5. Relire / compléter `pertinence_unswipe` et `placement_unswipe` (Réglages →
   Prompts, sélecteur sur Unswipe). Les brouillons de 0258 sont alignés sur
   l'enveloppe du code (slide imposée par le code, quelle que soit l'appli
   citée — Vent Now et Readup compris ; longueur comparable à la slide
   remplacée ; mention indirecte en mode instructif) et leurs exemples
   n'affirment aucune fonctionnalité (ni blocage, ni limite, ni chiffre), mais
   le pitch (fonctionnalités, chiffres réels) reste à écrire.
6. **Quand on décide de démarrer** : Pilotage → carte « Applications » →
   Unswipe → « Langues ciblées » (sans langue, aucun compte ne publie
   Unswipe) ; créer des labels dédiés cochés Unswipe seul (ne pas décocher
   Sophia d'un label existant) ; lancer le rattrapage de pertinence Unswipe du
   stock ; puis activer Unswipe (l'activation est refusée tant que les deux
   prompts sont vides). Commencer par 1 ou 2 comptes et vérifier le lendemain.
   **Compte existant passé en « Unswipe seul »** : supprimer d'abord ses
   rappels J+7 à venir non publiés (`passages` avec `est_rappel = true`,
   `date_publication_prevue` > aujourd'hui, et leurs posts) — posés avant le
   changement de labels, ils rejoueraient un post Sophia, pub comprise. Le
   plus simple : démarrer avec des comptes neufs.
7. Posters : régler la répartition des comptes concernés (défaut 100 % Sophia).
   Une répartition qui laisse Sophia à 0 % coupe le repli Sophia du compte,
   même si son label sert Sophia : réserve Unswipe vide = aucun post ce
   jour-là (non servable, quota intact). Garder une part Sophia pour garder
   le repli.

### Tiers par application (0270) — ordre impératif

Préalable : Unswipe (et toute application non-Sophia) **INACTIVE** — la partie
B de 0270 refuse de s'appliquer sinon.

1. **Merger** la PR (Edge et front). La sonde 0270 répond « absent » : aucune
   autre application n'est servie (repli Sophia, motif `reserve_vide`, raison
   « migration 0270 non appliquée »), l'étape de minuit écrit
   `{etat: "absent"}`, la carte Applications refuse l'activation. Sophia est
   identique : aucun passage non-Sophia ne peut naître, et TOUT import pose
   le rang Sophia comme avant (« historique », depuis la porte), même pour un
   contenu dont un label servirait déjà Unswipe — le rang Sophia « partagé »
   (pertinence Sophia) ou absent (« hors Sophia ») n'existe qu'une fois 0270
   appliquée ; une sonde illisible fait rejouer le pas d'import. L'étape de
   minuit `tierlist_applications` passe en DERNIER, après le lancement du
   drain, l'upscale et les variations : l'ordre et le moment des étapes Sophia
   sont ceux d'avant. Nuit suivante : ~280 posts, bloc tierlist habituel, pas
   de pic de quotas baissés, `tierlist_applications_dernier_run.etat =
   "absent"`.
2. Hors des fenêtres de nuit, de préférence à une heure calme et pages admin
   Pilotage / Réserve fermées, noter les chiffres d'AVANT (`select count(*),
   sum(restants) from contenu_tier_etat` ; `select count(*) from
   contenu_a_requalifier` ; `select * from label_application_reserve` ;
   `select count(*) from passages where application_id <> '…0001'` → 0), puis
   appliquer **0270a puis 0270b** (MCP `apply_migration`, deux appels :
   `0270a_tiers_application_table`, `0270b_tiers_application_vues` ; ou SQL
   Editor, une exécution par partie, puis l'insert de trace de l'en-tête du
   fichier). La partie B prouve l'invariance Sophia AVANT de remplacer quoi
   que ce soit (copies temporaires « avant » contre définitions « après » ;
   ≈ 2 s au calme, davantage sous charge, sans bloquer personne), annule tout
   au moindre écart, puis installe les deux vues Sophia en dernier : verrou
   exclusif tenu quelques millisecondes, obtenu en 2 s au plus par vue (sinon
   B échoue sans rien appliquer : la rejouer). Pendant cette attente, une
   lecture de ces vues attend derrière (au pire ≈ 4 s, sous les 8 s de
   statement_timeout). Chaque partie est **rejouable** telle quelle (appel
   MCP expiré après le COMMIT, doute) ; pour savoir ce qui est passé :
   `to_regclass` de `contenu_tiers_application`,
   `contenu_application_tier_etat`, `contenu_application_a_requalifier`.
3. Après : mêmes chiffres (à l'activité près), `select count(*) from
   contenu_application_tier_etat` → 0, pas d'`anon` dans les droits de la
   table `contenu_tiers_application` ni des deux vues par application (les
   deux fonctions pures `tier_initial_note` / `passages_du_tier` gardent
   EXECUTE pour PUBLIC, donc anon, EXPRÈS : comme `application_id_sophia()`,
   une fonction appelée par une vue est vérifiée avec les droits du LECTEUR,
   et les retirer à PUBLIC casserait `label_application_reserve` pour les
   lectures directes — sans risque, elles ne lisent aucune donnée),
   `schema_migrations` porte 0270a et 0270b. Sous 5 min, la sonde Edge passe à
   « prête ». Nuit suivante : Sophia identique,
   `tierlist_applications_dernier_run = {etat: "pret", applications:
   {unswipe: {examines: 0, …}}}`.
4. Seulement ensuite : langues ciblées, labels dédiés, **rattrapage de
   pertinence Unswipe** (il note désormais avec la piste du compte source,
   comme l'import), puis activation (§ 6 ci-dessus).

Ordre inverse (0270 avant le merge) : sûr tant qu'Unswipe reste inactive (B
refuse sinon), mais l'ancien front laisserait l'activer : déconseillé.

**Droits des vues par application.** `contenu_application_tier_etat` (et
donc `contenu_application_a_requalifier`) expose la note et l'éligibilité de
`contenu_pertinences`, table réservée à l'admin : un utilisateur connecté
NON admin (posteur) n'y lit aucune ligne. L'admin, l'Edge (`service_role`)
et les lectures directes voient tout. `contenu_tier_etat` garde, elle, le
SELECT `anon` hérité de 0237 (ses voisines l'ont perdu en 0253/0254) : 0270
ne touche pas à ses droits (Sophia identique). À trancher par le
propriétaire ; si personne ne la lit en anon, une migration séparée :
`revoke select on public.contenu_tier_etat from anon;`.

**Retour arrière.** Revenir sur le CODE après 0270 avec une application
non-Sophia active la resservirait sans limite (l'ancien code lit
`contenu_tier_etat`, désormais filtré sur Sophia) : **désactiver d'abord
toute application non-Sophia**, et ne jamais la réactiver avec ce code.
Revenir sur 0270 : `docs/sql/0270_retour_arriere.sql` (même préalable, le
script refuse sinon). Il remet `label_application_reserve` (0266) et
supprime les vues par application, mais GARDE le filtre Sophia de
`contenu_tier_etat` : neutre sans passage non-Sophia, il empêche sinon les
passages Unswipe de revenir dans le budget et le `m` de Sophia, et laisse la
partie B rejouable (sa preuve compare alors filtré contre filtré — testé
avec 30 passages non-Sophia en base). La table et les fonctions restent,
leur suppression (en commentaire) perd les tiers des autres applications.

`manage-users` et `papier-cm` tournent sur des bundles figés : ils continuent
de lire `application_id` (toujours Sophia) et n'ont pas besoin d'être
reconstruits pour cette évolution.

### micabo (0272) — préparation, aucun effet visible

micabo revient comme troisième application, pour reprendre les comptes et le
stock de micabo-os. Ce qui est en place :

- le motif de concurrents `micabo` (`_shared/concurrents.ts`, § 1), déployé
  avec les Edge au merge — inerte tant qu'aucun deck micabo n'est cuit ;
- 0272 : l'application (id `…0002`, langues fr / tr / de / es, INACTIVE) et
  ses deux prompts, repris de micabo-os en production (v2) et adaptés à
  l'enveloppe de Sophia (voir l'en-tête de la migration). Sans label qui la
  sert, rien n'est noté ni publié pour elle. **Ne plus rejouer 0257** : elle
  la supprimerait de nouveau, prompts compris.

- le label `classic_study` (slug `classic-study`, créé le 2026-10-09, vide) :
  sa ligne `label_applications` (micabo seul) a été posée dans la même
  instruction que le label, et **`labels.application_id` vaut micabo**, pas
  Sophia. Ce n'est pas un oubli : le bundle figé de `manage-users` ne tire ses
  labels (files et repli « label le moins utilisé ») que parmi ceux dont
  `labels.application_id` est Sophia — un label micabo vide serait sinon le
  « moins utilisé » et partirait sur une recrue Sophia (§ 4.1). Ne pas le
  remettre à Sophia.

- les créateurs et leurs comptes TikTok (2026-10-09, scripts
  `docs/sql/micabo_*.sql`) : 22 logins `x@sophia.com` recopiés de micabo-os
  (même id, même mot de passe, profil complet, aucun HM, aucun changement de
  mot de passe imposé) ; 4 créateurs déjà sur Sophia gardent leur login, ses
  comptes micabo y sont rattachés ; Eva (seul compte vidéo AI UGC, @eva.learn)
  reste dans micabo-os. 27 comptes TikTok recopiés **en sommeil**
  (`is_active = false`, sans label, warmup déjà fini) : ni vus ni servis.
  Le schéma privé `migration_micabo` garde la correspondance des ids et l'état
  micabo de chaque compte (`actif_micabo`, `labels_micabo`) pour le réveil ;
  les mots de passe chiffrés en ont été purgés.

- le stock de deux sources (2026-10-10, `docs/sql/micabo_4_import_stock.sql`
  + fonction temporaire `reprise-micabo`, `docs/reprise-micabo/`) :
  @luna.study4 (label `medical-study`, 59 contenus) et @jeena_study_tips
  (`classic-study`, 34). Sources recréées (même id), contenus validés au rang
  Sophia neutre (D / 0), pertinence micabo éligible quelle que soit la note,
  tier micabo et **cycle micabo en cours** repris (50 publiés dans le cycle,
  70 restants), 703 passages publiés recopiés (`resolu`, aucune file Apify),
  decks micabo : 311 `pret` (slide pub marquée), 53 `ineligible`. Les 552
  images (653 Mo) sont sous `medias/propre/<contenu>/…`, le chemin de Sophia :
  copiées d'abord sous `medias/micabo/propre/…`, elles restaient invisibles
  comme images nettoyées (front, composeur, pods ne reconnaissent que
  `propre/…`) et ont été déplacées dans le bucket le 2026-10-10, avec 12
  fichiers d'avatar (`migration_micabo.deplacements`). Les 466 originaux
  bruts des slides (`raw_url` / `reference_url` de `structure_slides`, 153 Mo)
  sous le MÊME chemin `medias/brut/<post TikTok>/…` que ceux de Sophia (les pods
  n'acceptent qu'une référence `medias/brut/`, l'oubli d'une source vide
  `brut/<post>`), et les URLs réécrites : plus rien ne pointe vers micabo-os.
  Avatars des 27 comptes : 19 copiés et repointés ; 8 pointent encore vers
  micabo-os, où le fichier n'existe déjà plus (avatar cassé là-bas aussi).
- les 27 comptes micabo ont `parts_applications = {"micabo": 100}` (encore en
  sommeil, sans label : aucun effet tant qu'ils ne sont pas réveillés).
  `comptes.application_id` reste Sophia : colonne figée, lue par le composeur
  et les bundles figés.
  Pièges rencontrés : le connecteur Supabase bloque sans fin sur tout `UPDATE`
  sans `WHERE` ; pg_net traite sa file par paquets, un appel lent retient les
  crons de Sophia (d'où la copie en arrière-plan, réponse 202 immédiate) ; la
  base plafonne à 60 connexions (une seule copie à la fois, 2 images en
  parallèle).

Reste à faire, le jour de la bascule : réveil des comptes (`is_active = true`
+ label `classic_study`), arrêt de ces comptes dans micabo-os, activation de
micabo.

### Angle de placement (0279) — avant le merge

Appliquer `supabase/migrations/0279_angle_placement.sql` (SQL Editor ou MCP)
AVANT de merger le code qui écrit `contenu_langues.angle_placement`. Additive
(colonne nullable) ; sans elle, seul le traçage des angles Sophia est perdu
(avertissement dans les logs), jamais un deck. Vérification :
`select 1 from information_schema.columns where table_name = 'contenu_langues'
and column_name = 'angle_placement';` → 1 ligne.

### Angles de placement v2 (0285) — avant le merge

Appliquer `supabase/migrations/0285_angles_placement.sql` AVANT de merger le
code qui lit `angles_placement` (le moteur ne lève jamais sur cette lecture :
sans la table, placement sans angle et un avertissement dans les logs).
Additive : une table, ses index, ses droits (lecture authentifiée, écriture
admin), les fonctions `ajouter_angle_placement` et `activer_angle_placement`,
et un déclencheur qui REFUSE une écriture non vide de
`label_applications.angle` (un ancien onglet resté ouvert reçoit une erreur au
lieu d'un « enregistré » qui ne servirait jamais). Reprend en `actif` les
angles non vides de `label_applications.angle` (aucun en prod au 2026-10-14),
APRÈS la pose du déclencheur : une sauvegarde de l'ancien écran en cours à cet
instant est reprise, les suivantes sont refusées ; rejouée, la reprise ne
touche pas une paire qui a déjà un angle.
Vérification : `select statut, count(*) from angles_placement group by 1;`,
`select proname from pg_proc where proname in ('ajouter_angle_placement',
'activer_angle_placement');` → 2 lignes, `select tgname from pg_trigger where
tgname = 'label_applications_angle_remplacee';` → 1 ligne. Après le
déploiement : `select count(*) from label_applications la where
nullif(btrim(la.angle), '') is not null and not exists (select 1 from
angles_placement ap where ap.label_id = la.label_id and ap.application_id =
la.application_id);` → 0. Retour arrière : le code d'avant ne lit pas la
table ; la LAISSER (la supprimer effacerait les angles saisis) ; seul le
déclencheur se retire.

## 4. Plus tard (décidé, pas fait)

1. **`manage-users` : repli « label le moins utilisé ».** Quand on crée un
   poster et que la file de sa langue est vide, le bundle figé lui donne le
   label le moins utilisé de la langue, sans regarder `label_applications`.
   Un label « Unswipe seul » tout neuf (0 compte) serait donc donné aux
   prochaines recrues Sophia. Correctif à faire dans le bundle figé, en deux
   temps comme #300 / #302 (reconstruire le bundle, puis déployer).

## 5. Phase 2 (prévue, pas livrée)

Posts **doubles** : une slide Sophia + une slide Unswipe, quand les deux
pertinences dépassent un seuil élevé sur un label commun. Le modèle le permet
déjà : variante `dual:sophia+unswipe` dans `contenu_langue_decks`, poids 0,5 par
application dans la fenêtre de répartition (`EntreeFenetre.poids`), et une
colonne `passages.application_secondaire_id` à ajouter.

## Labels 100 % podz de plusieurs applications (24/11)

Décision d'Adrien du 24/11 : « autoriser des podz 100 % podz qui couvrent
plusieurs apps ». Premier cas : le podz de @traceygreen589, dont le label sert
Atala ET Artura. Chaque post porte deux slides d'appli : une slide course avec
le logo d'Atala, une slide art avec le logo d'Artura. Chaque compte du label
promeut UNE application (sa répartition, choisie ailleurs dans l'OS) et reçoit
la version de son application. Aucune migration : `label_applications` sait
déjà lier un label à plusieurs applications.

- **Dépôt** (`pods`, action `deposer`, images finies) : un seul deck par
  langue dans `decks`, sans `decks_applications` (refusé, comme pour un label
  d'une seule application). Chaque application du label a, dans CHAQUE deck,
  une slide et une seule marquée de son slug, jamais la couverture :

  ```json
  "slides": [
    { "position": 1, "jpeg_base64": "…" },
    { "position": 2, "jpeg_base64": "…" },
    { "position": 3, "jpeg_base64": "…", "position_app": "atala" },
    { "position": 4, "jpeg_base64": "…" },
    { "position": 5, "jpeg_base64": "…", "position_app": "artura" },
    { "position": 6, "jpeg_base64": "…" }
  ]
  ```

  Refusés (400) : `position_app: true` ou `position_sophia` (ambigus : quelle
  application ?), un slug que le label ne sert pas, une application sans sa
  slide ou avec deux, une slide d'appli en couverture, une liste de slugs sur
  une slide. Un label d'une seule application accepte toujours
  `position_app: true`, et aussi `position_app: "<son slug>"`, jamais un autre.
- **Variantes** : l'OS tire une variante par application
  (`decksApplicationsDepuisBase`, `_shared/pods.ts`) : les MÊMES images, seule
  la slide de CETTE application marquée ; la slide de l'autre reste dans le
  deck comme une slide de contenu. Le deck de base (`decks`) n'a aucune slide
  Sophia. Un redépôt remplace ses langues application par application
  (`fusionnerDecksApps`), une langue ajoutée à un post validé fait une
  livraison « langues » avec les deux variantes. La réponse liste chaque
  application et ses langues (`applications: { atala: ["en"], artura: ["en"] }`).
- **Validation** (à la main, « Tout valider en B », validation automatique) :
  chaque application est notée avec SON prompt (`pertinence_atala`,
  `pertinence_artura` ; un prompt manquant bloque, 409) et reçoit SON rang,
  exactement comme l'application seule d'un label hors Sophia : rang imposé,
  sinon rang d'un original (pas de post source), sinon le rang de SA note
  d'import (`rangsApplicationsLivraison`). Pour chacune : deck `pret` dans
  `contenu_langue_decks` (variante = son slug), ligne `contenu_pertinences`
  éligible, rang dans `contenu_tiers_application`. Le rang Sophia reste D / 0.
  `contenus.pertinence_score` est la porte : la plus haute des pertinences,
  comme à l'import ; `note_import` et `tier` de la livraison, la meilleure
  note. Une application sous le seuil ne sert pas le post (ligne
  `contenu_pertinences` non éligible avec sa note, ni deck ni rang) ; la
  livraison n'est écartée que si AUCUNE application ne passe (le motif donne
  la note de chacune). `contenus.tier_rapport` et la réponse portent
  `applications` (servies), `par_application` (pertinence, note, rang),
  `ecartees` et `sans_deck` (application cochée sur le label après le dépôt :
  ce post ne la sert pas).
- **Livraison « langues »** d'un post validé : les nouvelles langues ne vont
  qu'aux applications que le post sert déjà (ligne éligible), avec LEUR
  pertinence ; les autres sont rendues dans `applications_ignorees`.
- **Limite** : la valeur BLEO d'un contenu reste commune à ses applications
  (voir § « À lire d'abord ») : les vues des comptes Atala et celles des
  comptes Artura font la même valeur.

## Angle de placement (label × application)

Décision du 2026-10-13, statuts le 2026-10-14. Des consignes libres par paire
label × application (`angles_placement`, migration 0285), ajoutées au prompt
de placement de l'application pour les slideshows de ce label.

- **Statuts** :
  - **actif** : utilisé partout, tout le temps (préparation des decks, nuit,
    assignation, variations). Au plus UN par paire (index unique partiel) ;
    en activer un autre renvoie le précédent en test, dans la même
    transaction (`activer_angle_placement`).
  - **test** : lu SEULEMENT par le test à blanc « contenus », jamais par le
    vrai placement. Plusieurs par paire possibles : le test place chaque
    slideshow une fois avec la référence (l'angle actif, ou sans angle), puis
    une fois par angle en test (au plus `MAX_ANGLES_TEST` = 4, les plus
    anciens), côte à côte pour comparer.
- **Pourquoi un angle en test ne peut pas fuir dans le vrai placement** :
  `chargerAnglePlacement` ne lit que `statut = 'actif'` (filtre SQL, puis
  `liensActifs` dans le code) ; l'angle essayé n'entre dans
  `assurerDeckApplication` que par `angleBrouillon`, honoré SEULEMENT avec
  `ignorerCache` (option du test à blanc) ; et
  `angle_test_seulement_test.ts` fait échouer les tests si `chargerAnglesTest`,
  `anglesTestPourApplication`, `angleBrouillon` ou `ignorerCache` apparaît
  ailleurs que dans les fichiers du test à blanc.
- **Labels qui servent** : seuls comptent les angles des labels qui SERVENT
  l'application (cochée dans `label_applications`).
  Décocher une application d'un label garde ses angles, sans qu'ils servent
  (la page les montre « ne sert plus ») ; la recocher les rend à nouveau
  actifs.

- **Où il entre** : uniquement dans le placement — `integrerApplication`
  (Unswipe, micabo) et `integrateSophia` (Sophia), via un bloc « CONSIGNE
  PROPRE À CE SLIDESHOW » posé juste après le prompt maître, avant les
  données du deck (`_shared/angle_placement.ts`). Le mot « angle » n'est pas
  dans le texte envoyé au modèle : les prompts maîtres l'emploient déjà pour
  les 3 variantes. La consigne oriente le fond de la slide pub, jamais sa
  forme (langue, longueur, préfixe, casse, ton, mention de la marque).
- **Angle vide** : aucun octet ajouté — instantanés Sophia
  (`gemini_placement_golden_test.ts`) intacts, tests dédiés pour les autres
  applications (`angle_placement_test.ts`).
- **Quel angle** : celui du label du CONTENU (`contenu_labels`), pas du compte
  — le cache des decks est par contenu × langue × application, partagé entre
  comptes. Labels système exclus ; plusieurs angles (aucun cas aujourd'hui :
  un label par contenu) = liste à puces. Lecture en panne = placement sans
  angle, jamais un deck perdu (`chargerAnglePlacement`).
- **Quand il s'applique** : aux prochaines préparations seulement. Un deck déjà
  prêt (`contenu_langue_decks`, `contenu_langues.slides`) est servi tel quel ;
  un post déjà assigné garde son texte. Les contenus livrés par un pod (images
  finies) ne passent pas par le placement : l'angle ne s'y applique pas. Les
  originaux de pod (`pod` renseigné, slide Sophia écrite par le pod puis
  traduite) n'ont pas d'angle Sophia non plus ; Unswipe et micabo, placés
  depuis la base sans pub, ont bien le leur.
- **Trace** : `contenu_langue_decks.placement.angle` (absente sans angle) ;
  pour Sophia (et les variations), `contenu_langues.angle_placement`
  (migration 0279, écrite à part après le deck, seulement quand l'angle a
  vraiment servi). Limite : un deck Sophia reposé plus tard SANS angle (import
  forcé dans la langue source) garde l'ancienne trace. Hors Sophia, un
  placement qui échoue avec un angle le dit dans sa raison (« placement
  impossible (avec angle) ») ; pour Sophia, un échec retombe sur le texte de
  repli (`placementParDefaut`), sans raison ni trace d'angle.
- **Garde-fou** : hors français, une variante qui recopie 6 mots d'affilée de
  l'angle (casse, accents et ponctuation ignorés) est écartée comme celles qui
  disent « l'appli » (`variantesSansCopieAngle`) ; s'il n'en reste aucune, le
  modèle est relancé.
- **Où le régler** : Configuration → Traduction & placement, onglet Placement (`/admin/chaine?onglet=placement` ; l'ancienne adresse `/admin/angles` y renvoie),
  pour l'application du sélecteur : une carte par label qui la sert, avec son
  angle actif, ses angles en test, et l'ajout (« en test » ou « actif », en
  une transaction). Chaque angle se modifie, s'active, repasse en test ou se
  supprime. 500 caractères au plus, écrit en français comme une consigne, pas
  comme un slogan à recopier. Un texte déjà présent dans la paire est refusé ;
  un angle en test que le test à blanc ne comparera pas (identique à l'actif,
  doublon, au-delà de 4) est marqué. La page Prompts renvoie vers elle.
- **L'essayer** : écrire l'angle en test, puis Tests → test à blanc
  « contenus » (Sophia comprise : placement seul, sans notation). Chaque
  slideshow montre la référence et un placement par angle en test (slide pub,
  variantes, deck complet). Quand un angle convainc : l'activer.
- **Hors périmètre** : la composition legacy (`composer.ts`, sans label de
  contenu, inactive) ne lit pas d'angle ; les variations (dormantes) lisent
  celui du label du parent.
