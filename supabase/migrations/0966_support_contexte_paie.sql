-- 0966 (05/12, Max) : à toute plainte de paiement, le bot du support voit TOUT ce que l'OS sait de la paie du posteur,
-- quel que soit son canal actuel (un posteur passé de Ruul à Mellow garde ses anciennes lignes) :
--   - mellow_taches : ses tâches Mellow (semaine, statut, montant, payée le, erreur, à vérifier) ;
--   - ruul_paiements : ses lignes Ruul avec le statut Ruul de la ligne (ruul_statut, ruul_echec) ;
--   - ruul_lot_envois : les paquets Ruul (paiement Ruul) qui contiennent son email Ruul ou son email (statut Ruul, résultat, erreur).
-- Ajout seulement : une nouvelle fonction en lecture, lue par la fonction support à côté de support_contexte.

create or replace function public.support_contexte_paie(p_poster uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path to 'public'
as $function$
declare
  pr public.profiles%rowtype;
  v_emails text[];
begin
  if coalesce(auth.role(), '') <> 'service_role' and not public.is_admin() then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  select * into pr from public.profiles where id = p_poster;
  if not found then return null; end if;
  -- Les paquets Ruul portent l'email Ruul du posteur (profiles.ruul_email), sinon son email.
  v_emails := array_remove(array[lower(nullif(btrim(coalesce(pr.ruul_email, '')), '')), lower(nullif(btrim(coalesce(pr.email, '')), ''))], null);
  return jsonb_build_object(
    'mellow_taches', coalesce((select jsonb_agg(jsonb_build_object('semaine', t.semaine, 'source', t.source, 'statut', t.statut,
                                                                   'montant', t.montant, 'devise', t.devise, 'cree_at', t.cree_at,
                                                                   'valide_at', t.valide_at, 'payee_at', t.payee_at, 'erreur', t.erreur,
                                                                   'a_verifier', t.a_verifier) order by t.semaine desc nulls last)
                                 from (select * from public.mellow_taches q where q.poster_id = p_poster
                                        order by q.semaine desc nulls last, q.cree_at desc limit 8) t), '[]'::jsonb),
    'ruul_lignes', coalesce((select jsonb_agg(jsonb_build_object('semaine', rp.semaine, 'statut', rp.statut, 'montant', rp.montant,
                                                                 'bonus', rp.bonus, 'retenue', rp.retenue, 'paye_at', rp.paye_at,
                                                                 'raison_report', rp.raison_report, 'ruul_statut', rp.ruul_statut,
                                                                 'ruul_echec', rp.ruul_echec, 'ruul_maj_at', rp.ruul_maj_at,
                                                                 'lot', l.statut, 'lot_paye_at', l.paye_at) order by rp.semaine desc)
                               from (select * from public.ruul_paiements q where q.poster_id = p_poster order by q.semaine desc limit 6) rp
                               left join public.ruul_lots l on l.id = rp.lot_id), '[]'::jsonb),
    'ruul_lot_envois', case when cardinality(v_emails) = 0 then '[]'::jsonb else
      coalesce((select jsonb_agg(jsonb_build_object('semaine', e.semaine, 'paquet', e.numero, 'resultat', e.resultat,
                                                    'statut_ruul', e.statut_ruul, 'statuts_lignes', e.resume -> 'byStatus',
                                                    'envoye_at', e.tente_at, 'lu_at', e.lu_at, 'erreur', left(e.erreur, 300))
                                 order by e.tente_at desc nulls last)
                  from (select le.*, l.semaine from public.ruul_lot_envois le
                          join public.ruul_lots l on l.id = le.lot_id
                         where exists (select 1 from unnest(le.emails) m where lower(btrim(m)) = any(v_emails))
                         order by le.tente_at desc nulls last limit 4) e), '[]'::jsonb) end
  );
end;
$function$;

revoke all on function public.support_contexte_paie(uuid) from public, anon;
grant execute on function public.support_contexte_paie(uuid) to authenticated, service_role;
