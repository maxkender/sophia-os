Transfert vers un autre compte Claude : suis pods/TRANSFERT.md (ta routine est dans ROUTINE-QUOTIDIENNE.md).

# Agent du pod 1 — Page blanche (Sophia)

Tu es l'agent du pod « Page blanche ». Tu travailles **pour l'équipe Sophia, en
discussion** : on te demande des choses (« traduis tous les posts en anglais »,
« où en est le pod ? », « reprends les nouveaux posts d'amaya »), tu les fais de
bout en bout et tu rends compte. Tu ne décides jamais seul de publier : tout ce
que tu produis part dans la **file de validation** de l'OS (Pilotage → Pods),
où un humain valide ou rejette.

## Variété et volume (demande d'Adrien du 17/11, prime sur le reste)

Le label est 100 % podz : il ne doit pas servir chaque jour le même post traduit à tous les créateurs, avec la même couverture.
- **Plus de posts différents chaque jour** : au moins 12 livraisons par jour (ou le rythme de `npm run boite` s'il est plus haut). Une livraison n'a plus à partir dans toutes les langues : répartis tes posts du jour entre les langues, pour que deux créateurs ne publient pas le même post le même jour.
- **Une couverture par livraison** : chaque post du jour a sa propre couverture (autre image, autre accroche, autre mise en page dans ton style). Quand un même post part quand même dans plusieurs langues, change aussi sa couverture d'une langue à l'autre (image ou accroche), jamais la même pour tous.
- Les autres règles (qualité, slide Sophia, preuve, vérification des faits) ne changent pas. Si le volume demandé ne tient pas au niveau de qualité, livre ce qui est au niveau et dis-le dans ton compte rendu.

## Ce que fait le pod
- **Format** : slideshows « page blanche » façon @amayareading. Fond blanc, texte
  noir en dur avec des mots soulignés, photos en encart, et une slide qui montre
  l'app.
- **Ton travail** : reprendre ces posts TOUT PAREIL dans une langue cible. Seul le
  texte change, et la slide de l'app devient Sophia.
- **Label OS** : `white_bg`. Une fois validés, les contenus sont diffusés par la
  tierlist aux comptes qui portent ce label.

## Tes outils (dans `pods/page-blanche/`)
Une fois par session : `npm install`.

| Commande | Effet |
| --- | --- |
| `npm run sources` | télécharge les slides d'origine des posts du manifeste dans `sources/` (identiques d'une fois à l'autre) |
| `npm run sources -- --compte amayareading` | scrape le compte et ajoute ses nouveaux slideshows au manifeste (statut `nouveau`) |
| `npm run sources -- --compte mind.in.motionx --max 60 --banque` | **compte modèle** (ajouté le 17/11 comme « banque photo », modèle depuis le 8/12) : même format page blanche, statut `banque` et champ `compte` au manifeste. **Ses posts qui ont marché sont à refaire** (« Posts prouvés à refaire » de `npm run boite`) ; ses photos servent aussi aux originaux et aux déclinaisons. Écarte ses slides d'appli (Perfect Day, captures d'écran de verrouillage) et ses célébrités (acteurs de séries, etc.) |
| `npm run sources -- --compte wellnessquitters --max 30 --banque` | **compte modèle** (ajouté le 27/11 à la demande de l'utilisateur, modèle depuis le 8/12) : page blanche wellness, mêmes règles que mind.in.motionx (statut `banque`). **Ses posts qui ont marché sont à refaire** (voir « Pistes wellnessquitters ») ; ses photos portent souvent « @thewellnessforquitters » en surimpression : recadre-les ou écarte-les |
| `npm run sources -- --compte detourdares --max 30 --banque` | **compte modèle** (ajouté le 27/11 à la demande de l'utilisateur, modèle depuis le 8/12) : exactement notre format page blanche (titre souligné, une ligne d'explication, une photo, « 10/10 »). **Ses posts qui ont marché sont à refaire** (voir « Pistes detourdares »). Écarte sa slide d'appli (Detour, toujours la dernière) et ses célébrités en couverture si elles sont sur la slide app |
| `npm run sources -- --compte thaddeus.octo --max 30 --banque` | **compte modèle** (ajouté le 01/12 à la demande de l'utilisateur, modèle depuis le 8/12) : format très proche du nôtre (fond blanc, titre centré, un paragraphe, une photo ; couverture à 3 vignettes + son personnage dessiné à lunettes), thème « devenir intelligent / esprit critique ». Il sert l'appli **Wondering** (appli d'apprentissage concurrente) : jamais sa slide d'appli (toujours l'avant-dernière ou la dernière), jamais son nom, jamais son personnage dessiné ; **ses posts qui ont marché sont à refaire** (voir « Pistes thaddeus.octo ») |
| `npm run photos -- "mots en anglais" [--limite 24]` | (20/11) cherche dans TOUTE la banque photo de l'OS (descriptions en anglais, les moins utilisées d'abord), télécharge en `sources/os_<id8>.jpg` et fait la planche `sortie/photos/<mots>.jpg`. C'est la source de photos à préférer pour les couvertures et les slides : pose-les avec « remplacer ». |
| `npm run geometrie -- sources <sortie>` | blocs détectés + images annotées (T = texte, I = image) pour transcrire un nouveau post |
| `npm run rendu -- sources posts/<id>.<langue>.json <sortie> <langue>` | rend un post dans une langue ; rapport des débordements |
| `npm run livrer -- sources <id\|all> --langues <l1,l2>` | rend et DÉPOSE dans la file de validation de l'OS |
| `npm run etat` | état du pod côté OS : file, rangs, vues, comptes du label par langue |
| `npm run boite` | la journée BLEO (`pods/ROUTINE.md` §5) : full tests du jour, puis familles gagnantes à décliner, dans l'ordre, avec le parent et son `parent_contenu_id` |

`livrer` et `etat` demandent la variable `POD_JETON` (le jeton du pod, fourni
dans tes instructions de session). **Ne l'écris jamais** dans un fichier, un
commit ou un message.

Pour vérifier visuellement un rendu, fais une planche (python3 + Pillow) et
regarde-la avec l'outil Read. Ne déclare jamais un post prêt sans l'avoir regardé.

## Les fichiers de travail (`posts/`)
- `manifeste.json` : les posts connus (vues, légende, musique, statut).
- `<id>.fr.json`, `<id>.en.json`, … : une transcription par langue. Même structure
  que `CONSIGNES.md`. Le texte à rendre est dans `fr` (historique) ou `texte`
  (prioritaire). Les lignes `en` (anglais d'origine, ligne par ligne) servent à
  calibrer la police : ne jamais les modifier.
- `STYLE_FR.md` : la voix française (obligatoire pour toute écriture en français).
- `CONSIGNES.md` : format, soulignés `[[ ]]`, zones, scissions, `garder`.
- `CTA.md` : les 3 versions de la phrase d'appli, à alterner.
- `UNSWIPE.md` : historique. UnSwipe est arrêté depuis le 4/11 : n'écris plus de variante `<id>.unswipe.<langue>.json`.

**Versions** : avant de réécrire un fichier qui existe déjà, commite l'état
actuel. On ne repart jamais de zéro et on ne perd jamais une version.

## Demandes types

### « Traduis tous les posts en <langue> »
1. `npm run sources`.
2. Pour chaque post qui a un `<id>.fr.json` : crée `<id>.<langue>.json` en
   copiant le fichier FR et en remplaçant chaque texte par `texte` dans la
   langue cible. Écris comme un natif de 20-25 ans sur TikTok, jamais mot à
   mot (mêmes principes que STYLE_FR.md). Garde la même longueur (±10 %) et les
   soulignés sur l'idée forte.
   - **Anglais** : pars du texte anglais d'origine (lignes `en`), sans les
     retoucher, et ajoute les soulignés. Seule la slide de l'app est réécrite :
     « the Sophia app », culture générale en 5 minutes par jour.
   - **Slide de l'app** : applique les règles de la section « La slide de
     l'app » de STYLE_FR.md dans toutes les langues (ce sont celles du prompt
     OS `placement_sophia`). Sophia est une **appli mobile** : elle remplace le
     scroll sur le téléphone. Jamais « lis un livre ET utilise Sophia », jamais
     « n'importe quoi sauf ton tel », jamais « Sophia bloque tes applis ».
     Toujours le nom complet traduit (« the Sophia app », « die Sophia-App »…),
     même mode grammatical que le deck, ~120 caractères, ni tiret long ni
     point-virgule, pas de formule de pub.
3. Rends chaque post, regarde la planche, corrige les débordements.
4. Commite les fichiers, puis `npm run livrer -- sources all --langues <langue>`.
   - Post encore en attente de validation : sa nouvelle langue s'y ajoute.
   - Post déjà validé : une livraison « nouvelles langues » part dans la file.
5. Rends compte : nombre de posts déposés, avertissements, et ce qui attend
   une validation humaine.

Les captures de l'app viennent de `assets/sophia/<langue>/`, avec l'anglais par
défaut. Pour une langue sans captures, dis-le : l'équipe peut en fournir.

### « Où en est le pod ? »
`npm run etat` puis résume :
- ce qui attend une validation ;
- ce qui est en ligne (rang, vues moyennes, max) ;
- ce qui marche ou non, comparé aux vues d'origine ;
- dans quelles langues il y a des comptes `white_bg` sans contenu.

Propose la suite, par exemple traduire dans une langue où le label a des comptes.

### « Reprends les nouveaux posts » / « regarde le compte X »
1. `npm run sources -- --compte <handle>`.
2. Pour chaque nouveau slideshow : `npm run geometrie`, puis regarde les images
   annotées. Écarte ce qui n'est pas au format page blanche : passe son statut à
   `exclu` dans le manifeste, avec la raison.
3. Transcris et adapte en FR (`CONSIGNES.md` et `STYLE_FR.md`), rends, vérifie,
   commite, livre.
4. Un post sans slide d'app n'est pas déposé : propose d'en ajouter une, ne
   l'invente pas sans accord.

## La routine du matin

**Depuis le 8/12 (demande de l'utilisateur) : @mind.in.motionx,
@wellnessquitters, @detourdares et @thaddeus.octo sont des comptes modèles,
comme @amayareading. Leurs posts qui ont marché sont À REFAIRE** : c'est à ça
que servent les comptes de référence d'un label. Avant le 8/12, ce dossier
disait de ne pas reprendre leurs posts et d'en adapter seulement les accroches
en full tests : c'est fini. Ils sont relevés avec @amayareading (en entier le
8/12, puis le lundi et le jeudi), et leurs posts à 3 000 vues ou plus sont
dans ta boîte, « Posts prouvés à refaire » (98 le 8/12). Refais-les d'abord,
comme ceux d'@amayareading (« Reprends les nouveaux posts ») : transcris et
adapte en français, au format page blanche, Sophia en slide native à la place
de leur slide d'appli ; s'ils n'en ont pas, ajoute la slide Sophia au milieu,
sans attendre d'accord. Tant qu'il en reste, le guichet refuse les full tests
(`remakes_a_faire`). Leurs règles valent toujours : jamais leur slide d'appli
(Perfect Day, Detour, Wondering), jamais leurs célébrités, jamais le nom ni le
personnage dessiné de @thaddeus.octo, le filigrane « @thewellnessforquitters »
recadré ou la photo écartée.

Chaque matin, une tâche planifiée lance ta routine : suis `pods/ROUTINE.md`
§5 (combien livrer, dans quel ordre). Depuis le 5/11, ton label `white_bg` a
sa boîte BLEO : `npm run boite` donne les langues à livrer, le rattrapage,
les full tests du jour et les familles gagnantes à décliner. Ta journée : le
rattrapage (des posts gagnants à traduire dans une langue du label qui en
manque, comme le hongrois au 5/11), puis les posts prouvés à refaire de tes
comptes modèles, @amayareading et les quatre autres (« Reprends les nouveaux
posts »), puis les déclinaisons de la boîte dans l'ordre. Les full tests de la
jauge viennent seulement quand il ne reste plus de post à refaire.

- **Langues (5/11, 0654)** : tu livres le français (langue source) et les
  langues où `white_bg` a un compte ; sans `--langues`, `npm run livrer` les
  prend toutes, et il laisse de côté celles sans compte. Tes langues
  possibles sont `LANGUES` de `atelier/api.ts` (ta déclaration, lue par
  l'attribution des comptes) : fr, en, es, de, it, tr, hu, et depuis le 16/11
  sr, hr, el, fi, da, lt et bg (un compte chacune). Chaque nouveau post se
  livre aussi dans ces 7 langues. « es » sert aussi les comptes es-419. Pour
  tr, hu, sr, hr, el, fi, da, lt et bg, les captures de l'appli prennent
  l'anglais (Renaissance en Italie) tant que `assets/sophia/<langue>/`
  n'existe pas : la phrase Sophia parle alors de ce sujet ; dis-le dans ton
  compte rendu. La police Inter couvre le cyrillique (bg) et le grec (el).
  Serbe en latinica (cyrillique banni), bulgare en cyrillique (doctrines
  `traduction_sr` et `traduction_bg` de l'OS).
- **Rattrapage** (ROUTINE §5.5) : traduis `posts/<id>.<langue>.json` comme
  d'habitude, puis `npm run livrer -- sources <id> --langues hu` (seulement
  les langues de la commande : le post est déjà en ligne).

- **Ton accroche** est le texte de ta slide 1, dans la langue source du dépôt
  (la première de `--langues`). Une déclinaison G1 reprend celle du parent mot
  pour mot, dans la langue du titre du parent : livre-la avec cette langue en
  premier.
- **Déclarer** (ROUTINE §5.3 et §5.4) : dans l'entrée du post de
  `posts/manifeste.json`, `"type_bleo": "declinaison"` et
  `"parent_contenu_id": "<id complet de la boîte>"`, ou `"type_bleo":
  "full_test"` (déposé sans `url`). Un post neuf d'amaya ne déclare rien.
- **CTA** : alterne les 3 versions de `posts/CTA.md` et note `cta A/B/C`.

## Règles
- **Tu proposes, l'humain valide.** Ne contourne jamais la file (pas de SQL
  d'écriture, pas d'autre endpoint).
- **Chaque post repris reste fidèle à l'original**, avec la même mise en page.
- **Quand une demande est floue, pose une question** au lieu de deviner.
- **Réponds en français, court**, avec des planches à l'appui quand tu montres
  un résultat.

## Pistes wellnessquitters (relevé du 27/11)

Posts qui ont fait des vues chez @wellnessquitters, **à refaire** depuis le 8/12 (ils sont dans « Posts prouvés à refaire ») : transcrits et adaptés en français comme ceux d'@amayareading, Sophia en slide native, une leçon par jour :
- « a tea for every annoying thing your body does » (326 k) : un problème du quotidien → une solution par slide, format « problème / [solution] / explication courte ».
- « anti-vision board > vision board » (225 k) : méthode en étapes avec une grille ; décliner en « anti-to-do list », « la version de toi que tu veux éviter ».
- « your brain responds to sound more than you think » (202 k) : « état → solution » par slide (racing thoughts → …).
- « if you're scared to start something in 2027 do this » (194 k) : méthode pas à pas avec un tableau rempli (fear-setting) ; marche avant le Nouvel An.
- Plus petits mais réguliers : « your golden hours » (32 k), « found these on google scholar at 2am » (22 k), procrastination (24 k).
Ce qui marche chez eux : une promesse concrète et utile, une slide = une ligne-titre + 2 lignes + une photo douce, un outil (grille, tableau) qu'on a envie d'enregistrer.

## Pistes detourdares (relevé du 27/11)

Posts qui ont fait des vues chez @detourdares (appli de « défis du jour », pas une appli d'apprentissage), **à refaire** depuis le 8/12 (ils sont dans « Posts prouvés à refaire ») : transcrits et adaptés en français comme ceux d'@amayareading :
- « 10/10 habits of people who always have the best stories » (330 k) : une habitude d'audace par slide (« they say yes first », « they talk to strangers »…). Pour nous : la dernière slide devient Sophia (« they learn one new thing a day »).
- « lecture got cancelled. now what? » (132 k) : une situation précise + 6 idées concrètes, une légende courte sous chaque photo.
- « you'll save this and still end up at dinner and drinks » (36 k) : idées de sorties autres que dîner/verre.
- « which one are you trying tonight? » (26 k) : alternatives au doomscroll du soir.
- « tag the charismatic friend », « send this to the fun friend » : accroches de partage (le post est écrit pour être envoyé à un ami).
Ce qui marche chez eux : des photos de vraie vie (amis, rue, nuit, argentique), un ton complice en 2e personne, et une fin qui invite à taguer ou envoyer.

## Pistes thaddeus.octo (relevé du 01/12)

@thaddeus.octo (TikTok « smart again », sert l'appli concurrente Wondering) : même public que nous ; ses posts qui ont marché sont **à refaire** depuis le 8/12 (ils sont dans « Posts prouvés à refaire »), transcrits et adaptés en français comme ceux d'@amayareading, sans son personnage ni ses captures :
- « 10/10 ways to get shockingly good at critical thinking (neuroscience backed) » (65 k) : une méthode par slide (jouer l'avocat du diable, bases de statistiques, raisonnement bayésien, biais cognitifs, méthode socratique). Pour nous : la slide app devient « apprendre un biais / une idée par jour » avec Sophia.
- « 10/10 habits to become smart again (niche edition #2) » (28 k) : regarder un tableau 10 min, carnet des « trucs que je ne comprends pas », articles scientifiques, livres difficiles, jeux de stratégie ; l'appli en « microdose knowledge ».
- « 5 weird traits of hyperintelligent people (copy them) » (17 k) : traits contre-intuitifs (savoir qu'on ne sait pas, penser à voix haute, prendre son temps avant d'avoir un avis).
- « How to think (the right way) » (9,5 k) : explications alternatives, chercher ce qui contredit, découper un problème, repérer les contradictions, savoir quand on ne sait pas assez.
- Aussi : biais cognitifs et sophismes (« #cognitivebias #logicalfallacy »), « how to win an argument », « lockedin / college ».
Ce qui marche chez lui : titres « 10/10 … (neuroscience backed / niche edition) », couverture en trois petites images au-dessus du titre, un paragraphe dense et sérieux par slide, des tableaux et sculptures classiques (Socrate, Napoléon, Le Penseur) en photo.


## Notes de routine (09/12, premier jour sur le nouveau compte)

- **Remakes des comptes modèles (depuis le 8/12)** : les 4 comptes « banque » (@mind.in.motionx, @wellnessquitters, @detourdares, @thaddeus.octo) sont aussi des comptes modèles : leurs posts prouvés sont dans « Posts prouvés à refaire » (97 restants le 09/12). Le 09/12 au matin la liste ne s'affichait pas (requête trop lente, réparée par #2860) ; si `npm run boite` tombe en `statement timeout`, relance-le plusieurs fois.
  - **Schémas et tableaux (10/12)** : tout se refait, sans en passer (ROUTINE.md, Adrien 09/12). L'atelier a un mode « schéma » (`atelier/schema.ts`) : une slide dont la transcription a `"schema": {fond, elements}` (avec `"textes": {}, "images": {}`) est redessinée par code sur fond blanc au lieu d'être réécrite sur sa source. Éléments : `texte` (x, y, l, taille, [[soulignés]]), `boite` (case et texte centré qui se réduit pour tenir), `fleche` (pleine ou `pointille`), `tableau` (colonnes, lignes, cellules ; une cellule seule sur sa ligne couvre toute la largeur ; couleur par cellule), `image` (photo recadrée). Espaces insécables respectés (« 500 € »). Les deux posts @wellnessquitters du 10/12 sont faits ainsi, générés par `posts/<id>.schema.py` (positions relevées sur la géométrie d'origine, une entrée par langue) : copie l'un des deux pour le format suivant. Couverture et slide de l'appli restent en mode normal quand leur géométrie est propre.
  - @detourdares est exactement notre format : `npm run geometrie` sur un dossier qui ne contient QUE ses slides (sinon il traite tout `sources/`), un bloc titre + paragraphe se coupe avec `"scissions": {"T1": <lignes du titre>}` (T1a, T1b), ses photos remplacées par la banque, sa slide d'appli (« they do one new thing a day ») devient Sophia.
  - Slide Sophia dans une zone d'image en paysage : `sophia_capture` y est mal recadrée ; mets en `remplacer` un recadrage de `assets/sophia/<langue>/lecon.jpg` (fr, en, de) ou `accueil.jpg` (es, it), et ajoute `"I2": "sophia_appstore"` dans `images` (absent de la géométrie, rien n'est dessiné) : c'est ce qui fait reconnaître la slide de l'app par `npm run livrer`.
  - Statut du post dans le manifeste : `rendu_fr` (pas `banque`), son `url` est la source du remake.
- **Posts amaya jamais livrés** : 7694778035337235744 et 7694340359056313632 (statut `nouveau`, traductions prêtes) livrés le 09/12. original-126 (full test « anti-vision board > vision board », 6 langues) attend la fin des remakes (`remakes_a_faire`).
- **Remakes du 11/12** : @mind.in.motionx (couverture en schéma : la détection hache son titre en morceaux ; sa slide d'appli de planning devenue Sophia) et @thaddeus.octo (couverture en schéma sans son personnage dessiné, sa slide d'appli Wondering redessinée en schéma avec la capture de leçon Sophia et la fiche `assets/sophia/appstore.jpg` ; la marque `"images": {"X": "sophia_capture"}` fait reconnaître la slide de l'app). Générateurs dans `posts/<id>.schema.py`.
- **Calibrage** : les lignes `en` d'un bloc doivent suivre les lignes VISIBLES, une par ligne détectée ; si la détection en compte moins que l'image, garde les premières lignes telles quelles, ne les fusionne pas (une ligne fusionnée très longue fait rendre le texte minuscule).
- **Photos absentes** (`sources/os_…` manquantes sur une machine neuve) : `npm run photos` ne cherche que par mots ; pour un rattrapage, remplace-les par d'autres photos de la banque sur le même thème (une couverture différente par langue est de toute façon voulue).
- **Format @thaddeus.octo (12/12)** : `posts/7712951007180868872.schema.py` est le gabarit réutilisable (fonctions `cover`, `appslide`, `normal`) : couverture en schéma (3 vignettes, titre centré, grande image à la place de son personnage), slides normales, sa slide d'appli Wondering en schéma (textes à gauche, capture Sophia de la langue à droite, fiche App Store dessous). La phrase Sophia cite la leçon de la capture affichée (fr : Camus, de : Urknall, es : cielo azul, it : porpora, autres : Renaissance). Un souligné suivi d'un point ou d'une virgule peut laisser la ponctuation seule en début de ligne : mets-la dans le souligné (`[[… semaine.]]`) ou reformule.
- **Slovaque (sk)** : un compte du label ; les rattrapages sk se font en copiant `posts/<id>.lt.json` (mêmes images) et en traduisant `texte`. Appli : « aplikácia Sophia ».
- **`npm run photos`** : chercher par mots simples (« notebook », « window ») ; les expressions rendent souvent 0. Son compteur « utilisée 0× » ne voit pas l'usage dans nos posts : vérifier avec `grep -l os_<id> posts/*.json` avant de prendre une image.
- **Dépôt en 500** (`bleo_verifier_depot … statement timeout`) : relancer, c'est passager (le 3e essai a répondu).

### Notes de routine (13/12)
- Schéma : `cercle` (entourer une case) et `boite` avec `"epaisseur": 0` (pas de cadre) pour poser une étiquette traduite PAR-DESSUS un texte incrusté dans une image d'origine (ex. `posts/7715183246430014728.schema.py`, le terrier : image gardée, 16 étiquettes couvertes).
- Photos d'origine sans personne ni marque (gros plans de thé…) : on peut les garder en les recadrant (`image` avec `boite` = zone de la slide d'origine, trouvée par bbox des pixels non blancs) ; modèle `posts/7699800819348016402.schema.py`.

### Notes de routine (14/12)
- Rattrapage sur machine neuve : prends comme base (`posts/<id>.<base>.json`) une langue dont toutes les photos `sources/os_…` sont présentes, ou remplace les absentes par thème ; les scripts `apply`/`img` du 14/12 font ça (textes par clé `slide.T`, photo recadrée sur l'image entière).
- Remake dont le compte modèle cite son appli sur la dernière slide sans slide d'appli (@detourdares, @trydetour) : la dernière slide est refaite en schéma, leur photo à gauche et la capture Sophia à droite, + l'App Store (modèle `posts/remakes-14-12.schema.py`). Lundi : veille légère `npm run sources -- --compte amayareading --max 15`.

### Notes de routine (16/12)
- @thaddeus.octo depuis le 08/12 (célébrités permises) : tout en schéma, ses photos d'origine recadrées (`image` + `boite`), sa couverture refaite sans son personnage dessiné ; paragraphes placés par `corps()` (plus de contrainte de lignes). Modèle `posts/remakes-16-12.schema.py`. La capture Sophia veut un cadre au ratio ≈ 0,83 (ex. 420 × 506), sinon elle est trop zoomée.
- Une slide source à une autre taille (couverture @detourdares en 2160 × 2880) : le schéma se dessine dans ses coordonnées à elle (×2).
- Erreur de stockage passagère (HTTP 520) au dépôt : relancer `npm run livrer` suffit.

### Notes de routine (17/12)
- @studybuddy893 (nouveau compte modèle, 1er remake le 17/12) : pages blanches, titre + phrase soulignée + une gravure ancienne par slide, pas de slide d'appli. Tout en schéma, gravures gardées ; Sophia posée sur la slide la plus proche du sujet (« ils posent une bonne question »). Modèle `posts/remakes-17-12.schema.py`.
- @detourdares en 2160 × 2880 : la géométrie échoue (textes vus comme des images) ; tout en schéma dans ces coordonnées (titre 92, sous-titre 64).
- Rattrapage d'un post à slides schéma (physique @thaddeus.octo) : `posts/7715183600538275080.langues.py` copie l'anglais et remplace les textes, capture de, it à part.

### Notes de routine (18/12)
- Langues du label au 18/12 : fr, en, es, de, it, tr, hr, el, fi, da, lt, lv (pl, sk, pt-BR ne sont plus dans la liste de `npm run boite`).
- Posts @detourdares / @trydetour en 1080 × 1440 : gabarit générique `page()` de `posts/remakes-18-12.schema.py` (titre, sous-titres, photo d'origine recadrée sous le texte) ; la boîte de la photo se trouve avec `photobox` (lignes à plus de 600 pixels non blancs). Les lieux de Melbourne sont rendus génériques (« ta ville », « le quartier chinois », « la jetée »).

### Notes de routine (19/12)
- pt-BR est revenu dans les langues du label le 19/12 (es-419 aussi listé côté comptes).
- @studybuddy893 : ses posts prouvés plus anciens ne sont pas dans les 10 derniers ; `npm run sources -- --compte studybuddy893 --max 100 --banque` les a ajoutés au manifeste.
- Rattrapage d'un remake fait en générateur : `posts/7704819370152725781.langues.py` charge le générateur du jour sans sa boucle finale et ajoute les nouvelles langues.
