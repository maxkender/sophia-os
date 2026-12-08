# Identités des comptes : état des lieux et plan de réalisme (08/12)

*Demande de Max (08/12) : « plus de réalisme dans les noms, handles, etc. :
c'est tout le temps la même chose ». Ce document est l'état des lieux (code et
base de prod, en lecture seule), la comparaison avec ~5 300 vrais comptes
TikTok de neuf langues (relevé Apify du 08/12) et le plan proposé. Le
générateur n'est pas encore changé.*

Une identité de compte, c'est quatre choses : le **@**, le **nom affiché**, la
**bio** et la **photo de profil**. Ce document les couvre toutes, plus deux
sources d'identités qui ne passent pas par le générateur.

---

## 1. Ce que fait le code aujourd'hui

| Pièce | Où | Comment |
| --- | --- | --- |
| Tirage | `supabase/functions/_shared/persona.ts` → `persona_identite.ts` | 100 % local, aucune IA. Appelé à la création d'un compte (`persona`, `manage-users`). |
| @ « classique » | `persona_identite.ts` | `prenom.mot` + **3 chiffres** (100 à 999). Le mot vient **toujours** du thème du label (65 % dans la langue du compte, 35 % en anglais). **10 thèmes sur 13** : alpha_male, smart_girl, clean_girl, cinema, anciens, default, etude, carriere, psycho, philo. |
| @ « variés » | `persona_handles_varies.ts` | ~40 formes (nom seul, nom + mot du quotidien, deux mots). Seulement 3 thèmes : **running, art, nutrition** (`THEMES_VARIES`, ajoutés les 19/11, 23/11, 29/11). |
| Prénoms et noms | `persona_donnees.ts` | 32 langues × **40 prénoms** par genre × **20 noms de famille**, en ASCII sans accent (ce sont des morceaux de @). |
| Mots du @ | `persona_donnees.ts` | 10 à 16 mots par thème et par langue, + 23 à 40 mots anglais communs. |
| Nom affiché | `persona_identite.ts` | Toujours `Prénom Nom`, deux mots capitalisés, **le même prénom que le @**, nom de famille au masculin, sans accent. |
| Bio | `persona_bios.ts` | 14 formes, 3 à 7 phrases par famille et par langue. Jamais vide. 6 formes sur 14 sont « prénom + âge » ou « âge + emoji ». |
| Photo | `avatar.ts` | Banque `media_library` de l'application du compte, `used_count` incrémenté. |

Deux sources hors générateur :

- **L'import Calyra** (`calyra-fiches`, 07/12) : 105 comptes repris avec leur
  identité telle quelle.
- **Le @ corrigé par la recrue** (`handles_proposes`, 0444) : 267 @ trouvés
  et remplacés, 71 introuvables.

## 2. Ce que montre la base (comptes avec un @ : 1 945 ; créés depuis le 01/11 : 1 468)

### 2.1 Le @ : une signature qui se voit

| Mois | Comptes | `prenom.mot` + 3 chiffres | Finit par 3 chiffres | Contient un point | Sans séparateur |
| --- | --- | --- | --- | --- | --- |
| 09 | 111 | 84,7 % | 91,0 % | 98,2 % | 1,8 % |
| 10 | 314 | **90,1 %** | 93,0 % | 98,1 % | 1,0 % |
| 11 | 989 | 78,8 % | 91,1 % | 87,8 % | 6,2 % |
| 12 | 479 | 51,6 % | 80,2 % | 69,9 % | 14,6 % |

Les @ variés ont fait baisser la signature depuis fin novembre, mais **un
compte sur deux de décembre est encore `prenom.mot123`**. Ce sont tous les
labels hors running, art et nutrition.

Dans un même label et une même langue, les mots reviennent, et on les voit
côte à côte (exemples des 8 derniers comptes créés) :

- alpha_male / sr (14 comptes) : disciplina, forge, **pogon, pogon, pogon**, ambicija…
- alpha_male / tr (8 comptes) : ilerleme, buyume, **guc, guc, guc**, disiplin, ilerleme…
- alpha_male / en : habits, wisdom, focus, mindset, leader, strength, ambition…
- Mots les plus fréquents dans les @ depuis le 01/11 : disciplina 12, curious 11,
  cultura 10, fokus 10, leader 9, wisdom 8, culture 8, crescita 7, klarheit 7…

Les @ des recrues le confirment : quand le nôtre est déjà pris, elles ajoutent
un chiffre (`emmasmith2002` → `emmasmith20024`, `liviab101` → `liviab1100`,
`linaa2007` → `linaaa20070`). Nos formes sont celles que tout le monde a déjà.

### 2.2 Le nom affiché : trop peu de noms, et pas au bon genre

- **435 noms de famille distincts pour 1 468 comptes**. Les plus fréquents :
  Brooks 15, Varga 15, Németh 14, Nagy 14, Reed 12, Tomić 12, Morgan, Jones,
  Hayes, Carter, Mitchell 11.
