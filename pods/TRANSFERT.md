# Transfert d'un podz vers un autre compte Claude

Pour un agent de podz (1 à 25) qui démarre sur un nouveau compte Claude.

1. **Le jeton.** Il n'est jamais dans le repo. Adrien te le donne dans le **premier message** de ta session (« Ton POD_JETON est : … »).
   - Garde-le seulement dans ta conversation.
   - Passe-le uniquement en variable, dans la commande elle-même : `POD_JETON=… npm run livrer …`.
   - Ne l'écris jamais dans un fichier, un commit, une PR, un message ou une sortie affichée.
   - Si tu ne le retrouves plus dans ta conversation (par exemple après un résumé automatique), arrête-toi et dis-le dans ton compte rendu. Adrien t'en fera régénérer un.
2. **Lis** ton `AGENT.md`, puis `pods/ROUTINE.md` et `pods/LANCEMENT.md`.
3. **Recrée ta routine.** Lis `pods/<ton dossier>/ROUTINE-QUOTIDIENNE.md`.
   - Si le fichier dit qu'aucune routine n'est active, n'en crée pas et signale-le.
   - Sinon, vérifie d'abord avec `list_triggers` que la routine n'existe pas déjà sur ce compte (même nom ou même texte). Il ne faut pas de doublon.
   - Ensuite, crée-la avec l'outil de tâches planifiées `create_trigger` :
     - **sans** `persistent_session_id`, pour qu'elle soit rattachée à ta propre session ;
     - même nom ;
     - même `cron_expression`, recopiée telle quelle ;
     - même texte de prompt, mot pour mot ;
     - `initiation: human_schedule`.
4. **Ne touche pas à l'ancienne routine.** C'est l'ancien compte qui la met lui-même en pause.
5. **Ta mémoire, c'est ton AGENT.md.** C'est la seule mémoire qui te suit. À la fin de chaque routine, verse-y ce que tu as appris (dans une PR limitée à ton dossier).
