-- 1096 (13/12) : un « Kill & pay » de la liste du vendredi coupe pour les vues, pas pour des posts manquants.
-- La proposition reste en règle « absent » (contrainte ckd_propositions), mais la raison du compte devient ckd:vues,
-- que la page « collaboration terminée » et le bot traduisent par « the account wasn't getting views ».
do $$
declare
  d text;
  avant text := $a$  perform public.ckd_decider(v_prop, 'ne_pas_renouveler',
                             'Samedi automatique (liste du vendredi) : ' || l.categorie || coalesce(' · ' || l.raison, ''), null);
$a$;
  apres text := $b$  perform public.ckd_decider(v_prop, 'ne_pas_renouveler',
                             'Samedi automatique (liste du vendredi) : ' || l.categorie || coalesce(' · ' || l.raison, ''), null);
  -- 1096 : Kill & pay = coupé pour les vues (jamais « posts were missing »).
  if v_dec = 'kill_pay' then
    update public.comptes set non_renouveler_raison = 'ckd:vues' where id = c.id;
  end if;
$b$;
begin
  d := pg_get_functiondef('public.vendredi_executer_kill(uuid)'::regprocedure);
  if position(avant in d) = 0 then raise exception '1096 : bloc ckd_decider introuvable'; end if;
  execute replace(d, avant, apres);
end $$;