- **719 prénoms distincts**, mais Sara 17, Anna 14, Emma 13, Helena 12, Adam 11,
  Mia 11.
- **Toujours « Prénom Nom »**, alors que sur TikTok la majorité des gens
  mettent un prénom seul, un surnom, des minuscules ou un emoji.
- **Les noms de famille ne s'accordent pas au féminin.** Exemples réels en base :
  « Dominika Dabrowski » (pl : Dąbrowska), « Marta Grabowski » (Grabowska),
  « Maria Georgiev » (bg : Georgieva), « Nela Ruzicka » (cs : Růžičková),
  « Kamile Jankauskas » (lt : Jankauskaitė). Langues touchées : pl, cs, sk,
  bg, ru, lt, lv, el (Papadopoulos → Papadopoulou), sl et hr en partie. Pour
  un natif, c'est l'erreur qui se repère le plus vite.
- **Aucun accent** dans le nom affiché (« Lea », « Zoe », « Ruzicka »), alors
  que le nom affiché, lui, peut en porter. Seul le @ est limité à l'ASCII.

### 2.3 La bio : « Prénom 24 »

Sur les 1 468 bios depuis le 01/11 :

- **583 (40 %) sont seulement « Prénom 24 » / « prénom, 24 » / « Prénom · 24 »** ;
- 930 (63 %) contiennent un âge, 922 (63 %) répètent le prénom du @ ;
- **0 bio vide**, alors que sur TikTok c'est le cas de beaucoup de comptes
  ordinaires ;
- 3 à 7 phrases par famille et par langue : « always a book in my bag »,
  « reading more than sleeping »… reviennent.

Prénom dans le @, dans le nom affiché et dans la bio : la même information
trois fois, partout. C'est l'effet « toujours la même chose » le plus visible
sur un profil.

### 2.4 La photo de profil

- Comptes du générateur : 12 comptes partagent une photo avec un autre (6
  paires). C'est peu, mais ça ne devrait pas arriver.
- **Import Calyra : 99 comptes sur 105 partagent leur photo avec d'autres**,
  jusqu'à 8 comptes sur la même photo, dans 7 langues et chez 8 posteurs
  différents.

### 2.5 L'import Calyra (105 comptes)

Un seul modèle pour tous : nom affiché = prénom seul, @ = `prenom.nom123`, bio =
« 🇬🇷 Kavala Fitness & Lifestyle » traduit (87 bios sur 102). Avec les photos
partagées, ce sont les comptes les plus faciles à relier entre eux.

### 2.6 Ce que font les vrais comptes (relevé Apify du 08/12)

Pour neuf langues (en, hu, sr, it, pt-BR, tr, el, ro, de), ~590 comptes
ordinaires par langue, relevés parmi les auteurs de commentaires sous des
vidéos populaires de sujets 18-30 ans. Le nom affiché et la bio sont mesurés
sur les ~65 profils actifs par langue (3 vidéos ou plus). Coût : 4,84 $. Rien
d'identifiant n'est gardé, seulement des proportions (détail dans l'annexe,
chiffres bruts dans `docs/releve-identites-0812.json`).

Médianes des neuf langues, en % :

| | Vrais comptes | Nos comptes |
| --- | --- | --- |
| **@ sans aucun chiffre** | **51** | **0** |
| @ qui finit par 3 chiffres | 9 | **74** |
| @ qui finit par une année sur 4 chiffres (2003) | 0,3 | 11 |
| @ sans point ni tiret bas | 62 | 13 |
| @ avec un point | 21 | 71 |
| @ qui commence par un prénom | 27 | 86 |
| Silhouette la plus fréquente | un seul mot (`w`) : 23 à 36 % | `prenom.mot123` (`w.wn3`) : 46 à 68 % |
| Longueur moyenne du @ | 12 caractères | 15 |
| **Nom affiché en un seul mot** | **66** | **0** |
| Nom affiché « Prénom Nom » | ~5 | **100** |
| Nom affiché tout en minuscules | 29 | 0 |
| Nom affiché avec emoji | 27 | 0 |
| Nom affiché avec accent | 13 | 0 |
| Nom affiché identique au @ | 20 | 0 |
| **Bio vide** | **32** (11 à 54 selon la langue) | **0** |
| Bio avec un âge | 4 | **53** |
| Bio qui répète le prénom | 6 | **55** |
| Bio avec drapeau ou 📍 | 10 | 0 |
| Longueur médiane d'une bio non vide | 39 caractères | 19 |

Trois enseignements :

1. **Le vrai @ ne parle d'aucun sujet.** Sur ~5 300 @, aucun mot autre qu'un
   prénom ou un nom de famille ne revient chez quatre comptes différents d'une
   même langue. Le mot du thème du label est notre signature principale.
