insert into public.regles_bots (bot, regle)
select 'tous', $r$#ad (04/12, décision Max) : si un posteur demande s'il doit mettre #ad ou un label « contenu publicitaire » : oui, quand la loi de son pays l'exige, on le met. Réponse : « Yes: if it's required where you live, add #ad (or turn on TikTok's "Branded content" / "Promotional content" toggle). It doesn't hurt your post. »$r$
 where not exists (select 1 from public.regles_bots where regle like '#ad (04/12%');
