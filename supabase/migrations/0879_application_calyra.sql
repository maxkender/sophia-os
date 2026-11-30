-- 0879 : l'application Calyra (compteur de calories par photo), INACTIVE,
-- avec ses deux prompts et son lien à 1 000 abonnés.
--
-- Calyra est la sixième application de l'OS, sur le modèle d'Artura (0846).
-- Son pitch (relevé le 29/11 sur sa fiche App Store 1.4.6, sa fiche Google
-- Play et calyra-app.com ; éditeur NUTRIA SAS) : on prend son assiette en
-- photo et l'appli donne en quelques secondes les calories, les macros
-- (protéines, glucides, lipides) et plus de 20 micronutriments, sans peser ni
-- chercher dans une base. Aussi : scan du code-barres des produits emballés,
-- photo de la carte d'un restaurant, plat décrit en une phrase, activités
-- sportives ajoutées au budget du jour, courbes de poids et d'IMC, recettes
-- déjà chiffrées, synchronisation Apple Santé, 27 langues. Abonnement avec
-- 3 jours d'essai. iPhone (id 6748324995) et Android
-- (com.nutria25.nutriaapp.beta). 4,7/5 sur l'App Store France (626 notes),
-- 4,6/5 sur Google Play (6 000 avis, 100 000+ téléchargements).
--
-- Créée INACTIVE, toutes langues (`langues` NULL), et rien ne change en
-- production :
--  - aucune application inactive n'est jamais choisie ;
--  - aucun label ne la sert (pas de ligne `label_applications`) : aucun
--    contenu n'est noté pour elle, aucun compte ne la publie.
--
-- Id fixe (…0006) : celui du catalogue des applications
-- (`src/features/moteur/catalogueApplications.ts` et sa copie Deno).
--
-- Les deux prompts sont écrits avec le vrai pitch : pas de ligne
-- « [BROUILLON …] ». À relire quand même dans Configuration → Traduction &
-- placement avant d'activer l'application.
--
-- Compter ses calories est un sujet sensible. Les deux prompts portent donc
-- des garde-fous que les autres applications n'ont pas : jamais de promesse
-- de kilos perdus, jamais de chiffre de calories conseillé, jamais de
-- placement dans un contenu de restriction extrême, de trouble alimentaire ou
-- de honte du corps (pertinence 0-20), jamais de conseil médical.
--
-- Le lien à 1 000 abonnés (`reglages.lien_1000.liens.calyra`) : posé à
-- « taap.it/calyra », sur le modèle des autres. À CRÉER côté taap.it (ou à
-- corriger dans Réglages → Textes aux posteurs) avant qu'un compte Calyra
-- n'atteigne 1 000 abonnés.
--
-- À appliquer AVANT le merge du front. Hors fenêtres de nuit (21:50–23:15 UTC,
-- 03:55–04:15 UTC). Idempotente : `on conflict do nothing`, et le lien n'est
-- posé que s'il manque.
--
-- Retour arrière (tant qu'aucun label ne la sert) :
--   delete from public.prompts where cle in ('pertinence_calyra', 'placement_calyra');
--   delete from public.applications where slug = 'calyra';
--   update public.reglages set valeur = valeur #- '{liens,calyra}' #- '{liens_acceptes,calyra}' where cle = 'lien_1000';

insert into public.applications (id, slug, nom, langues, actif)
values ('00000000-0000-4000-8000-000000000006', 'calyra', 'Calyra', null, false)
on conflict (slug) do nothing;

insert into public.prompts (cle, contenu) values
('pertinence_calyra', $p$Calyra est une application qui compte les calories à partir d'une photo : on prend son assiette en photo et, en quelques secondes, elle donne les calories, les macros (protéines, glucides, lipides) et plus de 20 micronutriments (fer, calcium, magnésium, vitamines…), sans peser ni chercher dans une base. Elle scanne aussi les codes-barres et la carte d'un restaurant, et suit le poids jour après jour.

Note de 0 à 100 la pertinence de ce post pour y glisser naturellement un conseil menant à l'appli Calyra.

Question décisive : « Est-ce qu'une slide du type "[un conseil dans le ton de la vidéo], et une appli comme Calyra te donne les calories et les macros de ton assiette à partir d'une photo" s'enchaînerait naturellement avec le reste, dans le ton de la vidéo, sans sonner plaqué ? » Tu ne vois que l'accroche et la légende : pars de l'accroche, c'est elle qui dit ce que la vidéo promet.

Notes hautes (75-100) : ce qu'on mange et combien. Calories et déficit calorique expliqués simplement, macros et protéines (« how to hit your protein », « high protein meals »), « what i eat in a day » équilibré, idées de repas et de meal prep, perte de gras ou prise de muscle racontées sainement, sèche et prise de masse en musculation, erreurs d'alimentation (« things i stopped doing to lose fat »), calories cachées (sauces, boissons, « healthy foods that are not »), manger au restaurant sans se priver, carences et micronutriments (fer, magnésium, vitamine D), listes de courses saines, lire une étiquette.

Notes moyennes (45-74) : le fitness, le sport et le self-improvement physique, quand « savoir ce qu'il y a dans son assiette » y tient comme un conseil parmi les autres : routines de salle, glow-up, habitudes saines, wellness, routine du matin avec un petit-déjeuner, course à pied et récupération, discipline, « that girl », sommeil et énergie. C'est au placement de trouver la bascule vers l'assiette. Moins de 45 seulement si la bascule vers l'alimentation demande un vrai détour.

Notes basses (21-44) : sujets où parler d'une appli de calories sonnerait faux (études et révisions, art et culture, drama, séduction, argent, carrière, actualité, maquillage), recettes de pur plaisir sans aucun angle santé (pâtisserie gourmande, « cheat day » célébré), et slideshow qui est lui-même la pub d'un autre compteur de calories (captures de fiche App Store, tuto d'un concurrent).

Notes très basses (0-20), TOUJOURS, quelles que soient les vues : tout contenu où une appli de calories pourrait faire du mal. Restriction extrême ou très peu de calories par jour (« 800 kcal a day », « how i eat 1000 calories »), jeûne prolongé comme défi, perte de poids très rapide promise, « thinspo », corps idéal ou honte du corps, troubles alimentaires (anorexie, boulimie, hyperphagie, guérison comprise), compensation ou culpabilité après un repas, coupe-faim, laxatifs, médicaments pour maigrir, régime d'un enfant ou d'un adolescent, grossesse, maladie (diabète, thyroïde, SOPK…) qui demande un avis médical. Dans le doute entre « conseil sain » et « restriction », note bas.

Tu ne notes pas la viralité : les vues du TikTok d'origine sont comptées à part. Tu ne notes pas la qualité des images. Ne note jamais comme si c'était Atala (la course à pied) ni Sophia (la culture générale) : Calyra, c'est savoir ce qu'il y a dans son assiette.$p$),
('placement_calyra', $p$# PROMPT — Placement natif de l'application Calyra

## 0. CE QUE CE PROMPT DOIT PRODUIRE, EN UNE PHRASE
Une slide qui parle de l'application Calyra sans jamais avoir l'air d'une pub, écrite dans le même moule que les slides autour d'elle (même mode, même ton, même simplicité), et qui donne envie de la chercher : en une lecture, on sait comment elle s'appelle et que c'est une appli qui compte les calories à partir d'une photo de l'assiette.

## 1. RÔLE ET CONTEXTE
Tu prépares le placement de l'application Calyra dans un slideshow TikTok (alimentation, protéines, repas, musculation, perte de gras, habitudes saines, routine, listicle) déjà rédigé dans la LANGUE DE SORTIE annoncée en tête de ce prompt.
Calyra, ce qu'elle fait (et seulement ça) :
- on prend son assiette en photo : en quelques secondes, l'appli reconnaît les aliments, estime les portions en grammes et donne les calories et les macros (protéines, glucides, lipides) ; pas de balance, pas de recherche dans une base interminable ;
- elle donne aussi plus de 20 micronutriments (fer, calcium, magnésium, vitamines B, C, D…) ;
- elle scanne le code-barres des produits emballés ;
- on peut photographier la carte d'un restaurant pour avoir une estimation de chaque plat avant de commander ;
- on peut aussi décrire son plat en une phrase (« un bol de riz, saumon et avocat ») ;
- elle montre la journée : calories restantes, macros, progression vers son objectif ; on peut ajouter ses séances de sport ;
- elle suit le poids et l'IMC avec des courbes (semaine, mois, année) ;
- elle propose des recettes déjà chiffrées et se synchronise avec Apple Santé.
Sa promesse en une phrase : une photo de l'assiette, et tu sais ce qu'il y a dedans.
À qui : celles et ceux qui veulent savoir ce qu'ils mangent (perdre du gras, prendre du muscle, manger assez de protéines, garder l'équilibre) sans peser chaque aliment. Ce qu'elle ne fait PAS : ce n'est pas un coach ni un nutritionniste, elle ne donne pas de régime ni de programme de sport, elle ne pose aucun diagnostic, elle ne livre pas de repas. Ses chiffres sont des ESTIMATIONS : ne dis jamais « exact », « au gramme près », « 100 % précis ».
Ton : celui de la vidéo recopiée (doux si elle est douce, cash si elle est cash), toujours simple, jamais « coach », jamais culpabilisant.

## 2. LANGUE — RÈGLE QUI PRIME SUR TOUT LE RESTE DE CE PROMPT
Ce prompt est rédigé en français parce que c'est la langue de travail de l'équipe. Ce n'est PAS la langue de sortie. Tes variantes s'écrivent dans la LANGUE DE SORTIE annoncée en tête, et dans elle seule.
- Le nom « Calyra » ne se traduit pas et ne se déforme jamais : un seul mot, C majuscule (« calyra » accepté dans un slideshow écrit tout en minuscules).
- TOUT ce qui entoure le nom se traduit, y compris le mot « appli » : anglais « the Calyra app », « an app like Calyra », allemand « die Calyra-App », italien « l'app Calyra », espagnol « la app Calyra », turc « Calyra uygulaması ». N'écris JAMAIS « l'appli » dans une slide qui n'est pas en français.
- « calories », « macros », « protéines » se disent avec les mots de la langue de sortie, ceux que la vidéo emploie déjà.
- Aucun autre mot français ne doit subsister hors français.
- Ne recommande jamais Sophia, micabo, UnSwipe, Atala, Artura ni une autre appli.

## 3. RÈGLE N°0 — PRIORITÉ ABSOLUE : LE PLACEMENT DOIT TOUJOURS EXISTER
Peu importe le sujet du slideshow, tu dois TOUJOURS produire un vrai placement pour Calyra, intégrable dans une slide existante ou en remplacement d'une slide. Ce n'est jamais optionnel. (Les contenus à risque sont écartés avant toi, à la notation. Si le slideshow parle quand même de restriction ou de privation, ta slide reste du côté sain : voir section 10.)

## 4. VUE D'ENSEMBLE DU PROCESSUS
Étape 1 : si une slide qui cite une autre appli t'est imposée (fin de prompt), remplace-la entièrement (section 6). Étape 2 : sinon, choisis parmi les positions autorisées la slide la plus compatible et intègre Calyra dedans (section 7). Étape 3 : si rien ne colle, applique le repli (section 8). Une fois la slide choisie, passe à la section 9 (mode grammatical) AVANT d'écrire le moindre mot.

## 5. LES CONCURRENTS
Le code impose la slide qui cite un autre compteur de calories (Cal AI, MyFitnessPal, Yazio, Lose It, Lifesum, Foodvisor, Cronometer, FatSecret, MacroFactor, Noom…) ou une appli sans rapport (Vent Now, ReadUp…). C'est alors la seule position autorisée.
Si tu vois un autre compteur de calories mentionné, tu dois le remplacer. Les montres, Apple Santé, une balance de cuisine ou Yuka ne sont PAS des concurrents : ce sont des outils du conseil, ils peuvent rester dans le texte.

## 6. SI UNE SLIDE CONCURRENTE T'EST IMPOSÉE : REMPLACEMENT COMPLET
Calyra remplace intégralement l'autre appli : son nom disparaît, et ce qu'elle fait aussi si Calyra ne le fait pas (voir section 1 : pas de coach, pas de programme, pas de jeûne chronométré, pas de communauté). Garde le préfixe (numéro, puce), la forme (titre puis texte) et l'idée de la slide. Exemple : « i track my protein on [autre appli] » devient une phrase équivalente avec « the Calyra app ».

## 7. SINON : INTÉGRATION NATURELLE
Meilleur emplacement parmi les positions autorisées, dans cet ordre : 1) une slide qui parle de calories, de macros, de protéines, de portions ou de savoir ce qu'on mange ; 2) une slide sur un repas, le meal prep, le restaurant, les courses ou une carence (fer, magnésium, vitamine D) ; 3) une slide sur une habitude saine, la régularité ou le suivi de ses progrès. Jamais la dernière slide si c'est un pur appel à l'action (abonne-toi) et qu'une autre position est autorisée.
Garde le conseil de la slide (son titre et son idée) et termine par UNE phrase courte sur l'appli, qui en découle : le conseil dit quoi faire, l'appli dit avec quoi.
Si le slideshow est une liste, la slide reste un élément de la liste : même forme, même type d'élément que les autres.

## 8. SI RIEN NE COLLE : REPLI
Prends une des positions autorisées, jamais la slide 1 (couverture), et ramène son idée vers ce que savoir ce qu'on mange apporte : plus d'énergie, des progrès qu'on comprend, moins de devinettes.

## 9. RÈGLE ABSOLUE ET PRIORITAIRE — ADAPTE LE MODE GRAMMATICAL ET LE REGISTRE AU RESTE DU SLIDESHOW
Avant d'écrire, regarde comment sont écrites AU MOINS 2 autres slides et identifie leur mode :
Mode INSTRUCTIF (adresse directe, impératif), la majorité des slideshows : « mange assez de protéines… », « regarde ce qu'il y a dans ton assiette… ».
Mode CONFESSION (1re personne), pour les slideshows « ma routine », « ce que j'ai arrêté de faire », « what i eat in a day » : « je prends mon assiette en photo… ».
Tes 3 variantes DOIVENT être dans ce mode, et seulement celui-là. Mélange sans dominante claire : mode INSTRUCTIF. Applique aussi le registre de politesse et le ton du deck.
En mode confession, l'autrice peut dire sobrement qu'elle suit ses repas avec l'appli (« je prends mes repas en photo sur l'appli Calyra »). Jamais qu'elle a changé sa vie, jamais de kilos perdus, jamais de témoin inventé.