2. **Notre « Prénom Nom » + « Prénom 24 » est presque absent du réel.** Les
   vrais comptes ont un nom affiché en un mot, souvent en minuscules ou avec un
   emoji, et une bio vide ou sans âge.
3. **La moitié des vrais @ n'ont aucun chiffre, mais les plus simples sont
   pris.** D'où le plan v2 : des @ tirés beaucoup plus au hasard (donc souvent
   libres même sans chiffre), dont l'OS vérifie lui-même qu'ils sont libres
   avant de les donner (lots 1 et 2).

---

## 3. Le plan (v2, 08/12 : beaucoup plus de hasard, l'OS choisit et vérifie le @)

Deux principes (Max, 08/12) :

- **C'est l'OS qui met le @, jamais la recrue.** Il donne un @ dont il a vérifié
  lui-même qu'il est libre sur TikTok, et un @ de secours vérifié aussi.
- **Le hasard partout.** Plus de formules : chaque identité est assemblée au
  hasard à partir de grandes réserves de pièces, puis déformée au hasard, avec
  les proportions du relevé (2.6) comme seul garde-fou. Deux comptes ne doivent
  plus pouvoir se ressembler par construction.

### Lot 1 : un générateur de @ par tirages en chaîne (2 jours)

Le @ n'est plus une formule (`prenom.mot123`) mais une suite de tirages, chacun
au hasard :

1. **La graine** (une seule par @), tirée parmi :
   | Graine | Part | Exemples de forme |
   | --- | --- | --- |
   | Prénom | ~25 % | `lena`, `matteo` |
   | Diminutif ou surnom | ~15 % | `magda`, `kiki`, `nico`, `lulu` |
   | Prénom + nom (entier, abrégé, initiale) | ~15 % | `lenahorvath`, `lena.hrvt`, `lenah` |
   | Nom de famille seul | ~5 % | `horvath`, `thehorvath` |
   | Mot du quotidien (langue du compte ou anglais, **jamais le thème**) | ~15 % | `kavehaz`, `sunnyside` |
   | Syllabes prononçables tirées au hasard | ~15 % | `zeyla`, `mirro`, `kxtie` |
   | Deux mots | ~5 % | `slow.sunday` |
   | Initiales + mot ou syllabes | ~5 % | `lh.nova` |
2. **Zéro à trois déformations**, tirées au hasard : lettre doublée ou triplée
   (`lenaaa`), voyelles retirées (`lna`), lettres changées (c→k, s→z, i→y,
   ie→y), lettre ajoutée au début ou à la fin (`x`, `z`, `o`, `i`, `y`),
   préfixe (`its`, `im`, `just`, `not`, `ur`, `the`, et ceux de la langue),
   ordre inversé, mot coupé.
3. **Les séparateurs**, au hasard : aucun (~60 %), `_` (~20 %), `.` (~20 %),
   parfois deux, parfois un `_` final.
4. **Le nombre**, d'après le relevé : **aucun dans ~50 % des @**, sinon 1 chiffre
   ~25 %, 2 ~30 %, 3 ~20 %, 4 ~10 % (presque jamais une année), 5 et plus ~15 %,
   à la fin ou au milieu.
5. **Le thème du label n'apparaît presque plus** (≤ 5 %).
6. **Pas de répétition côte à côte** : la graine, la silhouette et le nombre de
   chiffres ne reprennent pas ceux des ~30 derniers comptes du même label et de
   la même langue, ni ceux du même posteur.

Les réserves de pièces grossissent pour nourrir le hasard : ~150 prénoms par
genre et ~200 noms de famille par langue (statistiques officielles des
naissances 1996-2008, pondérés par leur fréquence), une table de diminutifs et
surnoms par langue, ~100 mots du quotidien par langue (hors thème), un tirage de
syllabes propre à chaque langue (les sons du hongrois ne sont pas ceux du
turc).

Cible : plusieurs millions de @ possibles par langue et par genre, et les
proportions du relevé (± 5 points) sur 2 000 tirages.

### Lot 2 : l'OS vérifie que le @ est libre (1 jour)

