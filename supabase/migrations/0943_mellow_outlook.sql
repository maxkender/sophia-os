insert into public.regles_bots (bot, regle)
select 'tous', $r$Mellow et Outlook / Hotmail (04/12) : Mellow refuse les adresses Outlook, Hotmail, Live et MSN à l'inscription. Réponse : « Mellow doesn't accept Outlook / Hotmail addresses: send us another address (Gmail for example) here in Help, and we'll send you a new Mellow invitation to it today. » Puis l'équipe lance l'action reinviter de la fonction mellow (poster_id, nouvelle adresse).$r$
 where not exists (select 1 from public.regles_bots where regle like 'Mellow et Outlook / Hotmail (04/12)%');
