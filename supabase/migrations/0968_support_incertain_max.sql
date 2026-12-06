-- 0968 (05/12, Max) : quand le bot du support n'est pas sûr (« We're checking » sans règle ni donnée ; paiement sans
-- verdict clair), la demande va à Max (niveau « max ») au lieu d'Adrien : le cron WhatsApp de Max (0960) la lui envoie
-- avec son code. Additif : un réglage ÉTEINT (inséré seulement s'il n'existe pas). Aucune ligne existante modifiée.
insert into public.reglages (cle, valeur)
values ('support_incertain_max', '{"mode":"off"}'::jsonb)
on conflict (cle) do nothing;
