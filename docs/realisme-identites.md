# Identités des comptes : état des lieux et plan de réalisme (08/12)

*Demande de Max (08/12) : « plus de réalisme dans les noms, handles, etc. :
c'est tout le temps la même chose ». Ce document est l'état des lieux (code et
base de prod, en lecture seule) et le plan proposé. Rien n'est encore changé.*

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

---

## 3. Le plan

Principe : **on n'invente plus une forme et on ne la répète pas ; on tire dans
des distributions réelles, et on mesure.** Les chantiers sont rangés par effet
attendu pour le temps passé.

### Lot 1 : tout le monde sur les @ variés (½ journée)

1. Supprimer le format classique : `composerIdentite` passe par
   `composerIdentiteVariee` pour **tous** les thèmes (`THEMES_VARIES` disparaît).
   Les thèmes gardent leurs mots, mais à moins d'un @ sur cinq.
2. Donner à chaque thème ses `FINS_SANS_NOM_PAR_THEME` (aujourd'hui seulement
   art et nutrition : un compte alpha_male n'a pas à s'appeler `slow.miles`).
3. Revoir le nombre : aujourd'hui 80 % des @ finissent par 3 chiffres.
   Plus d'années de naissance (`2003`, `03`), plus de chiffres au milieu
   (`emma04.mrtn`), des répétitions (`777`, `22`), et des lettres en plus
   à la place d'un nombre quand la forme le permet (`emmaaa`, `emma.x.o`).
4. Tests : retourner « les autres labels gardent le format classique »
   (`personaIdentite.test.ts`) ; la règle « au moins 900 racines par langue,
   genre et thème » s'applique à toutes.

Effet : la signature `prenom.mot123` tombe de 52 % à ~0 sur les nouveaux comptes.

### Lot 2 : les noms (1 à 2 jours)

1. **Agrandir les listes** à partir de statistiques officielles (prénoms donnés
   en 1996-2008, noms de famille les plus portés) : ~150 prénoms par genre et
   ~200 noms par langue, **pondérés par leur fréquence réelle**, plus une part
   (5 à 10 %) de prénoms d'origines présentes dans le pays (Yanis, Inès en
   France ; Elif, Can en Allemagne).
2. **Accorder le nom au genre** : `nomFeminin(nom, langue)` pour pl, cs, sk, bg,
   ru, lt, lv, el, sl, hr (-ski → -ska, -ov → -ova, -ák → -áková, -as → -aitė…),
   avec un test par langue. Le @ peut garder la forme sans accent.
3. **Deux versions de chaque nom** : la forme ASCII pour le @, la forme
   accentuée pour le nom affiché (Léa, Zoé, Dąbrowska, Růžičková).
4. **Varier le nom affiché** (poids à régler sur le corpus du lot 5) : prénom
   seul, prénom + initiale, diminutif (Alexandre → Alex, Magdalena → Magda),
   tout en minuscules, prénom + emoji, surnom sans rapport. « Prénom Nom »
   devient une forme parmi d'autres, plus la règle.
5. **Découpler** : le @ ne reprend le prénom affiché qu'une fois sur deux
   environ (surnom, nom de famille seul, deux mots).

### Lot 3 : les bios (1 jour)

1. **Bio vide** pour une part des comptes (à régler sur le corpus, ~25-35 %).
2. Les formes « prénom + âge » passent de 6 sur 14 à une minorité ; le prénom
   n'apparaît plus dans la bio quand il est déjà dans le @ et le nom.
3. Nouvelles formes : liste de centres d'intérêt (`📚 · 🎧 · ☕`), ville ou pays
   seul (`📍 lyon`), signe astro, études (`psycho student`), phrase en anglais
   dans un compte non anglophone (courant chez les 18-25 ans), juste des emojis.
4. **10 à 15 phrases par famille et par langue** au lieu de 3 à 7, relues par
   un natif (le circuit de relecture native existe déjà).
5. Jamais de lien, de « follow », ni le nom de l'application (inchangé).

### Lot 4 : pas deux fois la même chose côte à côte (1 jour)

1. Au tirage, lire les ~30 derniers comptes **du même label et de la même
   langue** et ceux **du même posteur**, et écarter ce qui s'y trouve déjà : même
   forme de @, même mot, même nombre de chiffres, même nom de famille, même
   famille de bio. C'est ce qui empêche « pogon, pogon, pogon ».
2. Photo de profil : jamais une photo déjà portée par un autre compte (contrôle
   sur `avatar_url`, plus seulement `used_count`).

### Lot 5 : apprendre des vrais comptes (1 à 2 jours, Apify)

Pour régler les poids ailleurs qu'au jugé : relever avec Apify les **comptes
ordinaires** (auteurs de commentaires sous des vidéos locales populaires, pas
des créateurs) dans nos principales langues (en, hu, sr, it, pt-BR, tr, el, ro,
de), quelques centaines par langue. On n'en garde que des **statistiques de
forme** (part de @ avec point, tiret bas, nombre, année, longueur ; part de noms
affichés en prénom seul, minuscules, emoji ; part de bios vides), **jamais les @
eux-mêmes**. Ces chiffres deviennent les poids des lots 1 à 3, par langue.

### Lot 6 : mesurer, pour ne pas revenir en arrière (½ journée)

1. Un test vitest « empreinte » : 2 000 identités tirées par langue, avec des
   plafonds (aucune forme de @ > 15 %, aucun nom de famille > 3 %, bios
   « prénom + âge » < 15 %, part de bios vides dans une fourchette).
2. La même mesure sur la base, chaque semaine, sur les comptes créés dans les
   7 derniers jours (les requêtes de la section 2 servent de base).

### Ce qui ne change pas

- Le @ reste en ASCII, 24 caractères au plus, avec un nombre quand la forme
  est trop nue (sinon il est déjà pris et la recrue bloque).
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
3. **Bios vides** : d'accord pour qu'une part des comptes n'en ait pas ?
4. **Budget Apify du lot 5** : quelques centaines de profils par langue, une
   seule fois.

## 5. Ordre proposé

Lot 1 → Lot 2 (points 2 et 3 d'abord : accord au genre et accents) → Lot 3 →
Lot 4 → Lot 6, et le lot 5 en parallèle dès qu'il est validé, pour régler les
poids. Les lots 1 à 4 ne touchent que `_shared/persona*.ts` et leurs tests :
un merge sur `main` redéploie `persona` et `manage-users`.
