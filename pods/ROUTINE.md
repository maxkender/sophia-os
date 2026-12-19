# La routine du matin des podz

Chaque matin, une tâche planifiée réveille la session de chaque podz. Le podz
fait sa livraison du jour **seul**, du début à la fin, puis s'arrête.
Personne n'est là pour répondre : ne pose pas de question, décide avec ton
`AGENT.md`, et note tes doutes dans le compte rendu.

Les mots (label, podz, modèle, source, format) sont définis dans
`pods/GLOSSAIRE.md`.

Ce fichier vaut pour tous les podz. Ton `AGENT.md` dit **quoi** livrer et
**comment** ; ce fichier dit **quand** et **combien**. Il a deux parties :

- **Voie 1**, les podz d'originaux (2, 4, 5, 7, 8, 9, 12, 14, 35 et 36) : ils déclinent
  les familles gagnantes de leur boîte BLEO et ajoutent des full tests (§4).
- **Voie 2**, les podz de remakes (1, 6, 10, 11 et 13 ; le 6 a été relancé pour Sophia le 15/11) : ils
  refont les posts neufs de leur compte modèle, déclinent les familles
  gagnantes de leur boîte BLEO et ajoutent des full tests (§5, depuis le 5/11).

> **Les podz de la voie 1 sont sur BLEO depuis le dimanche 1/11 au soir**
> (ta routine du lundi 2/11 est la première). Lance d'abord `npm run boite` :
> il affiche « podz sur BLEO : oui ». Chaque original déclare `type_bleo` ;
> un refus du guichet se règle avec le tableau du §4.6 et son code va dans le
> compte rendu. Ta consigne de routine parle peut-être encore de « preuve » :
> ce fichier prime, il n'y en a plus. Si `npm run boite` affichait « pas
> encore » (retour arrière), suis `pods/ROUTINE-avant-bleo.md`.

> **Un podz refait TOUS les posts qu'il a en remake (Adrien, 09/12).** Dans l'ordre de la boîte, sans en sauter ni en faire écarter : un post à marques, à célébrités ou d'un format que ton atelier ne sait pas encore faire (schémas, tableaux, carrousels) se refait aussi : tu ajoutes à ton atelier ce qu'il faut. Seuls les diaporamas comptent : les vidéos de tes comptes modèles ne sont jamais à refaire (la base les retire, 1032).
>
> **Précisions du 14/12 (P115 : 11 comptes modèles ajoutés jamais refaits).**
> - **Un compte modèle ajouté se refait comme le premier**, à son rang dans la liste. Le jour où ses posts arrivent dans la liste de `npm run boite`, tu relèves ses slides et tu montes son gabarit dans ton atelier. Tu ne continues pas sur le premier compte en attendant « que son tour vienne » : son tour, c'est son rang.
> - **Tu n'écartes rien toi-même**, ni sur le fond ni sur la forme. Sur le fond : santé, hormones, looksmaxxing, compléments, thème qui te semble loin du label. Tu refais le post, et seul un item qui enfreint une règle de l'appli (`pods/CALYRA.md` pour Calyra, ton `AGENT.md` pour les autres) se remplace par un des nôtres. Sur la forme : pas de slide où mettre l'appli, logo du compte sur chaque slide, dernière slide qui vend son guide. Tu ajoutes la slide d'appli (au milieu, ou à la place de sa slide de vente) et tu recouvres son logo. Seul le guichet sort un post de la liste (`accroche_existante`, `theme_gagnant`), ou Max et Adrien.
> - **Les déclinaisons et les originaux ne passent jamais avant les remakes du jour.** Tant que la liste « Posts prouvés à refaire » n'est pas vide, ton rythme du jour va d'abord aux remakes. Ces trois points priment sur ton `AGENT.md` et ton `SKILL.md` quand ils disent « passe au suivant », « on écarte » ou « déclinaisons d'abord ». Un post que tu juges hors sujet ou impossible : tu le dis au compte rendu et tu le refais quand même, sauf si Adrien ou Max l'écartent.

> **Les célébrités sont permises depuis le 08/12 (Adrien).** Une photo de
> célébrité (un sportif, un acteur, un entrepreneur…) de ton compte modèle se
> reprend telle quelle, et un post n'est plus écarté parce qu'il en montre une.
> Ce paragraphe prime sur ton `AGENT.md`, ton `SKILL.md` et les migrations qui
> disent « sans célébrité » ou « ses célébrités remplacées ». Une seule
> exception : jamais de célébrité sur la slide d'appli (la star aurait l'air de
> recommander l'appli). Le reste ne change pas : ni marque lisible, ni pseudo
> d'un autre compte, ni image générée là où ton podz est SANS IA.

