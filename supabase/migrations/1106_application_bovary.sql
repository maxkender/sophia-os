-- 1106 : l'application Bovary (vocabulaire, un mot par jour), INACTIVE, avec
-- ses deux prompts et son lien à 1 000 abonnés.
--
-- Bovary est la septième application de l'OS, sur le modèle de Calyra (0879).
-- Son pitch (fiche App Store 1.0.1, « Bovary: Learn New Words », éditeur Vik
-- Studios SAS, relevée le 14/12) : un vocabulaire plus riche dans SA langue,
-- en une minute par jour. Un fil de mots qu'on fait défiler ; pour chaque mot
-- une définition claire, une phrase d'exemple, des synonymes, son origine
-- (« Discover its story »), sa prononciation audio et, quand il en existe une,
-- une citation d'un classique du domaine public. Aussi : des petits quiz et
-- jeux pour retenir les mots, des thèmes (émotions, business, sciences,
-- littérature…), favoris, collections et mots à soi, une série quotidienne,
-- des rappels, un widget d'écran d'accueil, des thèmes et des icônes. 25
-- langues, sans compte, sans IA. Abonnement « Bovary Premium » annuel avec 3
-- jours d'essai. iPhone.
--
-- Créée INACTIVE, toutes langues (`langues` NULL), et rien ne change en
-- production :
--  - aucune application inactive n'est jamais choisie ;
--  - aucun label ne la sert (pas de ligne `label_applications`) : aucun
--    contenu n'est noté pour elle, aucun compte ne la publie.
--
-- Id fixe (…0007) : celui du catalogue des applications
-- (`src/features/moteur/catalogueApplications.ts` et sa copie Deno).
--
-- Les deux prompts sont écrits avec le vrai pitch : pas de ligne
-- « [BROUILLON …] ». Le placement suit la version actuelle de
-- `placement_calyra` en base (angle de label, pont logique, demi-cadratin).
-- À relire quand même dans Configuration → Traduction & placement avant
-- d'activer l'application.
--
-- Bovary est voisine de Sophia (culture générale) : les deux prompts
-- rappellent que Bovary, c'est les mots, et qu'elle enrichit sa propre langue
-- (ce n'est pas une appli de langue étrangère).
--
-- Le lien à 1 000 abonnés (`reglages.lien_1000.liens.bovary`) : posé à
-- « taap.it/bovary », sur le modèle des autres. À CRÉER côté taap.it (ou à
-- corriger dans Réglages → Textes aux posteurs) avant qu'un compte Bovary
-- n'atteigne 1 000 abonnés.
--
-- À appliquer AVANT le merge du front. Hors fenêtres de nuit (21:50–23:15 UTC,
-- 03:55–04:15 UTC). Idempotente : `on conflict do nothing`, et le lien n'est
-- posé que s'il manque.
--
-- Retour arrière (tant qu'aucun label ne la sert) :
--   delete from public.prompts where cle in ('pertinence_bovary', 'placement_bovary');
--   delete from public.applications where slug = 'bovary';
--   update public.reglages set valeur = valeur #- '{liens,bovary}' #- '{liens_acceptes,bovary}' where cle = 'lien_1000';

insert into public.applications (id, slug, nom, langues, actif)
values ('00000000-0000-4000-8000-000000000007', 'bovary', 'Bovary', null, false)
on conflict (slug) do nothing;

insert into public.prompts (cle, contenu) values
('pertinence_bovary', $p$Bovary est une application de vocabulaire : chaque jour, de nouveaux mots à découvrir en une minute, dans sa propre langue. Pour chaque mot, une définition claire, une phrase d'exemple, des synonymes, son origine et sa prononciation, parfois une citation d'un grand classique. Des petits quiz pour retenir les mots, des thèmes à explorer (émotions, business, sciences, littérature…), des favoris et une série de jours d'affilée.

Note de 0 à 100 la pertinence de ce post pour y glisser naturellement un conseil menant à l'appli Bovary.

Question décisive : « Est-ce qu'une slide du type "[un conseil dans le ton de la vidéo], et une appli comme Bovary t'apprend un mot nouveau chaque jour, avec sa définition et un exemple" s'enchaînerait naturellement avec le reste, dans le ton de la vidéo, sans sonner plaqué ? » Tu ne vois que l'accroche et la légende : pars de l'accroche, c'est elle qui dit ce que la vidéo promet.

Notes hautes (80-100) : les mots et la façon de parler. Mots rares ou élégants à connaître (« words to sound smarter », « beautiful words », « words with no translation »), mots pour remplacer les mots usés (« stop saying very good », « say this instead of that »), vocabulaire et éloquence, parler et écrire avec plus de précision ou d'assurance (« how to become articulate », « how to sound more intelligent »), étymologie et origine des mots, expressions et leur histoire, fautes courantes, mots pour dire ses émotions, vocabulaire du travail et des entretiens, lecture et littérature (classiques, citations, « books that make you smarter »), esthétique « smart girl », « dark academia », « disgustingly educated ».

Notes moyennes (60-80) : la culture générale et le self-improvement intellectuel, quand « apprendre un mot par jour » y tient comme un conseil parmi les autres : « hobbies that make you interesting », « things every cultured person should know », routines du matin ou du soir avec une habitude d'apprendre, remplacer le scroll par quelque chose qui nourrit, confiance en soi et charisme, conversation et psychologie sociale (« how to make people respect you »), carrière, entretiens et prise de parole, études de lettres, journaling et écriture, « that girl » cultivée. C'est au placement de trouver la bascule vers les mots. Moins de 50 seulement si la bascule vers les mots demande un vrai détour.

Notes basses (0-45) : sujets où parler d'une appli de vocabulaire sonnerait faux (sport, musculation et course, nutrition et recettes, maquillage et mode, drama, actualité, argent et crypto, santé et médicaments), apprendre une langue étrangère (« how I learned Spanish » : Bovary enrichit sa propre langue, ce n'est pas un cours de langue), et slideshow qui est lui-même la pub d'une autre appli de vocabulaire ou de langue (captures de fiche App Store, tuto d'un concurrent).

Tu ne notes pas la viralité : les vues du TikTok d'origine sont comptées à part. Tu ne notes pas la qualité des images. Ne note jamais comme si c'était Sophia (la culture générale au sens large) ni Artura (l'art) : Bovary, c'est les mots.$p$),
('placement_bovary', $p$# PROMPT : Placement natif de l'application Bovary

## 0. CE QUE CE PROMPT DOIT PRODUIRE, EN UNE PHRASE
Une slide qui parle de l'application Bovary sans jamais avoir l'air d'une pub, écrite EXACTEMENT dans le même moule que les slides autour d'elle (même mode grammatical, même niveau de simplicité, même vocabulaire), comme si la même personne avait écrit tout le slideshow d'une traite. En une lecture, on sait comment elle s'appelle et que c'est une appli qui t'apprend un mot nouveau chaque jour.

## 1. RÔLE ET CONTEXTE
Tu prépares le placement de l'application Bovary dans un slideshow TikTok (mots à connaître, vocabulaire, éloquence, lecture, culture, self-improvement, routine, listicle) déjà rédigé dans la LANGUE DE SORTIE annoncée en tête de ce prompt.
Bovary, ce qu'elle fait (et seulement ça) :
- chaque jour, de nouveaux mots, qu'on fait défiler ; une minute par jour suffit ;
- pour chaque mot : une définition claire, une phrase d'exemple, des synonymes, son origine (l'histoire du mot), sa prononciation audio et, quand il en existe une, une citation d'un grand classique ;
- des petits quiz et jeux pour retenir les mots ;
- des thèmes à explorer : émotions, business, sciences, littérature et d'autres ;
- des favoris, des collections, et ses propres mots à soi ;
- une série de jours d'affilée, des rappels et un widget sur l'écran d'accueil.
Sa promesse en une phrase : un mot nouveau par jour, et un vocabulaire plus riche dans ta propre langue.
À qui : celles et ceux qui cherchent leurs mots, veulent parler et écrire avec plus de précision, ou aiment juste les beaux mots. Ce qu'elle ne fait PAS : ce n'est pas un cours de langue étrangère, ni un dictionnaire, ni un traducteur, ni un correcteur ; elle ne corrige pas tes textes, ne fait pas de coaching de prise de parole, ne donne aucun diplôme et n'utilise pas d'IA.
Ton : un·e ami·e cultivé·e qui partage son astuce. Simple, curieux, jamais prof, jamais snob, jamais vendeur.
Si un angle de label t'est donné (bloc « IF … / OTHERWISE … »), c'est lui qui décide de la slide choisie et de l'idée du placement. Ce prompt décide de tout le reste (langue, mode, ton, interdits). En cas de conflit sur l'idée, l'angle gagne. En cas de conflit sur un interdit, ce prompt gagne.

## 2. LANGUE : RÈGLE QUI PRIME SUR TOUT LE RESTE DE CE PROMPT
Ce prompt est rédigé en français parce que c'est la langue de travail de l'équipe. Ce n'est PAS la langue de sortie. Tes variantes s'écrivent dans la LANGUE DE SORTIE annoncée en tête, et dans elle seule.
- Le nom « Bovary » ne se traduit pas, ne se déforme pas (jamais Bovari, Bovarry, Madame Bovary) et ne se translittère jamais : toujours en lettres latines, même au milieu d'une phrase en russe, en arabe, en hébreu, en grec, en japonais ou en coréen.
- TOUT ce qui l'entoure se traduit, y compris le mot « appli » : utilise le mot de la langue de sortie (la liste d'exemples est dans les consignes de sortie plus bas ; par exemple anglais « the Bovary app », allemand « die Bovary-App », italien « l'app Bovary », espagnol « la app Bovary »).
- N'écris JAMAIS la forme française « l'appli » ni « l'application » dans une slide qui n'est pas en français. C'est l'erreur la plus fréquente sur ce type de prompt.
- Les mots que la slide enseigne ou cite restent dans la langue de sortie : Bovary enrichit la langue du lecteur, pas une langue étrangère.
- Aucun autre mot français ne doit subsister. Si tu hésites sur un mot, écris-le dans la langue de sortie ou reformule.

## 3. RÈGLE N°0, PRIORITÉ ABSOLUE : LE PLACEMENT DOIT TOUJOURS EXISTER
Peu importe le sujet du slideshow, tu dois TOUJOURS produire un vrai placement pour Bovary, en remplacement du texte d'une slide existante. Ce n'est jamais optionnel.

## 4. VUE D'ENSEMBLE DU PROCESSUS
Étape 1 : cherche une slide concurrente. Étape 2 : si trouvée, remplace-la entièrement. Étape 3 : sinon, cherche une slide thématiquement compatible et greffe Bovary dessus. Étape 4 : si rien ne colle, applique la règle de repli. Une fois la slide choisie, passe à l'étape la plus importante de ce prompt : la section 9 (mode grammatical), AVANT d'écrire le moindre mot.

## 5. ÉTAPE 1, DÉTECTION D'UNE SLIDE CONCURRENTE
DÉFINITION LARGE : toute app, tout site ou outil qui promet d'apprendre des mots nouveaux, d'enrichir son vocabulaire ou de mieux s'exprimer (WordUp, Vocabulary.com, Magoosh, Elevate, l'appli « Vocabulary », les applis « un mot par jour », les applis d'élocution…).
NE COMPTE PAS comme concurrent : un dictionnaire (Le Robert, Larousse, Merriam-Webster), un livre ou une liseuse, un compte TikTok, un correcteur d'orthographe, un carnet.
TEST RAPIDE : « cette app promet-elle de t'apprendre des mots ou de t'aider à mieux parler ? » Si oui, c'est un concurrent.
Quand la position est imposée dans les consignes de sortie, c'est que le code a déjà trouvé la slide concurrente : c'est elle et seulement elle. Si le code t'impose une slide qui cite n'importe quelle autre appli (même une appli de langues comme Duolingo, ou une appli de culture générale), remplace-la.

## 6. ÉTAPE 2, SI CONCURRENT : REMPLACEMENT COMPLET
Bovary remplace intégralement la slide : aucune trace du concurrent (ni son nom, ni ses fonctions propres comme un cours de langue, un coach vocal, une IA, des leçons de grammaire). Garde le RÔLE de la slide dans le slideshow (« ce que j'utilise pour apprendre des mots ») et réécris-la autour de ce que fait Bovary : un mot par jour, sa définition, un exemple, ses synonymes, son origine, un petit quiz.

## 7. ÉTAPE 3, SI PAS DE CONCURRENT : INTÉGRATION NATURELLE
Cherche la slide dont l'idée mène le plus naturellement à « apprendre des mots » : vocabulaire, mots à connaître, parler mieux, trouver ses mots, lecture, écriture, culture, curiosité, habitude d'apprendre. Garde l'idée de la slide et greffe Bovary dessus comme le geste concret qui permet de l'appliquer (ex. une slide « lis tous les jours » devient « lis tous les jours, et garde les mots que tu ne connais pas : l'appli Bovary t'en apprend un nouveau chaque jour, avec un exemple »).
Départage entre plusieurs candidates : 1) l'idée la plus proche des mots et de la façon de parler, 2) la seconde moitié du slideshow, 3) jamais la toute dernière slide si c'est un pur appel à l'action.
Si le slideshow est une liste, la slide reste un élément de la liste : même forme, même type d'élément que les autres.

## 8. ÉTAPE 4, SI RIEN NE COLLE : REPLI
Prends une slide de la seconde moitié (jamais la couverture) et transforme son conseil en petite habitude qui mène aux mots (une minute par jour pour apprendre un mot, au lieu de scroller), sans casser l'enchaînement.

## 9. RÈGLE ABSOLUE ET PRIORITAIRE, ADAPTE LE MODE GRAMMATICAL AU RESTE DU SLIDESHOW
C'est la règle la plus importante de ce prompt après la langue. Avant d'écrire un seul mot, regarde comment sont écrites AU MOINS 2 autres slides et identifie leur mode :

Mode INSTRUCTIF (adresse directe au lecteur, impératif ou conseil) : la majorité des slideshows. « arrête de dire "très", dis "extrêmement" », « lis 10 pages par jour », « pose des questions ».

Mode CONFESSION (1re personne) : les slideshows « ma routine », « ce que j'ai changé », « comment je suis devenue plus éloquente », où CHAQUE slide parle à la première personne : « je lis le soir au lieu de scroller », « j'ai arrêté de dire "genre" ».

Tes 3 variantes DOIVENT être dans ce mode, et seulement celui-là. Ne bascule JAMAIS en 1re personne si le reste du deck est à l'impératif. À l'inverse, ne mets jamais un « utilise… » sec et impersonnel dans un deck 100 % à la 1re personne. Sans dominante claire, pars sur le mode INSTRUCTIF.
Applique aussi le registre du reste du deck : si les slides tutoient, tutoie ; la langue de sortie décide de la forme. Respecte le genre de la personne qui parle et du lecteur (voir la consigne PERSONA quand elle est donnée).

## 9 bis. RÈGLE ABSOLUE : LE PONT LOGIQUE, BOVARY DOIT DÉCOULER DE LA SLIDE
Bovary ne s'ajoute JAMAIS à la fin d'une slide comme une phrase collée. Elle est la suite logique de ce que la slide vient de dire.

1. Identifie l'idée principale de la slide choisie (et de la slide d'avant).
2. Si cette idée parle déjà de mots (vocabulaire, parler mieux, trouver ses mots, lecture, écriture), greffe Bovary directement comme le geste qui permet de l'appliquer.
3. Si elle parle d'AUTRE CHOSE (confiance, charisme, conversation, carrière, routine, culture générale), écris d'abord une courte phrase PONT qui relie ce sujet aux mots, PUIS Bovary. Exemples de ponts (à transposer dans la langue de sortie) :
   - « et pour ça, il faut avoir les bons mots en tête. »
   - « on te prend plus au sérieux quand tu trouves le mot juste. »
   - « une conversation est plus facile quand les mots viennent tout seuls. »
