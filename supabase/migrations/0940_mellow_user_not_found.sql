insert into public.regles_bots (bot, regle)
select 'tous', $r$Mellow « User … was not found » (03/12) : venait de l'ancien bouton « Open Mellow » du tableau de bord (lien d'invitation), corrigé le 04/12. Réponse : le compte Mellow n'a rien ; créer le compte depuis l'email d'invitation de Mellow (vérifier les spams), ou s'il est déjà créé, se connecter sur my.mellow.io.$r$
 where not exists (select 1 from public.regles_bots where regle like 'Mellow « User … was not found »%');