> **La règle du 6/12 (Max, 0986) : d'abord refaire ce qui a marché.** Reposter un
> post récent qui a marché chez ton compte modèle est ce qui rapporte le plus de
> vues. Chaque jour, dans cet ordre :
> 1. une demande du chef des podz ;
> 2. voie 2 : la récolte, le rattrapage de `npm run boite` (un post gagnant
>    livré dans les langues de ton label qui ne l'ont pas encore) ;
> 3. **les remakes des posts prouvés de tes comptes modèles** (10 k vues ou plus
>    chez eux, puis 5 k, puis 3 k quand il n'y en a plus : 1014, 1016), dans l'ordre de la liste « Posts prouvés à refaire » de `npm run
>    boite` : les récents qui ont marché d'abord, rangés par vues par jour (0992 :
>    un post à 20 k vues en un jour passe devant un post à 50 k vues en trois
>    semaines) ;
> 4. les déclinaisons des familles gagnantes de ta boîte ;
> 5. **les full tests, en dernier**, seulement quand il ne reste plus de post
>    prouvé à refaire. Avant, le guichet les refuse (`remakes_a_faire`).
>
> Quand il en reste peu, `npm run boite` affiche une **ALERTE** (« le podz va
> passer en full test ») : écris-la en tête de ton compte rendu. Le chef relève
> tes comptes modèles ou t'en ajoute un (Bible des comptes).
>
> **Voie 1 : tu ne livres que si ton label en a besoin** (ligne « Besoin du
> label » de `npm run boite`) : quand ses imports ne suffisent plus, ou qu'il a
> manqué de posts au dernier plan. À 0 : rien à livrer, seulement le compte rendu.
>
> **Jamais de jour à zéro** quand ton `par_jour` est au-dessus de 0. Un remake
> qui ne sera pas parfait aujourd'hui : prends le post suivant de la liste. Une
> commande refusée (permission, outil en panne) : écris la commande et le
> message, commite, ouvre la PR « Bloqué : <commande> » (§6), puis continue avec
> ce qui marche.

## 1. Repartir propre

1. `git fetch origin main`, puis repars de `origin/main` sur ta branche de
   podz. Merge si besoin ; ne réécris jamais l'historique distant.
2. Relis ton `AGENT.md` et ce fichier : ils ont pu changer.
3. Dans ton dossier, `npm install` si `node_modules` manque. Si `donnees/` est
   vide (nouvelle machine), relance les commandes qui le remplissent
   (`npm run label`, `npm run images`…).
4. **Lis l'angle de placement de ton label** (30/11, Adrien), avant d'écrire
   quoi que ce soit : depuis ton dossier, `node ../angle.mjs`. C'est l'angle
   qu'Adrien et Max ont écrit dans l'OS pour ton label et son application
   (« IF the post is about… ») : la façon dont l'appli entre dans le post selon
   son sujet. Ça vaut pour tous les podz, labels 100 % podz ou non. Applique-le
   à la slide ou au point de l'appli de chaque post du jour, dans le cadre de
   ton `AGENT.md` : si l'angle contredit une règle de ton `AGENT.md` (place de
   la slide, format, interdits), ton `AGENT.md` gagne, et tu le notes dans le
   compte rendu. « Pas d'angle de placement » : fais exactement comme
   d'habitude. Commande en erreur : fais comme s'il n'y avait pas d'angle et
   dis-le dans le compte rendu. (La commande lit `pods/angles.json`, que le
   chef des podz recopie de l'OS chaque matin : d'où le `git fetch` du 1.1.)

## 2. Combien livrer aujourd'hui

`pods/rythme.json` donne, pour ton dossier :
- `par_jour` : le nombre de livraisons du jour (1 par défaut, sans plafond) ;
- `pause` : `true` si Adrien ou Max ont mis ton podz en pause. Ne livre rien,
  fais seulement l'étape 3 et ton compte rendu.

Le chef des podz tient ce fichier à jour (`pods/chef/AGENT.md`).