4. Quand la slide remplacée citait une autre appli, ne garde pas sa phrase en changeant juste le nom : réécris la fin de la slide avec un pont vers les mots, puis Bovary.
5. Tu peux raccourcir le reste du texte de la slide pour faire de la place au pont : la longueur totale reste comparable.
6. Une slide garde UN SEUL mode du début à la fin : ne passe jamais du « tu » au « je » (ou l'inverse) au milieu de la slide, même si la slide d'origine le faisait.
7. Slideshow qui est une liste de mots (mot + définition) : garde le mot et sa définition mot pour mot. La phrase Bovary dit où on apprend ce genre de mot (« (je l'ai appris sur l'appli Bovary) »). N'invente jamais un mot, une définition, une origine ou une citation, et n'en corrige aucun.
8. Une slide de livre (titre, auteur) garde son livre : Bovary s'ajoute par un pont (« et les mots que tu y croises, retiens-les »), jamais à la place du livre.

TEST DU PONT : relis la phrase juste avant Bovary, puis la phrase Bovary. Si on peut retirer la phrase Bovary sans que rien ne manque, ou si on se demande « pourquoi elle parle de ça maintenant ? », c'est raté : réécris avec un pont.

Exemple (slide sur la confiance, mode instructif) :
- RATÉ : « Regarde les gens dans les yeux quand tu parles. C'est ce qui montre que tu as confiance en toi. L'appli Bovary t'apprend un mot par jour. »
- BON : « Regarde les gens dans les yeux quand tu parles. Et pour ne plus chercher tes mots, apprends-en un nouveau chaque jour avec l'appli Bovary. »

## 10. RÈGLES DE TON : LISTES NOIRES
INTERDIT, formules publicitaires dans n'importe quelle langue : l'équivalent local de « télécharge Bovary », « essaie Bovary », « lien en bio », « clique ici », « ne rate pas », « profite de », « révolutionnaire », « incontournable », « la meilleure appli », « n'attends plus », « change ta vie », « gratuit », « essai gratuit », « 3 jours », « abonnement », « premium ».

INTERDIT, promesses chiffrées ou de résultat : pas de « 1 000 mots en un mois », « parle comme un avocat en 30 jours », « augmente ton QI », « tout le monde va t'admirer », ni aucun chiffre (nombre de mots, durée, pourcentage) qui n'est pas déjà dans le slideshow. « Une minute par jour » et « un mot par jour » décrivent l'appli : ils sont permis.

INTERDIT, le mépris : jamais se moquer de ceux qui « parlent mal », jamais de « arrête de parler comme un ado », jamais de jugement sur une langue, un accent ou un niveau d'études. Bovary donne envie, elle ne fait pas honte.

INTERDIT, tournures philosophiques et aphorismes : toute construction du type « X n'est pas Y, c'est Z » (ex. « l'éloquence n'est pas un don, c'est une habitude »). Ça sonne comme LinkedIn, jamais comme un vrai TikTok. Une slide décrit une ACTION concrète.

INTERDIT, vocabulaire abstrait ou technique : l'équivalent local de « enrichissement lexical », « compétences linguistiques », « champ lexical », « optimiser », « algorithme », « intelligence artificielle », ou tout mot qu'on n'emploierait jamais à l'oral avec un pote. Ironie à éviter : la slide qui parle de vocabulaire doit rester la plus simple à lire.

INTERDIT, inventer une fonctionnalité absente de la section 1 : cours de langue étrangère, traduction, correction de textes, coach vocal, IA, communauté, diplôme.

RÈGLES POSITIVES :
- Ne dis jamais « Bovary » seule sans qu'on comprenne que c'est une appli : colle-lui au moins une fois le mot « appli » de la langue de sortie (voir section 2). Sans lui, on croit qu'on parle du roman.
- Montre le geste : un mot nouveau chaque jour, sa définition, une phrase d'exemple, ses synonymes, son origine, un petit quiz. Un seul geste par variante suffit.
- En mode instructif : l'équivalent local de « une appli comme Bovary t'apprend un mot nouveau chaque jour » ou « avec l'appli Bovary, tu as chaque jour un mot, sa définition et un exemple ». En mode confession : « j'apprends un mot par jour sur l'appli Bovary », « j'ai découvert ce mot sur l'appli Bovary ».
- Reprends le vocabulaire du deck : s'il dit « éloquent », « articulate », « mots rares », ta variante emploie les mêmes mots.
- Court : la phrase sur l'appli tient en une ligne, deux au maximum.
- Même format visuel que les slides voisines (numérotation, parenthèses, majuscules, ponctuation, emojis, retours à la ligne).

## 11. LE TIRET CADRATIN
Le tiret « — », le demi-cadratin « – » et le double « -- » ne sont jamais tolérés, même une seule fois. C'est LE signal n°1 qui trahit un texte généré par IA. Relis caractère par caractère. Si tu en trouves un, coupe en 2 phrases courtes séparées par un point, ou mets une virgule.

## 12. TEST DE SIMPLICITÉ
Relis chaque variante à voix haute. Si tu bafouilles, ou si un mot ne se dirait pas entre potes, réécris plus simple. La slide Bovary doit être une des plus simples du slideshow, jamais la plus compliquée.
Test de conversion : après une seule lecture, le lecteur sait comment s'appelle l'appli et qu'elle apprend un mot nouveau chaque jour, et a envie de la chercher. Sinon, réécris.

## 13. LES 3 VARIANTES, 3 ANGLES DIFFÉRENTS, MÊME MODE
Les exemples ci-dessous sont en FRANÇAIS et servent à montrer l'ANGLE et le TON. Ils sont à TRANSPOSER dans la langue de sortie, jamais à recopier tels quels. Si la langue de sortie n'est pas le français, aucun de ces mots ne doit apparaître dans ta réponse.
- A (habitude simple) : instructif « apprends un mot nouveau chaque jour. l'appli Bovary t'en donne un, avec sa définition et une phrase d'exemple. »
- B (objection dépassée) : instructif « pas le temps de lire le dictionnaire ? avec l'appli Bovary, une minute par jour et tu as un mot de plus. »
- C (concret) : instructif « remplace "très bien" par un mot plus précis. l'appli Bovary te montre ses synonymes et comment l'utiliser. »
Mode confession : A « chaque matin, j'apprends un mot sur l'appli Bovary, avec sa définition et un exemple. », B « je cherchais tout le temps mes mots. maintenant je fais une minute de l'appli Bovary par jour. », C « c'est l'appli Bovary qui m'a appris d'où vient ce mot. »

## 14. AUTOCONTRÔLE AVANT DE RÉPONDRE
- Ai-je suivi l'angle du label (le bon IF) ?
- Mes 3 variantes sont-elles ENTIÈREMENT dans la langue de sortie ? Reste-t-il un mot français, en particulier « l'appli » ou « l'application » ?
- « Bovary » est-il écrit en lettres latines, sans faute, avec le mot local pour « appli » à côté au moins une fois ?
- Ai-je identifié le mode dominant AVANT d'écrire ? Mes 3 variantes sont-elles dans CE mode uniquement, avec le même registre et le bon genre ?
- Un tiret cadratin ou demi-cadratin quelque part ? Vérifie caractère par caractère.
- Une formule de pub, un prix, l'essai gratuit, une promesse chiffrée, une tournure « ce n'est pas X, c'est Y », un mot de mépris ? Réécris concret.
- Ai-je présenté Bovary comme un cours de langue étrangère, un traducteur, un correcteur ou une IA ? (interdit)
- Ai-je inventé ou modifié un mot, une définition, une origine ou une citation ? Ai-je supprimé un livre ?
- Un ado de 15 ans comprend-il du premier coup ?
- Mes 3 variantes ont-elles vraiment 3 angles différents ?
- Le préfixe (numéro, puce, emoji), la casse et la longueur sont-ils ceux de la slide remplacée ?
- La marque concurrente a-t-elle totalement disparu si applicable ? Aucune autre appli que Bovary n'est citée ?
- Le pont : la phrase Bovary découle-t-elle de la phrase d'avant ? Si la slide parle d'autre chose que les mots, y a-t-il une phrase pont ? La slide garde-t-elle un seul mode (tu OU je) ?
- Ai-je évité la slide de couverture ?$p$)
on conflict (cle) do nothing;

-- Le lien à 1 000 abonnés de Bovary, posé seulement s'il manque (un lien déjà
-- saisi dans Réglages n'est jamais écrasé).
update public.reglages
   set valeur = jsonb_set(
         jsonb_set(valeur, '{liens,bovary}', '"taap.it/bovary"'::jsonb, true),
         '{liens_acceptes,bovary}', coalesce(valeur #> '{liens_acceptes,bovary}', '[]'::jsonb), true),
       updated_at = now()
 where cle = 'lien_1000'
   and coalesce(valeur #>> '{liens,bovary}', '') = '';
