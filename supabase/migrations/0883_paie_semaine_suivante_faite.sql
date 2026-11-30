-- 0883 (30/11, paie W48) : une semaine suivante marquée « faite à la main » (paie_semaines.semaine_suivante_faite_at)
-- n'est plus financée par l'OS. Avant : le drapeau ne changeait que « ne_pas_financer » en « deja_financee » ; une
-- ligne « financer » restait financée (W49 créée et financée en double de ce qui a été fait à la main, ou pour un
-- posteur en pause). Maintenant : drapeau posé → « deja_financee », sans montant. Seule la fin de
-- paie_suivante_calc change (remplacement de texte sur la définition en base, ancienne version gardée dans
-- fonctions_sauvegarde). Appliquée le 30/11 à 06:40 (Paris).
do $mig$
declare
  ancien text := pg_get_functiondef('public.paie_suivante_calc(date, jsonb)'::regprocedure);
  d text := ancien;
begin
  if position('and d.semaine_suivante_faite_at is null' in d) > 0 then
    raise notice 'déjà appliquée';
    return;
  end if;
  insert into public.fonctions_sauvegarde (nom, migration, def) values ('paie_suivante_calc', '0883', ancien);
  d := replace(d,
    $o$case when d.a = 'ne_pas_financer' and d.semaine_suivante_faite_at is not null
              then 'deja_financee' else d.a end,$o$,
    $n$case when d.semaine_suivante_faite_at is not null
                    and d.a in ('ne_pas_financer', 'financer', 'financer_double', 'financer_normal')
              then 'deja_financee' else d.a end,$n$);
  d := replace(d,
    $o$case when d.a in ('financer', 'financer_double', 'financer_normal')
              then d.tarif$o$,
    $n$case when d.a in ('financer', 'financer_double', 'financer_normal') and d.semaine_suivante_faite_at is null
              then d.tarif$n$);
  if position('and d.semaine_suivante_faite_at is null' in d) = 0
     or position($c$d.a in ('ne_pas_financer', 'financer', 'financer_double', 'financer_normal')$c$ in d) = 0 then
    raise exception 'paie_suivante_calc : texte inattendu, rien n''est changé';
  end if;
  execute d;
end
$mig$;