**Voie 2 (podz de remakes, depuis le 5/11)** : ton `par_jour` ne vient plus
de `pods/rythme.json` (il n'y garde que ta pause). L'OS le calcule chaque jour
sur les comptes de ton label : ce qu'ils postent par jour, et combien de
jours de posts jamais publiés il reste au compte le plus juste. `npm run
boite` le donne (ligne « Rythme du jour », avec le pourquoi). Les rattrapages
du jour s'y ajoutent (depuis le 6/12, au moins autant que ton rythme quand ton
label a des posts gagnants à livrer dans d'autres langues).

**Voie 1 (0986, 6/12)** : ton `par_jour` est plafonné par le besoin de ton
label (« Besoin du label » dans `npm run boite`) : 0 quand ses imports suffisent
et que le dernier plan a servi tous ses comptes, un filet quand ses imports ne
suffisent plus, ton rythme quand il a manqué de posts. Louaannee et saxum (label
en voie 1, commande de la voie 2) : leur `par_jour` est dans `pods/rythme.json`.

## 3. Mesurer

- Tous : `npm run etat`, puis `npm run suivi` si ton podz l'a et qu'un passage
  a 3 jours.
- Voie 1 : `npm run playbook -- --mesurer` si ton podz a un playbook. Le
  playbook reste la mémoire du label (ce qui marche, ce qui flop), mais il ne
  sert plus de preuve : **plus de veille le lundi** en voie 1.
- Voie 2, **le lundi**, avant de livrer : la veille de ton `AGENT.md` (`npm run
  veille`, `npm run releve` ou `npm run sources`), dans le budget Apify de 1 $
  par semaine.

## 4. Voie 1 : la boîte BLEO

BLEO juge chaque accroche sur nos comptes. Une **famille** est une accroche et
tous les posts qui la portent. Une famille **gagnante** (un passage à 10 000
vues, ou r ≥ 2) entre dans ta **boîte** : c'est elle que tu déclines. Une
accroche jamais faite chez nous est un **full test** : BLEO la teste, et si
elle gagne, elle entre à son tour dans la boîte.

**Images : toutes ont une légende.** Depuis le 30/10, chaque image de ta
banque a une description en anglais (les nouvelles en reçoivent une à
l'import). Cherche par mots plutôt que de feuilleter les planches :
`npm run images -- --cherche "desk night"` (chaque mot doit apparaître ; les
images les moins utilisées sortent d'abord). Les planches restent utiles pour
juger l'image elle-même : la légende dit ce qu'il y a dessus, pas si elle est
belle.

**Jamais les mêmes images ni le même son (12/11).** Les posteurs l'ont vu :
toujours les mêmes photos et la même musique sur leur compte, et leurs vues
baissent. Désormais :
- **Images** : pioche dans **toute** la banque du label, pas dans quelques
  contenus d'inspiration. Une image que tu as livrée depuis **14 jours** ne
  t'est plus proposée par `npm run images`, et le guichet refuse un dépôt qui
  en reprend une (`images_recentes`, il te donne leurs ids). Les contenus
  d'inspiration ne servent qu'aux slides d'inspiration (où poser le texte).
- **Son** : alterne au moins 5 sons qui marchent en ce moment (veille). Le
  guichet refuse un son déjà présent sur 6 de tes 20 dernières livraisons
  (`musique_repetee`).
Les seuils sont dans `reglages.bleo.podz.repetition`.

**Toute la banque, sans tri de fond (Adrien, 17/11).** Trop de podz n'ont pris
qu'une infime partie de leur banque. Fini les filtres de contenu : personnes
connues, cigarettes, alcool, marques et logos, écrans, filigranes, images
sombres, tout est accepté. Une seule limite demeure : la slide de l'appli
(Sophia, micabo…) n'est jamais posée sur une personne reconnaissable. Jamais
deux fois la même image dans un deck, et le guichet garde `images_recentes`
(14 jours). Les règles d'image d'un AGENT.md (ambiance, lumière, fille de
dos…) sont un style à préférer, jamais une raison d'écarter une image : prends
largement dans toute la banque.

### 4.1 Lire la boîte

`npm run boite` donne, dans l'ordre :
- **le besoin du label** (0986) : pourquoi tu livres aujourd'hui, et combien ;
- **la jauge** : combien de full tests déposer aujourd'hui sur tes
  `par_jour`, et ce que tu as déjà déposé aujourd'hui ;
- **les posts prouvés à refaire** (0986, 1014, 1016) : les posts de tes comptes modèles à
  10 k vues ou plus que ni toi ni le label n'avez encore, puis, quand il n'y en a
  plus, ceux à 5 k ou plus, puis ceux à 3 k ou plus ; dans chaque palier, les récents d'abord
  (`RÉCENT`), rangés par vues par jour (0992), avec leur lien ; et l'ALERTE
  quand il en reste peu ;
- **les lignes de la boîte**, dans l'ordre où les décliner. Chaque ligne a sa
  sorte, son `parent_contenu_id`, les déclinaisons déjà faites (3 au plus par
  parent) et le post parent tel que posté (slides, vues, r).

### 4.2 Composer le jour

1. **Une demande du chef des podz** pas encore faite : d'abord. Elle compte
   dans tes livraisons du jour.
2. **Les remakes des posts prouvés** de tes comptes modèles (4.4), dans
   l'ordre de la liste « Posts prouvés à refaire », autant que « Reste à
   faire » en demande : tant qu'il en reste, ils passent avant tout le reste.
3. **Les déclinaisons**, pour le reste de tes `par_jour`, dans l'ordre de la
   boîte : la ligne 1, puis la 2, etc. La boîte n'a qu'**une ligne par
   thème** (une famille et ses familles quasi identiques : « hobbies that will
   make you dangerously confident », « … disgustingly confident », « …
   irreversibly confident »…), et un thème ne se décline **qu'une fois par
   jour** (le guichet refuse la deuxième : `famille_du_jour`). Deux familles au hook
   presque pareil (« 6 hobbies that make you unexpectedly smarter » et « 6
   hobbies that make you smarter without actually studying ») comptent comme
   une : la seconde est refusée le même jour (`accroche_voisine`). Les familles « au budget »
   (déjà très diffusées cette semaine) sont en fin de boîte : ne les prends que
   s'il ne reste rien d'autre.
4. **Les full tests** : seulement quand il ne reste plus de post prouvé à
   refaire (« Reste à faire » en donne le nombre ; avant, le guichet les refuse :
   `remakes_a_faire`).
5. **Boîte vide** : des remakes tant qu'il en reste, sinon uniquement des full
   tests, et dis-le dans ton compte rendu.
   Depuis BLEO V2 (5/12, 0976), dans un label mixte, tes full tests ont un
   quota du jour (`npm run boite`, la jauge) : au-delà, le guichet refuse
   (`quota_full_tests`). Boîte vide et quota fait : arrête-toi là pour le jour.

### 4.3 Écrire une déclinaison

Une déclinaison garde ce qui a gagné et change le reste : autres items, autre
angle, autres images, autre CTA. Deux posts ne sont jamais identiques.

- **G1** (« accroche du parent MOT POUR MOT ») : la slide 1 reprend
  l'accroche du parent telle quelle (la ponctuation et les émojis peuvent
  changer, pas les mots).
- **G2** (« accroche à REFORMULER ») : la même promesse, avec d'autres mots.
  Le parent est une G1 qui a gagné.
- **Langue** : une déclinaison s'écrit **dans la langue source de son parent**
  (`parent.langue_source` dans la boîte), même si ton `AGENT.md` dit d'écrire
  dans une autre langue. Attention : le post montré par la boîte est le passage
  du parent qui a le mieux marché, souvent une **traduction** (fr, pl, es…) ;
  sa langue n'est pas celle du parent. La G1 reprend l'accroche de la colonne
  « accroche » de la boîte, mot pour mot ; traduite, le guichet la refuse
  (`accroche_differente`). La boîte d'un label mélange des familles anglaises et
  françaises ; l'OS traduit ensuite le post pour chaque compte. Tes full tests
  restent dans ta langue habituelle.
- Dans `originaux/<id>.json` : `"type_bleo": "declinaison"` et
  `"parent_contenu_id": "<l'id complet de la boîte>"`. Ni `schema_id` ni
  preuve.
- Images : `npm run images -- --cherche "…"` dans toute la banque (voir plus
  haut). Les images du parent (`--depuis <8 premiers caractères du parent>`)
  ne reviennent que s'il a plus de 14 jours : le guichet refuse une image
  livrée depuis moins longtemps.

### 4.4 Écrire un remake, puis un full test

**Un remake (0986, la règle du 6/12)** : un post prouvé d'un de tes comptes
modèles (10 k vues ou plus chez lui, puis 5 k, puis 3 k quand il n'y en a plus :
1014, 1016), pris dans la liste « Posts prouvés à
refaire » de `npm run boite`, dans l'ordre (les récents qui ont marché d'abord).
- Refais-le dans ton format (ton `AGENT.md`) : son accroche et sa promesse, sa
  structure, son nombre de slides ; tes images, tes mots, ta slide d'appli.
  Jamais un copier-coller de ses images.
- Dans `originaux/<id>.json` : `"type_bleo": "full_test"` et `"remake_de": "<le
  lien du post>"`, sans parent. Le guichet le prend même quand le quota de full
  tests du jour est fait.
- Refusé s'il est déjà refait, déjà dans le label (importé : il est déjà
  reposté) ou écarté (`remake_deja_fait`), ou si le lien n'est pas dans la
  liste (`remake_inconnu`) : prends le suivant. Son accroche est déjà chez nous
  (`accroche_existante`, `theme_gagnant`) : l'OS l'écarte pour de bon, prends le
  suivant.

