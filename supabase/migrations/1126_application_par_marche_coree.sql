-- 17/12 (Max) : « tous les créateurs coréens qui arrivent vont immédiatement sur Sophia uniquement pour l'instant ».
-- Nouveau réglage (ajout seulement) lu par manage-users avant la répartition des applications ; le label est ensuite
-- choisi comme d'habitude (performance d'abord, réserve, diversité).
insert into public.reglages (cle, valeur)
values ('application_par_marche', '{"langues": {"ko": "sophia"}, "pays": {"KR": "sophia"}}'::jsonb)
on conflict (cle) do nothing;