1. Le générateur sort **8 candidats** différents. L'OS lit leur page TikTok
   (`lireProfilTiktokFiable`, déjà utilisée pour le warm-up : `statusCode`
   10221 = le compte n'existe pas) et garde **le premier libre**, et le suivant
   comme **@ de secours**. Une page illisible ne compte jamais comme libre.
2. Si aucun des 8 n'est libre, on garde leurs formes et on y ajoute un nombre
   (toujours selon les proportions du relevé), puis on vérifie à nouveau.
3. Si la recrue ne peut quand même pas créer le @ (TikTok réserve parfois un @
   qui n'existe plus), l'OS lui donne **son @ de secours**, déjà vérifié : elle
   ne choisit jamais. Le circuit 0444 reste pour lire ce qu'elle a vraiment créé.
4. Coût : 30 à 60 comptes créés par jour (novembre, début décembre) × 8
   lectures ≈ 250 à 500 lectures de plus par jour, à côté des 1 500 à 2 000 que fait déjà le warm-up (5 à 8 % de pages
   illisibles ces 7 derniers jours). Si TikTok bloque davantage : une **réserve
   de @ vérifiés** par langue et par genre, remplie la nuit par une tâche
   planifiée, et revérifiée au moment de l'attribution.

### Lot 3 : le nom affiché, tiré au hasard aussi (1 jour)

1. **Accorder le nom de famille au genre** (pl, cs, sk, bg, ru, lt, lv, el, sl,
   hr : Dąbrowska, Růžičková, Georgieva, Jankauskaitė, Papadopoulou), avec un
   test par langue.
2. **La forme**, tirée selon le relevé : un mot ~65 % (prénom, prénom accentué,
   diminutif, le @ lui-même ~20 %, prénom aux lettres doublées), deux mots ~25 %
   (prénom + initiale, prénom + emoji, « Prénom Nom » ~5 %), trois mots ou
   plus ~10 %.
3. **La casse et la décoration**, tirées à part : minuscules ~30 %, capitales
   ~55 %, majuscules ~3 % ; emoji ~25 % (grande réserve, sans thème) ;
   `|`, `•`, `~`, `✦` ~15 % ; chiffre ~10 % ; accents dans le nom affiché.
4. **Le lien avec le @ est lui aussi tiré** : le @ ne reprend le prénom affiché
   qu'environ une fois sur deux.

### Lot 4 : la bio, assemblée au hasard (1 jour)

1. **Vide** dans la part de la langue (de ~10 % en allemand à ~50 % en roumain).
2. Sinon, **1 à 3 blocs tirés au hasard** et reliés au hasard (retour à la
   ligne, `|`, `·`, rien) : une phrase du quotidien, des centres d'intérêt, un
   drapeau ou 📍 + une ville du pays (~10 %), une ligne d'emojis, des études ou
   un métier, une courte citation. Âge ~5 %, année de naissance ~1 %, prénom
   ~5 %.
3. **10 à 15 phrases par famille et par langue**, relues par un natif ; ~5 %
   de bios en anglais dans les comptes non anglophones.
4. Toujours interdits : lien, autre réseau, « follow », nom de l'application.

### Lot 5 : un style par compte (½ journée)

Pour que les quatre pièces se tiennent sans se répéter, chaque compte tire
d'abord un **style** au hasard (sobre : nom en minuscules, pas de bio ;
« aesthetic » : `✦`, `☁️`, mots doux ; sportif ; classique : « Prénom Nom » et
une phrase ; pseudo : un surnom partout…). Le style déplace les probabilités
des lots 1, 3 et 4 sans rien imposer, et ne dépend pas du thème du label.

### Lot 6 : photo de profil

Jamais une photo déjà portée par un autre compte (contrôle sur `avatar_url`,
plus seulement `used_count`).

### Lot 7 : mesurer (½ journée)

1. Test vitest « empreinte » : 2 000 identités par langue, comparées au relevé
   (± 5 points) ; aucune silhouette de @ > 35 %, aucune graine > 1 %, aucun nom
   de famille > 3 % ; deux tirages de suite ne partagent ni graine ni silhouette.
2. La même mesure sur la base chaque semaine (comptes des 7 derniers jours).
3. Le relevé des vrais comptes est refait pour toute langue nouvelle
   (`scripts/releve-identites/`, ~0,55 $ par langue).

### Ce qui ne change pas

- Le @ reste en ASCII, 24 caractères au plus.
- Rien ne change pour les comptes déjà créés sur TikTok : seuls les nouveaux
  comptes sont concernés, sauf décision ci-dessous.

---

## 4. Décisions à prendre (Max)

1. **Comptes existants sans warm-up** (747 comptes avec un @, warm-up jamais
   commencé) : leur redonner une identité ? Risque : la recrue a peut-être déjà
   créé le compte avec l'ancien @. Proposition : seulement ceux créés dans
   l'OS depuis moins de 48 h.
2. **Import Calyra** (105 comptes, déjà sur TikTok) : changer la bio, le nom
   affiché et la photo avant la vague (TikTok le permet, le @ seulement tous
   les 30 jours) ? Proposition : oui pour les photos partagées et la bio modèle,
   non pour le @.
3. **Bios vides** : d'accord pour un tiers de comptes sans bio, comme le réel ?

## 5. Ordre proposé

Lot 1 + Lot 2 ensemble (le @ sans chiffre n'a de sens qu'avec la vérification),
puis Lot 3 (accord au genre d'abord), Lot 4, Lot 5, Lot 6, et Lot 7 tout du
long. Les lots 1 à 5 touchent `_shared/persona*.ts`, `profil_tiktok.ts` et
leurs tests : un merge sur `main` redéploie `persona` et `manage-users`.

---

## Annexe : le relevé des vrais comptes (08/12)

Relevé Apify du 08/12, 4,84 $ en tout. Pour chaque langue : 4 recherches TikTok de sujets 18-30 ans (études, salle, recettes, couple) depuis le pays, les 20 vidéos les plus commentées (créateurs différents), 30 commentaires par vidéo ; les auteurs des commentaires sont les « vrais comptes ». 150 d'entre eux tirés au hasard sont lus en entier (nom affiché, bio). Un profil sans vidéo ne rend ni nom ni bio : les mesures de nom et de bio portent sur les profils **actifs** (3 vidéos ou plus), les plus proches de nos comptes. « Nous » : nos comptes de la même langue créés depuis le 15/11, hors import Calyra.

**Rien d'identifiant n'est gardé** : ni @, ni nom, ni bio. Seulement des proportions, et des mots vus chez plusieurs comptes différents. Le brut a été effacé après le calcul.

| Langue | Pays | Vidéos | Commentateurs (@) | Profils lus | Profils actifs (≥ 3 vidéos) | Nos comptes comparés |
| --- | --- | --- | --- | --- | --- | --- |
| en | US | 20 | 600 | 146 | 64 | 121 |
| hu | HU | 20 | 563 | 147 | 70 | 98 |
| sr | RS | 20 | 575 | 146 | 56 | 104 |
| it | IT | 20 | 598 | 149 | 77 | 68 |
| pt-BR | BR | 20 | 597 | 147 | 66 | 74 |
| tr | TR | 20 | 595 | 150 | 56 | 35 |
| el | GR | 20 | 595 | 147 | 67 | 42 |
| ro | RO | 20 | 587 | 146 | 85 | 45 |
| de | DE | 20 | 598 | 147 | 65 | 35 |

### Le @ (tous les commentateurs)

Médiane des langues, puis par langue « vrais / nous » (en %).

| Mesure | Vrais | Nous | en | hu | sr | it | pt-BR | tr | el | ro | de |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Sans aucun chiffre | **51.3** | **0** | 57.7 / 1.7 | 40.7 / 0 | 42.8 / 0 | 61.5 / 0 | 52.4 / 0 | 40.8 / 0 | 53.4 / 2.4 | 43.6 / 2.2 | 51.3 / 0 |
| Finit par 1 chiffre | **11** | **0** | 7.3 / 0 | 11 / 2 | 12.5 / 1 | 7.2 / 0 | 11.7 / 0 | 11.3 / 0 | 10.4 / 4.8 | 14.1 / 0 | 10.4 / 0 |
| Finit par 2 chiffres | **13.9** | **6.7** | 10.7 / 5 | 16.3 / 5.1 | 14.1 / 6.7 | 13.9 / 4.4 | 11.7 / 6.8 | 16 / 14.3 | 9.9 / 9.5 | 14.7 / 8.9 | 10.9 / 5.7 |
| Finit par 3 chiffres | **9.4** | **74.4** | 8.3 / 74.4 | 9.4 / 79.6 | 9.7 / 77.9 | 6.5 / 82.4 | 10.4 / 74.3 | 10.1 / 62.9 | 4.5 / 66.7 | 9.7 / 75.6 | 7.5 / 71.4 |
| Finit par 4 chiffres | **6.7** | **13.2** | 3.7 / 13.2 | 7.6 / 11.2 | 8.2 / 11.5 | 4.2 / 10.3 | 6.7 / 13.5 | 5.5 / 14.3 | 5.7 / 14.3 | 7.3 / 11.1 | 6.9 / 17.1 |
| Finit par 5 chiffres ou plus | **6.6** | **0** | 4.8 / 0.8 | 8.2 / 1 | 8.2 / 0 | 4.2 / 0 | 3 / 0 | 9.9 / 0 | 10.4 / 0 | 6.6 / 0 | 6.5 / 0 |
| Année sur 4 chiffres (1985-2012) | **0.3** | **10.7** | 0 / 10.7 | 0.9 / 9.2 | 0.3 / 9.6 | 0.7 / 8.8 | 1 / 10.8 | 0.3 / 5.7 | 1.3 / 14.3 | 0.3 / 11.1 | 0.3 / 14.3 |
| Année sur 2 chiffres | **5.1** | **4.8** | 3.3 / 5 | 7.5 / 2 | 7.5 / 4.8 | 6.4 / 2.9 | 5 / 6.8 | 6.4 / 5.7 | 4 / 4.8 | 5.1 / 4.4 | 3.5 / 2.9 |
| Chiffres au milieu | **7.6** | **2.9** | 8.3 / 5 | 8.5 / 1 | 6.1 / 2.9 | 3.5 / 2.9 | 5.2 / 5.4 | 8.7 / 8.6 | 7.6 / 2.4 | 5.5 / 2.2 | 9.9 / 5.7 |
| Contient un point | **20.8** | **71.4** | 15 / 68.6 | 17.9 / 74.5 | 21.9 / 82.7 | 21.4 / 76.5 | 20.8 / 67.6 | 16.3 / 71.4 | 18.8 / 73.8 | 24.7 / 68.9 | 27.8 / 60 |
| Contient un tiret bas | **21.5** | **16.7** | 21.5 / 19 | 20.6 / 11.2 | 14.1 / 8.7 | 26.1 / 14.7 | 26.1 / 23 | 19.3 / 20 | 28.2 / 16.7 | 16.4 / 20 | 24.2 / 14.3 |
| Aucun séparateur | **61.7** | **13.2** | 65.7 / 13.2 | 65.7 / 15.3 | 65.4 / 9.6 | 57 / 8.8 | 56.3 / 9.5 | 66.9 / 17.1 | 59.8 / 9.5 | 61.7 / 13.3 | 52.3 / 25.7 |
| Deux séparateurs ou plus | **11.4** | **2.9** | 8 / 4.1 | 11.7 / 2 | 7.8 / 2.9 | 13.7 / 2.9 | 11.6 / 1.4 | 6.2 / 11.4 | 14.3 / 0 | 8.5 / 2.2 | 11.4 / 5.7 |
| Finit par un tiret bas | **4.2** | **3.3** | 3 / 3.3 | 5.3 / 5.1 | 3.5 / 1.9 | 8 / 1.5 | 6.7 / 4.1 | 4.2 / 11.4 | 9.1 / 0 | 2.7 / 4.4 | 4 / 2.9 |
| Lettre doublée à la fin | **10.2** | **5** | 11.7 / 5 | 9.8 / 4.1 | 8 / 2.9 | 12.2 / 10.3 | 10.2 / 4.1 | 17.5 / 5.7 | 9.9 / 2.4 | 3.9 / 6.7 | 11.7 / 8.6 |
| Préfixe its/im/the/just… | **1.2** | **2.9** | 2.3 / 4.1 | 1.4 / 2 | 0.7 / 1 | 1.2 / 2.9 | 0.8 / 1.4 | 0.5 / 11.4 | 1.8 / 2.4 | 1 / 4.4 | 1.7 / 5.7 |
| Commence par un prénom de nos listes | **26.7** | **86** | 14.8 / 86 | 19.2 / 81.6 | 28.3 / 87.5 | 31.4 / 89.7 | 27 / 93.2 | 13.8 / 77.1 | 26.7 / 83.3 | 36.3 / 91.1 | 24.9 / 85.7 |
| Contient un nom de famille de nos listes | **6.2** | **11.5** | 3.2 / 9.9 | 8.3 / 8.2 | 8.5 / 11.5 | 6.2 / 19.1 | 13.6 / 10.8 | 5.4 / 2.9 | 3.9 / 11.9 | 7.5 / 15.6 | 2.5 / 14.3 |
| @ par défaut « user123… » | **2.2** | **0** | 1.7 / 0 | 2.7 / 0 | 3.7 / 0 | 1.5 / 0 | 0.3 / 0 | 5.2 / 0 | 6.7 / 0 | 2 / 0 | 2.2 / 0 |
| Longueur moyenne (caractères) | **11.9** | **15.2** | 11.8 / 13.9 | 11.1 / 15 | 11.9 / 15.2 | 12.4 / 15.7 | 12 / 15.8 | 11.2 / 13.8 | 12.2 / 16.9 | 12.6 / 15.9 | 11.1 / 14.4 |

### Les silhouettes de @ les plus fréquentes

`w` = un mot (lettres), `n3` = un nombre de 3 chiffres, séparateurs gardés : `emma.mrtn482` → `w.wn3`.

| Langue | Vrais (commentateurs) | Nous |
| --- | --- | --- |
| en | `w` 36, `w_w` 7.7, `wn3` 6.2, `w.w` 6.2, `wn2` 6.2, `wn1` 3.7 | `w.wn3` 57, `w_wn3` 9.9, `wn3` 5.8, `wn4` 5, `w.wn4` 3.3, `w_wn4` 3.3 |
| hu | `w` 23.4, `wn2` 9.9, `wn3` 6.9, `wn4` 6, `wn1` 6, `w.w` 5.5 | `w.wn3` 60.2, `wn3` 11.2, `w.wn4` 8.2, `w_wn3` 5.1, `w.wn1` 2, `wn4` 2 |
| sr | `w` 24.3, `w.w` 8.7, `wn2` 8.3, `wn3` 7.7, `wn1` 6.6, `wn4` 6.3 | `w.wn3` 68.3, `w.wn4` 5.8, `wn3` 4.8, `w_wn3` 2.9, `wn4` 2.9, `w.wn2` 1.9 |
| it | `w` 32.8, `w.w` 10, `wn2` 6.9, `w_w` 6.7, `wn3` 4.3, `wn4` 4 | `w.wn3` 61.8, `w_wn3` 10.3, `wn3` 8.8, `w.wn4` 7.4, `w.wn2` 2.9, `wn2.w` 1.5 |
| pt-BR | `w` 25.6, `w.w` 8, `wn2` 6.9, `wn3` 6.9, `w_w` 6.5, `wn1` 5.7 | `w.wn3` 51.4, `w_wn3` 10.8, `w.wn4` 6.8, `wn3` 5.4, `wn4` 4.1, `w_wn2` 4.1 |
| tr | `w` 27.9, `wn2` 7.9, `wn1` 5.9, `wn3` 5.9, `w.w` 4.9, `w_w` 3.7 | `w.wn3` 45.7, `w.wn2` 8.6, `wn3` 8.6, `wn4` 5.7, `w.wn2_` 2.9, `wn2` 2.9 |
| el | `w` 26.6, `w_w` 7.4, `w.w` 6.9, `wn1` 6.9, `wn2` 5.2, `wn13` 4.7 | `w.wn3` 54.8, `w_wn3` 7.1, `w.wn1` 4.8, `w.wn2` 4.8, `w_wn4` 4.8, `w_wn2` 4.8 |
| ro | `w` 22.5, `w.w` 9.5, `wn2` 9.2, `wn1` 8.9, `wn3` 6, `wn4` 5.8 | `w.wn3` 55.6, `wn3` 13.3, `w_wn4` 6.7, `w_wn3` 6.7, `w.wn2` 4.4, `wn3.w` 2.2 |
| de | `w` 24.7, `w.w` 11.7, `w_w` 7.2, `wn2` 4.7, `wn4` 3.7, `wn1` 3.7 | `w.wn3` 54.3, `wn3` 14.3, `wn4` 8.6, `w_wn4` 5.7, `wn4_` 2.9, `w.w.wn3` 2.9 |

### Le nom affiché (profils actifs)

Médiane des langues, puis par langue « vrais / nous » (en %).

| Mesure | Vrais | Nous | en | hu | sr | it | pt-BR | tr | el | ro | de |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Un seul mot | **66.2** | **0** | 73.4 / 0 | 70 / 0 | 60.7 / 0 | 66.2 / 0 | 56.1 / 0 | 71.4 / 0 | 62.7 / 0 | 49.4 / 0 | 67.7 / 0 |
| Deux mots | **25.8** | **100** | 14.1 / 100 | 27.1 / 100 | 23.2 / 100 | 27.3 / 100 | 25.8 / 100 | 23.2 / 100 | 26.9 / 100 | 37.6 / 100 | 13.8 / 100 |
| Trois mots ou plus | **9.4** | **0** | 9.4 / 0 | 0 / 0 | 16.1 / 0 | 6.5 / 0 | 13.6 / 0 | 3.6 / 0 | 7.5 / 0 | 11.8 / 0 | 10.8 / 0 |
| Tout en minuscules | **28.6** | **0** | 29.7 / 0 | 28.6 / 0 | 28.6 / 0 | 28.6 / 0 | 36.4 / 0 | 33.9 / 0 | 25.4 / 0 | 18.8 / 0 | 36.9 / 0 |
| Tout en majuscules | **3** | **0** | 4.7 / 0 | 1.4 / 0 | 5.4 / 0 | 2.6 / 0 | 0 / 0 | 0 / 0 | 3 / 0 | 5.9 / 0 | 3.1 / 0 |
| Chaque mot capitalisé | **53.6** | **100** | 46.9 / 100 | 54.3 / 100 | 53.6 / 100 | 58.4 / 100 | 50 / 100 | 53.6 / 100 | 52.2 / 100 | 62.4 / 100 | 41.5 / 100 |
| Avec emoji | **27.1** | **0** | 23.4 / 0 | 27.1 / 0 | 25 / 0 | 28.6 / 0 | 42.4 / 0 | 28.6 / 0 | 17.9 / 0 | 14.1 / 0 | 36.9 / 0 |
| Avec accent | **12.9** | **0** | 6.2 / 0 | 24.3 / 0 | 10.7 / 0 | 7.8 / 0 | 15.2 / 0 | 21.4 / 0 | 14.9 / 0 | 12.9 / 0 | 10.8 / 0 |
| Avec chiffre | **9.4** | **0** | 7.8 / 0 | 10 / 0 | 12.5 / 0 | 10.4 / 0 | 9.1 / 0 | 8.9 / 0 | 13.4 / 0 | 9.4 / 0 | 7.7 / 0 |
| Ponctuation déco (| • ✦ ~ . _) | **15.6** | **0** | 15.6 / 0 | 14.3 / 0 | 16.1 / 0 | 13 / 0 | 18.2 / 0 | 19.6 / 0 | 9 / 0 | 12.9 / 0 | 20 / 0 |
| Égal au @ | **20** | **0** | 25 / 0 | 20 / 0 | 16.1 / 0 | 16.9 / 0 | 21.2 / 0 | 1.8 / 0 | 20.9 / 0 | 24.7 / 0 | 16.9 / 0 |
| « Prénom Nom » d'après nos listes | **4.5** | **100** | 0 / 100 | 7.1 / 100 | 10.7 / 100 | 6.5 / 100 | 4.5 / 100 | 0 / 97.1 | 4.5 / 100 | 15.3 / 100 | 0 / 100 |
| Le @ commence par le 1er mot du nom | **49.4** | **85.6** | 43.8 / 84.3 | 45.7 / 80.6 | 51.8 / 85.6 | 49.4 / 88.2 | 50 / 91.9 | 30.4 / 77.1 | 55.2 / 83.3 | 67.1 / 88.9 | 40 / 85.7 |

### La bio (profils actifs)

Médiane des langues, puis par langue « vrais / nous » (en %).

| Mesure | Vrais | Nous | en | hu | sr | it | pt-BR | tr | el | ro | de |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Bio vide | **32.1** | **0** | 17.2 / 0 | 40 / 0 | 32.1 / 0 | 16.9 / 0 | 16.7 / 0 | 33.9 / 0 | 44.8 / 0 | 54.1 / 0 | 10.8 / 0 |
| Emojis seulement | **4.5** | **0** | 3.1 / 0 | 5.7 / 0 | 8.9 / 0 | 2.6 / 0 | 4.5 / 0 | 7.1 / 0 | 4.5 / 0 | 2.4 / 0 | 9.2 / 0 |
| Avec emoji | **39.3** | **59.5** | 45.3 / 60.3 | 37.1 / 55.1 | 39.3 / 61.5 | 51.9 / 52.9 | 54.5 / 59.5 | 33.9 / 51.4 | 29.9 / 61.9 | 22.4 / 51.1 | 63.1 / 60 |
| Plusieurs lignes | **22.4** | **22.1** | 43.8 / 22.3 | 21.4 / 24.5 | 21.4 / 22.1 | 53.2 / 22.1 | 31.8 / 18.9 | 19.6 / 28.6 | 22.4 / 23.8 | 20 / 20 | 44.6 / 17.1 |
| Avec un âge | **4.3** | **52.9** | 3.1 / 52.9 | 4.3 / 52 | 3.6 / 50 | 13 / 63.2 | 6.1 / 51.4 | 3.6 / 57.1 | 1.5 / 59.5 | 4.7 / 48.9 | 15.4 / 54.3 |
| Avec une année de naissance | **1.4** | **16.3** | 1.6 / 14.9 | 1.4 / 16.3 | 1.8 / 17.3 | 0 / 8.8 | 4.5 / 21.6 | 0 / 11.4 | 0 / 11.9 | 0 / 17.8 | 3.1 / 20 |
| Drapeau ou 📍 | **10.4** | **0** | 18.8 / 0 | 8.6 / 0 | 5.4 / 0 | 18.2 / 0 | 13.6 / 0 | 7.1 / 0 | 10.4 / 0 | 8.2 / 0 | 10.8 / 0 |
| Autre réseau ou contact (ig, snap, @…) | **19.6** | **0** | 21.9 / 0 | 15.7 / 0 | 19.6 / 0 | 31.2 / 0 | 16.7 / 0 | 23.2 / 0 | 14.9 / 0 | 11.8 / 0 | 21.5 / 0 |
| Répète le prénom du nom affiché | **6.2** | **55.1** | 6.2 / 53.7 | 7.1 / 55.1 | 10.7 / 53.8 | 19.5 / 63.2 | 4.5 / 56.8 | 3.6 / 48.6 | 3 / 64.3 | 5.9 / 51.1 | 13.8 / 60 |
| En anglais (comptes non anglophones) | **3.6** | **0** | 0 / 0 | 2.9 / 1 | 3.6 / 0 | 6.5 / 0 | 1.5 / 0 | 5.4 / 0 | 13.4 / 0 | 3.5 / 0 | 13.8 / 0 |
| Longueur médiane (bios non vides) | **39** | **19** | 51 / 21 | 24 / 22 | 25 / 20 | 41 / 13 | 39 / 13 | 19 / 21 | 34 / 15 | 47 / 19 | 41 / 11 |

### Pas de vocabulaire commun

Sur ~5 300 vrais @, aucun mot autre qu'un prénom ou un nom de famille ne revient chez 4 comptes différents d'une même langue. Un vrai @ ne parle pas d'un sujet ; une grande partie des nôtres porte un mot du thème du label.
