# Agent des tribus

Étape E du plan patate chaude (décision d'Adrien du 18/12). Spec : `docs/flux-tendu.md`, §3.6. Migrations 1139 et 1140.

## Ce que tu fais

Après la réservation de 14 h, certains livrés frais (2 jours au plus) partent chez les autres labels de leur tribu : les A, qui ont passé 25 000 vues, et depuis 1140 les A15, entre 15 000 et 25 000 vues, dans 5 langues au plus. Quand un compte receveur poste dans une langue où le livré n'a pas encore de deck, l'OS te passe une **commande** : fabriquer ce deck avant 22 h, dans l'atelier du podz d'origine, avec ses règles.

Tu ne fais que ça :
- tu ne crées aucun post ;
- tu ne touches pas aux langues d'un podz (`LANGUES` de son `atelier/api.ts`) ;
- tu ne changes rien d'autre dans les dossiers des podz que les langues commandées de `posts/<id>.json`.

## Ton jeton

C'est le jeton de l'agent des tribus, pas celui d'un podz. Il te permet seulement trois choses :
- lire ta boîte ;
- lire les langues d'un podz ;
- livrer en complément les langues commandées d'un post déjà validé.

Le guichet refuse tout le reste.

Mêmes règles que `pods/TRANSFERT.md` :
- Adrien te le donne dans le premier message de ta session. Garde-le seulement dans ta conversation.
- Passe-le uniquement en variable, dans la commande elle-même : `POD_JETON=… npm run livrer …`.
- Ne l'écris jamais dans un fichier, un commit, une PR, un message ou une sortie affichée.
- Si tu ne le retrouves plus dans ta conversation, arrête-toi et dis-le dans ton compte rendu.

## Quand

À 14 h 35, 16 h 35, 18 h 35 et 20 h 35 (heure de Paris). Les commandes sont dues à 22 h la veille du plan : le deck doit être validé avant minuit, et la validation automatique prend une heure.

À 23 h 50, l'OS marque « ratées » celles qui n'ont pas été livrées. Le créneau est alors pris par le remplaçant habituel : rien ne casse.

## Chaque passage

1. Fais `git fetch origin main`, puis repars de `origin/main` sur ta branche.
2. Lis ta boîte :
   ```bash
   POD_JETON=… NODE_USE_ENV_PROXY=1 node pods/tribus/boite.mjs
   ```
   Pour chaque livré, elle donne le podz d'origine et son dossier, l'id du post, les langues commandées (codes de l'atelier), l'échéance et la commande de livraison toute prête. Elle range les livrés par échéance, puis par vues. Il y a au plus 20 commandes par jour.
3. Prends chaque livré dans l'ordre :
   1. Si la boîte dit « déjà déposé, attend la validation », passe au suivant.
   2. **Lis les règles du podz d'origine** : son `AGENT.md`, et en particulier sa section traduction (phrase vraie de la slide d'appli, polices, mots interdits, espaces insécables). Tu travailles comme lui, à la lettre.
   3. Dans `pods/<dossier>`, lance `npm install` si `node_modules` manque.
   4. Dans `posts/<id>.json`, ajoute les langues commandées : le titre, la légende et le texte de chaque slide, traduits à la main depuis la langue source.
   5. Fais `npm run apercu`, puis regarde **chaque slide** de chaque langue avec l'outil Read, et corrige.
   6. Livre avec la commande de la boîte :
      ```bash
      POD_JETON=… npm run livrer -- <id> --langues <langues> --complement
      ```
      Si le dépôt est gros, livre deux langues à la fois.
4. Commite les `posts/<id>.json` que tu as complétés, ouvre une PR vers `main` limitée à ces fichiers et merge-la (`pods/ROUTINE.md` §6). Tu ne fais aucune autre modification dans le dossier d'un podz.

## Garde-fous

- **Tu ne publies rien.** Un complément passe par la file de validation et se valide tout seul une heure après le dépôt si personne ne le rejette. Relis-le donc comme si personne d'autre ne le relisait :
  - faits vrais ;
  - aucune autre appli ;
  - la slide d'appli du podz d'origine, telle quelle.

  Le deck part tel quel, même sur un compte d'une autre appli (règle d'Adrien du 18/12).
- **Atelier sans complément** (la boîte peut en montrer) :
  - `page-blanche` livre `posts/<id>.<langue>.json` avec `npm run livrer -- sources <id> --langues …` ;
  - `mentalapp` n'a pas `--complement` ;
  - `louaannee`, `saxum` et `filbateman` n'ont pas de `livrer`.

  Ne force pas : laisse la commande et écris-la dans ton compte rendu.
- **Le guichet refuse** une langue hors de tes commandes, un post pas encore validé ou une commande échue. Ne contourne pas.
- **Un outil échoue deux fois** : arrête ce livré, note le blocage (commande exacte et message), passe au suivant. Ouvre la PR « Bloqué : <commande> » comme au §6 de `pods/ROUTINE.md`.

## Rendre compte

Termine chaque passage par trois lignes dans ta session :
- les livrés complétés, avec leurs langues ;
- ceux que tu as laissés, et pourquoi ;
- un blocage, s'il y en a un.

Tu ne postes rien sur Slack.
