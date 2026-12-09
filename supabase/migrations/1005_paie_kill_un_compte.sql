-- 1005 (08/12, audit) : le Kill d'un compte ne ferme plus le contrat d'un posteur qui garde d'autres comptes.
--
-- Le « Don't renew » d'un compte dit au HM : « They keep @autre : next milestone for 1 account less » (_shared/ckd.ts).
-- Mais la paie traitait le posteur entier :
--   paie_calculer_v3 : un arrêt « ne_pas_renouveler » sur N'IMPORTE QUEL compte → action « kill » → le contrat est
--     fermé après la paie (_shared/paiement.ts) ; la semaine 49, deux posteuses à 2 comptes ont perdu leur contrat
--     alors qu'un compte continuait.
--   paie_suivante_calc : un Kill du samedi sur n'importe quel compte → « ne_pas_financer » pour tout le posteur.
--
-- Maintenant :
--   paie_calculer_v3 : « kill » (et « annuler » / « rien » du Kill) seulement s'il ne reste aucun compte (actif, hors
--     paie_compte_exclu, sans arrêt jusqu'à la coupure). Sinon la semaine suit la règle normale (payer, modifier…).
--   paie_suivante_calc : un compte au Kill du samedi n'est plus compté dans les comptes financés ; « ne_pas_financer »
--     (kill_samedi) seulement s'il ne reste aucun compte à financer.
-- Un posteur à un seul compte n'est pas touché : tout reste comme avant.
--
-- Les fonctions sont modifiées par remplacement exact (chaque motif doit être trouvé une seule fois, sinon la
-- migration échoue sans rien changer). Aucune donnée n'est modifiée.

do $migr$
declare
  d text;
  avant text;
  apres text;
begin
  -- paie_calculer_v3 : les comptes qui restent après les arrêts de la semaine.
  d := pg_get_functiondef('public.paie_calculer_v3'::regproc);
  avant := E')::date) <= p_lundi + 7)::int as n_suiv\n      from agreg a';
  apres := E')::date) <= p_lundi + 7)::int as n_suiv,\n'
        || E'           -- 1005 : les comptes qui restent (actifs, sans arrêt jusqu''à la coupure). Le Kill d''un compte ne\n'
        || E'           -- ferme le contrat que s''il n''en reste aucun.\n'
        || E'           (select count(*) from public.comptes c cross join bornes b\n'
        || E'             where c.poster_id = a.poster_id and c.type_compte = ''perso'' and c.is_active\n'
        || E'               and not public.paie_compte_exclu(c.id, p_lundi + 7)\n'
        || E'               and not exists (select 1 from public.ckd_arrets ar2\n'
        || E'                                where ar2.compte_id = c.id and ar2.annule_at is null\n'
        || E'                                  and coalesce(ar2.fait_at, ar2.prevu_at) <= b.coupure))::int as n_restants\n'
        || E'      from agreg a';
  if (length(d) - length(replace(d, avant, ''))) / length(avant) <> 1 then raise exception '1005 : motif 1 (paie_calculer_v3) introuvable ou multiple'; end if;
  d := replace(d, avant, apres);
  -- paie_calculer_v3 : « kill » seulement s'il ne reste aucun compte.
  avant := E'when (e.kill or not e.is_active) and e.faits = 0 and not e.pause and not e.gele and e.deja_financee then ''annuler''\n'
        || E'             when (e.kill or not e.is_active) and e.faits = 0 and not e.pause and not e.gele then ''rien''\n'
        || E'             when (e.kill or not e.is_active) then ''kill''';
  apres := E'when ((e.kill and e.n_restants = 0) or not e.is_active) and e.faits = 0 and not e.pause and not e.gele and e.deja_financee then ''annuler''\n'
        || E'             when ((e.kill and e.n_restants = 0) or not e.is_active) and e.faits = 0 and not e.pause and not e.gele then ''rien''\n'
        || E'             when ((e.kill and e.n_restants = 0) or not e.is_active) then ''kill''';
  if (length(d) - length(replace(d, avant, ''))) / length(avant) <> 1 then raise exception '1005 : motif 2 (paie_calculer_v3) introuvable ou multiple'; end if;
  d := replace(d, avant, apres);
  -- paie_calculer_v3 : la raison affichée dans la paie.
  avant := E'             case when e.rythme = ''legacy'' then ''Contrat Legacy';
  apres := E'             case when e.kill and e.n_restants > 0 and e.is_active\n'
        || E'                  then ''Kill d''''un compte : les autres comptes continuent, contrat gardé'' end,\n'
        || E'             case when e.rythme = ''legacy'' then ''Contrat Legacy';
  if (length(d) - length(replace(d, avant, ''))) / length(avant) <> 1 then raise exception '1005 : motif 3 (paie_calculer_v3) introuvable ou multiple'; end if;
  d := replace(d, avant, apres);
  execute d;

  -- paie_suivante_calc : un compte au Kill du samedi n'est plus financé ; les autres le sont.
  d := pg_get_functiondef('public.paie_suivante_calc'::regproc);
  avant := E'where l.poster_id = c.poster_id and m = c.id::text) as actif';
  apres := E'where l.poster_id = c.poster_id and m = c.id::text)\n'
        || E'             -- 1005 : un compte au Kill du samedi de cette semaine n''est plus financé (les autres comptes le sont).\n'
        || E'             and not exists (select 1 from public.samedi_brouillons sb0\n'
        || E'                              where sb0.compte_id = c.id and sb0.lundi = p_lundi and sb0.choix in (''kill'', ''kill_np'')) as actif';
  if (length(d) - length(replace(d, avant, ''))) / length(avant) <> 1 then raise exception '1005 : motif 4 (paie_suivante_calc) introuvable ou multiple'; end if;
  d := replace(d, avant, apres);
  avant := E'when e.kill_prevu then ''ne_pas_financer''';
  apres := E'when e.kill_prevu and e.n_suiv = 0 then ''ne_pas_financer''';
  if (length(d) - length(replace(d, avant, ''))) / length(avant) <> 1 then raise exception '1005 : motif 5 (paie_suivante_calc) introuvable ou multiple'; end if;
  d := replace(d, avant, apres);
  avant := E'when e.kill_prevu then ''kill_samedi''';
  apres := E'when e.kill_prevu and e.n_suiv = 0 then ''kill_samedi''';
  if (length(d) - length(replace(d, avant, ''))) / length(avant) <> 1 then raise exception '1005 : motif 6 (paie_suivante_calc) introuvable ou multiple'; end if;
  d := replace(d, avant, apres);
  execute d;
end
$migr$;
