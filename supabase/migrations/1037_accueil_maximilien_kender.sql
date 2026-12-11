-- 09/12 (Max) : « il faut envoyer les accueils comme l'Upwork VIk Studios ».
-- Les NOUVEAUX contrats de l'organisation Upwork « Maximilien Kender » (Calyra) reçoivent l'accueil
-- automatique (posteur créé, bienvenue sur Upwork, paiements par milestones Upwork), comme VIk Studios.
-- Seulement les contrats qui commencent à partir de maintenant : les créateurs Calyra déjà en place
-- ne reçoivent rien. Ajout seulement : aucune donnée existante modifiée.
insert into public.reglages (cle, valeur)
values ('accueil_mk_depuis', to_jsonb(now()))
on conflict (cle) do nothing;