**Un full test**, seulement quand la liste est vide :

- Une accroche **jamais faite chez nous** : ni une accroche déjà dans le label
  (le guichet la refuse), ni une accroche gagnante à peine reformulée (c'est
  une G2, pas un full test : prends la ligne de la boîte).
- Les idées viennent de ton `AGENT.md`, de ton playbook et de ce qui perce
  chez les autres podz.
- Images : `npm run images -- --cherche "…"` avec les mots de ton accroche
  ou de chaque slide.
- Dans `originaux/<id>.json` : `"type_bleo": "full_test"`, sans parent.

### 4.5 Varier les CTA

Si tu écris toi-même la slide de l'appli, tiens **3 versions vraiment
différentes** de cette slide (`cta A`, `cta B`, `cta C`) et alterne-les d'une
livraison à l'autre, pour que nos posts ne se ressemblent pas. Elles diffèrent par :
- la phrase d'appel (pas toutes « a micro-learning app like… ») ;
- la forme : capture d'écran de l'appli, avant/après, conseil à la
  1re personne, liste où l'appli est un item parmi d'autres… ;
- la position dans le deck (pas toujours la même slide).
Note la version dans `notes` (`cta A`…). Les vues ne jugent pas un CTA (décision d'Adrien du 30/10 : il arrive à la slide 4 ou plus loin, après que la vue est comptée) : ne compare pas tes
versions à leurs vues et n'en remplace aucune pour ça. Change une version
seulement si elle se répète d'un post à l'autre ou sonne pub (fiche CTA, page
Fiches de l'OS). Podz dont l'OS place l'appli (12) : pas concerné.

### 4.6 Ce que le guichet refuse

`npm run deposer` affiche le code du refus. Ne force jamais : corrige, ou
prends la ligne suivante de la boîte.

| Code | Ce qu'il veut dire | Que faire |
| --- | --- | --- |
| `quota_atteint` | Ce parent a déjà ses 3 déclinaisons | La ligne suivante de la boîte |
| `famille_du_jour` | Ce thème (cette famille ou une famille quasi identique) a déjà une déclinaison aujourd'hui : une par thème et par jour | La ligne suivante de la boîte |
| `accroche_voisine` | Une livraison du jour de ton label a déjà un hook presque pareil (mêmes mots pour l'essentiel) | La ligne suivante de la boîte |
| `famille_close`, `famille_non_gagnante` | La famille n'est plus dans la boîte | Relance `npm run boite`, la ligne suivante |
| `famille_inconnue` | Le parent vient d'être validé, pas encore rattaché | Le décliner demain |
| `remakes_a_faire` | 0986 : il reste des posts prouvés de tes comptes modèles à refaire : pas de full test avant | Un remake de la liste « Posts prouvés à refaire » (4.4, `"remake_de"`), ou une déclinaison |
| `remake_inconnu` | 0986 : `remake_de` n'est pas un post à refaire d'un de tes comptes modèles (3 k vues ou plus depuis 1016) | Copie le lien depuis `npm run boite` |
| `remake_deja_fait` | 0986 : ce post est déjà refait, déjà dans le label (importé) ou écarté | Le post suivant de la liste |
| `quota_full_tests` | BLEO V2 : le quota de full tests du jour de ton label est fait (les imports remplissent la file à juger, ou tes derniers full tests n'ont pas fait 10 k) | Une déclinaison de la boîte à la place ; boîte vide : arrête-toi pour le jour |
| `famille_sans_10k`, `parent_sans_10k` | BLEO V2 : dans un label mixte, on ne décline que les familles qui ont fait 10 k, et une G2 part d'une G1 qui a fait 10 k | La ligne suivante de la boîte (relance `npm run boite`) |
| `generation_max`, `parent_non_gagnant` | Pas de G3, et une G2 se fait sur une G1 gagnante | Le parent de la ligne de la boîte, tel quel |
| `accroche_differente` | G1 : l'accroche n'est pas celle du parent | Reprends-la mot pour mot |
| `accroche_identique` | G2 : l'accroche n'a pas été reformulée | Reformule-la |
| `accroche_existante` | Full test : cette accroche existe déjà chez nous (ou attend la validation) | Une autre accroche, ou la décliner si elle est dans la boîte |
| `theme_gagnant` | Full test : l'accroche reprend, à quelques mots près, un thème qui a déjà gagné dans le label (« hobbies that will make you insanely confident ») | Une vraie idée neuve ; ou la décliner depuis la boîte si le thème y est |
| `parent_introuvable`, `parent_requis`, `parent_interdit`, `type_bleo_requis` | Déclaration incomplète | `type_bleo` et `parent_contenu_id` comme en 4.3 et 4.4 |

## 5. Voie 2 : les remakes et leur boîte BLEO

Depuis le 5/11, BLEO juge aussi les accroches des remakes, comme en voie 1
(voir le début du §4). Chez toi, **l'accroche est le titre** : le `titre` du
post (podz 10, 11 et 13) ou le texte de la slide 1 (podz 1). Le texte est dans
l'image, l'OS ne le lit nulle part ailleurs. Les variantes d'un même post du
compte modèle forment une seule famille. Ce qui reste à toi : refaire les
posts neufs de ton compte modèle.

### 5.1 Lire la boîte

`npm run boite` donne, dans l'ordre :
- **les langues à livrer** : celles où ton label a un compte (voir 5.6) ;
- **le rattrapage** : les posts gagnants de ton label à livrer dans une
  langue qui en manque, et combien en faire aujourd'hui (5.5) ;
- **la jauge** : combien de full tests déposer aujourd'hui sur tes
  `par_jour`, et ce que tu as déjà déposé aujourd'hui (rattrapages, remakes du
  compte modèle, déclinaisons, full tests) ;
- **les posts prouvés à refaire** (0986, 1014, 1016) : les posts de tes comptes modèles à
  10 k vues ou plus que tu n'as pas encore refaits, puis, quand il n'y en a plus,
  ceux à 5 k ou plus, puis ceux à 3 k ou plus ; dans chaque palier, les récents d'abord
  (`RÉCENT`), rangés par vues par jour (0992), avec leur lien ; et l'ALERTE
  quand il en reste peu ;
- **un compte modèle ajouté** depuis la page du label (Adrien ou Max) compte
  comme le premier : ses posts sont dans cette liste et se refont de la même
  façon. Ses slides : `npm run veille -- --urls <lien1>,<lien2> --jours 2000`
  relève exactement ceux de la liste (la veille par défaut ne voit que les
  derniers posts), puis `npm run source` ; `npm run livrer` accepte tous tes
  comptes modèles depuis le 8/12. Son format peut différer du premier : tu
  montes son gabarit dans ton atelier le jour où ses posts entrent dans la
  liste, et tu le refais à son rang, sans le sauter (14/12, en tête de ce
  fichier) ;
- **les lignes de la boîte**, dans l'ordre où les décliner. Chaque ligne a sa
  sorte (G1 ou G2), son parent (son id chez toi, `fa-014`, `yp-003`,
  `original-002`…, pour retrouver ses fichiers, et son `parent_contenu_id`),
  la langue et le texte de son titre, les déclinaisons déjà faites (3 au plus
  par parent) et ses meilleurs passages.

### 5.2 Composer le jour

1. **Une demande du chef des podz** pas encore faite : d'abord. Elle compte
   dans tes livraisons du jour.
2. **Le rattrapage (la récolte)** : les commandes de `npm run boite`, dans
   l'ordre, autant que la ligne « Rattrapage » en demande aujourd'hui, **en
   plus** de ton rythme du jour (5.5). Pas plus : le reste du temps va aux
   posts neufs, et une journée de rattrapages seuls n'est pas une journée
   pleine.
3. **Le reste de ton rythme du jour**, dans cet ordre :
   1. **Les remakes des posts prouvés de tes comptes modèles** : la liste
      « Posts prouvés à refaire » de `npm run boite`, dans l'ordre (les récents
      qui ont marché d'abord, rangés par vues par jour). C'est ce qui fait
      la voie 2. Un post que tu ne sais pas encore refaire : tu ajoutes à ton
      atelier ce qu'il faut, puis tu le refais. Si le chantier dépasse la
      journée, livre le suivant en attendant pour ne pas finir à zéro. Mais
      le post sauté repasse en premier le lendemain : jamais deux jours de
      suite. Écris le chantier dans le compte rendu.
   2. **Les déclinaisons**, dans l'ordre de la boîte, avec les mêmes règles
      qu'en 4.2 : une ligne par thème, un thème décliné une fois par jour,
      les familles « au budget » en dernier.
   3. **Les full tests**, seulement quand il ne reste plus de post prouvé à
      refaire (avant, le guichet les refuse : `remakes_a_faire`).
4. **Un chantier de ton `AGENT.md`** (les decks à refaire sans UnSwipe du
   podz 11, par exemple) se fait comme il le dit, à la place d'une
   déclinaison.

### 5.3 Écrire une déclinaison

Une déclinaison garde ce qui a gagné et change le reste : autres items,
autres étapes ou vidéos, autres images, autre CTA. Deux posts ne sont jamais
identiques.

- **G1** (« titre du parent MOT POUR MOT ») : ton titre reprend celui du
  parent tel quel, **dans la langue du titre du parent** (la boîte la
  donne) ; la ponctuation et les émojis peuvent changer, pas les mots. Le
  passage montré par la boîte est souvent une traduction : ce n'est pas lui
  qu'on reprend.
- **G2** (« accroche à REFORMULER ») : la même promesse, avec d'autres mots.
  Le parent est une G1 qui a gagné.
- **Une accroche déjà faite chez nous ne se reprend que depuis la boîte**, en
  déclinaison déclarée. Hors de la boîte, sa famille n'a pas gagné ou a déjà
  ses déclinaisons. Seule exception : un chantier de ton `AGENT.md` (point 4
  du 5.2).
- **Déclarer** : `"type_bleo": "declinaison"` et `"parent_contenu_id": "<l'id
  complet de la boîte>"`, dans `posts/<id>.json` (podz 10, 11 et 13) ou dans
  l'entrée du post de `posts/manifeste.json` (podz 1). Un nouvel id de post,
  toujours. `source` : celle du parent ; `npm run livrer` ajoute
  `?variante=<id>` tout seul (podz 1 : écris l'`url` du parent suivie de
  `?variante=<post_id>`, ou laisse-la vide si le parent est un original).

### 5.4 Écrire un full test

Seulement quand il ne reste plus de post prouvé à refaire (la liste « Posts
prouvés à refaire » est vide ; avant, le guichet le refuse : `remakes_a_faire`).

- Une accroche **jamais faite chez nous**, au format de ton compte modèle :
  ni une accroche déjà dans le label (le guichet la refuse), ni une accroche
  gagnante à peine reformulée (c'est une G2 : prends la ligne de la boîte).
- Les idées : ton `AGENT.md`, les accroches du compte modèle pas encore
  faites, ce qui perce chez les autres podz, et au podz 1 un autre compte au
  même format (l'ancien « essai »).
- **Déclarer** : `"type_bleo": "full_test"`, sans parent. Il part sans post
  source : un original, au rang B. `npm run livrer` n'envoie pas `source`
  (podz 10, 11 et 13) ni l'`url` (podz 1).

### 5.5 Le rattrapage

Quand ton label a des comptes dans une langue où manquent ses posts gagnants
(un compte neuf dans une langue neuve, un post ancien livré avant que la
langue s'ouvre), l'OS te commande ces posts chaque nuit : un par famille
gagnante d'abord, puis les autres. Les familles sont rangées par leurs vues
pondérées par l'âge (1045) : un passage perd la moitié de son poids en
20 jours, si bien qu'un gagnant frais à 40 k passe devant un gagnant à 137 k
d'il y a 7 semaines, mais reste derrière un gagnant à 137 k de la semaine.
Fais-les dans l'ordre de `npm run boite`. Une commande se ferme toute seule
quand ses langues sont validées.

- Ne livre que les langues de la commande, pour un post déjà en ligne :
  - podz 10, 11 et 13 : écris le contenu de ces langues dans `posts/<id>.json`
    (titre, légende, chaque slide ; vraies vidéos natives aux podz 11 et 13),
    puis `npm run livrer -- <id> --langues it,es-419 --complement`
    (`--complement` : sans la langue source, déjà en ligne) ;
  - podz 1 : traduis `posts/<id>.<langue>.json` comme d'habitude, puis
    `npm run livrer -- sources <id> --langues hu`.
- Une commande « déjà déposée, attend la validation » ne se refait pas.
- Le rattrapage ne déclare pas de `type_bleo` : le post est déjà jugé.

### 5.6 Les langues : ouvertes, prêtes, à préparer

- **Tu livres seulement les langues où ton label a un compte** : `npm run
  boite` les donne (« Langues à livrer ») et `npm run livrer` s'y tient tout
  seul (il dit ce qu'il laisse de côté). La langue source part toujours avec
  un post neuf.
- **La liste des langues ouvertes est dans l'OS** (`pods.langues`, depuis le
  20/11, 0781), plus dans ton atelier. Adrien, Max ou la soupape (le dimanche soir, jusqu'à trois
  langues d'un coup) en ouvrent ; l'attribution des comptes la lit : une langue ouverte peut
  recevoir des comptes de ton label, même sans post encore.
- **`LANGUES` (`atelier/api.ts`) dit ce que ton atelier sait produire**
  (polices, captures de l'appli, vraies vidéos natives). L'OS la note à
  chaque `npm run boite` ; il ne s'en sert plus pour fermer une langue.
- **« Langues à PRÉPARER »** dans `npm run boite` : une langue ouverte qui
  n'est pas encore dans `LANGUES`. Un compte y attend peut-être déjà tes
  posts. Prépare-la le jour même : les textes de l'atelier, les écrans et
  cartes de l'appli dans cette langue, un essai de rendu que tu regardes.
  Puis ajoute-la à `LANGUES` dans ta PR, dis-le dans ton compte rendu, et
  livre-la comme les autres (le rattrapage du §5.5 te commande les posts
  gagnants qui y manquent).
- Une langue que tu ne sais vraiment pas mettre en page : ne l'ajoute pas,
  dis-le dans ton compte rendu. Elle reste « à préparer » sur la page Podz,
  et Adrien décide de la fermer.
- Ajouter toi-même une langue à `LANGUES` l'ouvre, comme avant : ne le fais
  que si Adrien ou Max l'ont demandé.
- Retirer une langue de `LANGUES` ne la ferme pas. Fermer une langue, c'est
  Adrien ou Max (page Podz, fiche du podz, bloc Langues).
- **Les paliers (0874, depuis le 27/11)** : un label 100 % podz lancé depuis
  le 27/11 (ou basculé par Adrien ou Max, page Allocation) monte par paliers :
  **palier 1** = 7 langues × 1 compte, **palier 2** = 14 langues × 1 compte,
  **palier 3** = 14 langues × 2 comptes. Une semaine à r > 0,9 (médiane des r
  de tes passages mûrs, 14 au moins, 7 jours au palier) fait monter ; sous
  0,9, ton label reste à son palier. Les langues du palier **s'ouvrent toutes
  seules** (les plus recrutées d'abord) : elles arrivent dans « Langues à
  PRÉPARER » de `npm run boite`. Prépare-les et livre-les **le jour même**,
  comme ci-dessus : chaque langue ouverte reçoit un compte de ton label dès
  la création suivante. Une langue que tu ne sais vraiment pas mettre en
  page : dis-le dans ton compte rendu (Adrien décide de la fermer).
  Un nouveau podz en images finies a ses 7 langues de palier 1 ouvertes dès
  sa création (0875) : le pilote et les premiers posts partent dans les 7
  (`pods/LANCEMENT.md`).

### 5.7 Le reste

- **Le remake d'un post prouvé du compte modèle** ne déclare rien : c'est un
  remake, le guichet ne le juge pas. Son lien en source le sort de la liste
  « Posts prouvés à refaire » dès qu'il est livré.
- **Podz de cette forme dont le label est en voie 1** (louaannee, saxum :
  `npm run boite` le dit en première ligne) : le remake se dépose comme un
  original, avec `"type_bleo": "full_test"` et `"remake_de": "<le lien du post>"`
  (4.4).
- **Ce que le guichet refuse** : le tableau du 4.6 vaut aussi pour toi.
  `npm run livrer` affiche le code du refus.
- **Tester les CTA** : comme en 4.5.

## 6. Livrer

1. Écris, `npm run apercu`, regarde chaque slide avec l'outil Read, corrige.
2. `npm run deposer` (ou `npm run livrer` en voie 2).
3. Commite, ouvre une PR vers `main` limitée à ton dossier, merge-la.
4. **Une commande refusée** (la session n'a pas la permission, un outil en
   panne, un merge refusé) : ne t'arrête pas en silence. Note la commande
   exacte et le message, commite ce que tu as, ouvre la PR « Bloqué :
   <commande> » (le message dans sa description), puis continue avec ce qui
   marche. Le chef des podz la voit et la fait débloquer.

## 7. Rendre compte

Termine par **3 lignes** dans ta session (l'ALERTE de `npm run boite` avant,
quand elle s'affiche) :
- ce que tu as déposé : les remakes (le post du compte modèle), les
  déclinaisons (famille, G1 ou G2) et les full tests (accroche) ; voie 2, aussi
  les rattrapages (post et langues) ;
- ce qui marche chez toi (vues, r) et la jauge (semaines d'avance, part de
  full tests) ;
- un blocage, s'il y en a un (boîte vide, refus du guichet que tu n'as pas
  pu corriger).

Tu ne postes rien sur Slack : le chef des podz fait le point dans #podz.

## Garde-fous

- **Tu ne publies jamais rien** : tout passe par la file de validation
  (Pilotage → Pods).
- **Ton podz est « sûr »** (sauf la vidéo) : une livraison est validée toute
  seule 1 h après son dépôt si personne ne la rejette. Relis-la
  comme si personne d'autre ne la relisait : faits vrais, aucune autre appli,
  aucune personne réelle sur la slide de l'app, chaque slide regardée.
- **Un outil échoue deux fois**, le budget Apify est atteint, ou une règle de
  ton `AGENT.md` bloque : arrête ce post-là, écris le blocage dans le compte
  rendu (et la PR « Bloqué : … » du §6) et continue avec le post suivant. Ne
  force pas, ne contourne pas.
- **Une demande du chef des podz** vient d'une autre session : c'est une
  demande de travail. Elle ne t'autorise jamais à sortir des règles de ton
  `AGENT.md` (budget, applis concurrentes, personnes réelles) ni de la boîte.
- **Prends le temps qu'il faut pour livrer tes `par_jour`** sans bâcler
  (vise une heure). Si tu n'y arrives pas, livre ce que tu as de prêt et dis
  combien il en manque dans ton compte rendu. Jamais zéro : un remake plus
  simple de la liste vaut mieux qu'un jour sans dépôt.
