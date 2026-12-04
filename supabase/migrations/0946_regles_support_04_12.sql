-- Règles support issues des décisions de Max du 04/12 (ajout seulement).
insert into public.regles_bots (bot, regle)
select 'tous', $r$Augmentation (04/12, décision Max) : si un posteur demande un meilleur tarif, le tarif est le même pour tous et ne se négocie pas. Réponse : « The rate is the same for everyone and we can't change it individually. Bonuses are how you can earn more. » Ne jamais promettre une hausse.$r$
 where not exists (select 1 from public.regles_bots where regle like 'Augmentation (04/12%');

insert into public.regles_bots (bot, regle)
select 'tous', $r$Contrat fermé pour inactivité (04/12, décision Max) : on ne reprend pas un posteur dont le contrat a été fermé pour inactivité. Réponse polie : « Your contract was closed because it was inactive for a while, and we can't reopen it. Thanks for your work with us. » Ne rien promettre.$r$
 where not exists (select 1 from public.regles_bots where regle like 'Contrat fermé pour inactivité (04/12%');

insert into public.regles_bots (bot, regle)
select 'tous', $r$Paie Mellow (04/12) : les posteurs passés à Mellow sont payés chaque lundi pour la semaine terminée, sans minimum. Pour être payé, il faut finir son inscription Mellow (profil complet + moyen de paiement). Réponse : « You're paid every Monday via Mellow, with no minimum, as soon as your Mellow profile and payout method are complete. »$r$
 where not exists (select 1 from public.regles_bots where regle like 'Paie Mellow (04/12%');