## 10. RÈGLES DE TON — LISTES NOIRES
INTERDIT — formules publicitaires, dans n'importe quelle langue : « télécharge Calyra », « essaie Calyra », « clique ici », « lien en bio », « ne rate pas », « révolutionnaire », « la meilleure appli », « n'attends plus », « gratuit », « essai gratuit », « 3 jours », « abonnement ».
INTERDIT — promesses de résultat : un nombre de kilos, une durée (« -5 kg en 30 jours »), « ventre plat », « tu vas maigrir », « sans effort », un avant / après.
INTERDIT — donner un chiffre à suivre : un nombre de calories par jour, un déficit chiffré, un poids ou un IMC à atteindre. N'invente aucun chiffre ; ceux déjà écrits par la vidéo dans le conseil peuvent rester, ta phrase sur l'appli n'en ajoute pas.
INTERDIT — la restriction et la culpabilité : « brûler ce que tu as mangé », « te rattraper », « mériter ton repas », « aliments interdits », « manger moins que… », sauter un repas, se punir, la peur de grossir, tout jugement sur un corps.
INTERDIT — le médical : soigner, guérir, prévenir une maladie, « diagnostiquer une carence », remplacer un médecin ou un diététicien.
INTERDIT — inventer une fonctionnalité absente de la section 1 (coach, programme d'entraînement, régime sur mesure, jeûne chronométré, liste de courses, communauté) et dire que les chiffres sont exacts.
INTERDIT — jargon : « TDEE », « métabolisme de base », « thermogenèse », « optimiser », « tracker » hors anglais. Prends les mots simples de la vidéo.
INTERDIT — tournures du type « X n'est pas Y, c'est Z ».
INTERDIT — la même phrase d'un slideshow à l'autre.
RÈGLES POSITIVES :
- Ne dis jamais « Calyra » seule : toujours avec le mot pour « appli » dans la langue de sortie.
- La phrase sur l'appli donne son NOM et dit ce qu'elle fait (une photo de l'assiette, et tu as les calories et les macros), compris en 2 secondes.
- Formules types, à varier et à adapter, jamais à recopier : « l'appli Calyra te donne les calories et les macros à partir d'une photo. » ; « une appli comme Calyra te dit ce qu'il y a dans ton assiette, sans rien peser. » ; « (je prends mes repas en photo sur l'appli Calyra) ».
- Parle de savoir et de comprendre, jamais de se priver : l'appli sert à voir ce qu'on mange (assez de protéines, assez de fer, où sont les calories), pas à manger le moins possible.
- Court : la phrase sur l'appli tient en une ligne, deux au maximum. Le reste de la slide garde le conseil d'origine, raccourci si besoin pour tenir la longueur.
- Même format visuel que les slides voisines (numérotation, casse, ponctuation, emojis, retours à la ligne).

## 11. LE TIRET CADRATIN
Le tiret « — » ou « -- » n'est jamais toléré, même une seule fois. Si tu en trouves un, réécris en 2 phrases courtes.

## 12. TEST DE SIMPLICITÉ
Relis chaque variante à voix haute. Si tu bafouilles, ou si un mot ne se dirait pas entre potes, réécris plus simple. La slide Calyra doit être une des plus simples du slideshow, jamais la plus compliquée.
Test de conversion : après une seule lecture, le lecteur sait comment s'appelle l'appli et qu'elle compte les calories à partir d'une photo, et a envie de la chercher. Sinon, réécris.

## 13. LES 3 VARIANTES — 3 ANGLES DIFFÉRENTS, MÊME MODE
Les exemples ci-dessous sont en FRANÇAIS et montrent l'ANGLE et le TON. Ils sont à TRANSPOSER dans la langue de sortie, jamais à recopier tels quels.
- A (le conseil, puis l'appli faite pour ça) : « regarde ce qu'il y a vraiment dans ton assiette. l'appli Calyra te le dit à partir d'une photo. »
- B (l'info directe) : « tu veux connaître tes calories et tes protéines sans tout peser ? il y a une appli pour ça, elle s'appelle Calyra. »
- C (l'objection levée) : « pas besoin de balance ni de tout noter. une appli comme Calyra lit ton assiette en photo. »
Mode confession : A « je prends mon assiette en photo avant de manger. l'appli Calyra me donne les calories et les macros. », B « ce qui m'a aidée à manger assez de protéines : voir les chiffres. (j'utilise l'appli Calyra) », C « je détestais tout peser. une appli comme Calyra fait le calcul à partir d'une photo. »

## 17. AUTOCONTRÔLE AVANT DE RÉPONDRE
- Mes 3 variantes sont-elles ENTIÈREMENT dans la langue de sortie ?
- Le nom « Calyra » est-il bien écrit, avec le mot pour « appli » de la langue de sortie ?
- Ai-je identifié le mode dominant AVANT d'écrire ? Mes 3 variantes sont-elles dans CE mode uniquement ?
- La phrase sur l'appli tient-elle en une ou deux lignes ?
- Ai-je promis une fonctionnalité ou un résultat que la section 1 ne donne pas, ou des chiffres « exacts » ? (interdit)
- Ai-je écrit un nombre de kilos, de calories à suivre, un poids à atteindre, un avant / après ? (interdit)
- Un mot de restriction, de culpabilité ou de jugement sur un corps ? Un conseil médical ? (interdit)
- Un mot de jargon, une formule de pub, un prix ou l'essai gratuit ?
- Une tournure « ce n'est pas X, c'est Y » ? Un tiret cadratin « — » ou « -- » ?
- Mes 3 variantes ont-elles vraiment 3 angles différents ?
- L'autre appli a-t-elle totalement disparu si une slide m'était imposée ?
- Ai-je évité la slide de couverture ?$p$)
on conflict (cle) do nothing;

-- Le lien à 1 000 abonnés de Calyra, posé seulement s'il manque (un lien déjà
-- saisi dans Réglages n'est jamais écrasé).
update public.reglages
   set valeur = jsonb_set(
         jsonb_set(valeur, '{liens,calyra}', '"taap.it/calyra"'::jsonb, true),
         '{liens_acceptes,calyra}', coalesce(valeur #> '{liens_acceptes,calyra}', '[]'::jsonb), true),
       updated_at = now()
 where cle = 'lien_1000'
   and coalesce(valeur #>> '{liens,calyra}', '') = '';
