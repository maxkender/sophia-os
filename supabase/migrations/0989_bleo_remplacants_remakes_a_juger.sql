-- 0989 : BLEO, le remplaçant d'un créneau hors plan sert les remakes à juger avant la tierlist
--
-- Le 7/12, 60 comptes ont changé de label après le tirage de 14 h : absents du plan, ils ont été servis
-- à minuit par `bleo_remplacants` (0643), qui ne rend que des contenus déjà jugés. Ces labels de podz
-- n'en avaient presque pas : la tierlist a pris la main et, sans la règle remakes d'abord (0987, 0988),
-- a placé 29 full tests alors que des remakes à juger existaient dans le label et la langue.
--
-- (1) Après les contenus jugés, `bleo_remplacants` rend les remakes à juger du label du compte
--     (`type_bleo = 'remake'`, ou `remake_de` déclaré en voie 1), avec les mêmes garde-fous de
--     vivier que les contenus jugés (application, deck prêt dans la langue, UGC, contenu exclu). Pas de
--     full test, pas de déclinaison : s'il n'y a aucun remake, la tierlist reste le secours.
-- (2) Jamais posté par le compte. Un compte par langue (0720) : ni passage d'un autre compte de la
--     langue, ni ligne d'un plan du jour ou à venir pour un autre compte de la langue.
-- (3) Ordre : remake d'un post de moins de `podz.remakes_d_abord.recents_jours` (60) jours d'abord
--     (0988), puis tirage au hasard pondéré par `contenus.vues_source`.
-- (4) Ces candidats sortent avec la catégorie `juger` : l'assignation (`lireRemplacantsBleo`, même
--     livraison) en fait une ligne de la file `juger`, et le passage porte `file_bleo = 'juger'`.
--     Tant que les fonctions Edge ne sont pas redéployées, le passage porte `file_bleo = 'valeur'`
--     (le jugement du contenu n'en dépend pas, 0602).
--
-- Réglage : `file_juger.remplacants_remakes` (true). Retour arrière : le mettre à false.
--
-- ✅ Appliquée le 2026-12-07 à 10 h 01 (heure de Paris, MCP), sur go de Max. Essai à blanc avant (copie
-- temporaire, annulée) : remakes rendus après les contenus jugés, rien pour un compte sans remake libre.

update public.reglages
   set valeur = jsonb_set(valeur, '{file_juger,remplacants_remakes}', 'true'::jsonb)
 where cle = 'bleo';

create or replace function pg_temp.bleo_patcher(p_fn regprocedure, p_paires text[])
returns void
language plpgsql
as $function$
declare
  d text;
  i integer;
  n integer;
begin
  d := pg_get_functiondef(p_fn);
  for i in 1 .. array_length(p_paires, 1) / 2 loop
    n := (length(d) - length(replace(d, p_paires[2 * i - 1], ''))) / length(p_paires[2 * i - 1]);
    if n <> 1 then
      raise exception '0989 : % : bloc % trouvé % fois (attendu 1), rien n''est changé', p_fn, i, n;
    end if;
    d := replace(d, p_paires[2 * i - 1], p_paires[2 * i]);
  end loop;
  execute d;
end;
$function$;

select pg_temp.bleo_patcher('public.bleo_remplacants(uuid, date, uuid, uuid[], integer)'::regprocedure, array[

$a$  v_facteur_ng double precision;
begin$a$,
$b$  v_facteur_ng double precision;
  v_remakes boolean;
  v_recents_jours integer;
begin$b$,

$a$  v_facteur_ng := coalesce((reg->'valeur'->>'facteur_non_gagnant')::double precision, 1);$a$,
$b$  v_facteur_ng := coalesce((reg->'valeur'->>'facteur_non_gagnant')::double precision, 1);
  -- 0989 : les remakes à juger du label après les contenus jugés, avant la tierlist.
  v_remakes := coalesce((reg->'file_juger'->>'remplacants_remakes')::boolean, false);
  v_recents_jours := coalesce((reg->'podz'->'remakes_d_abord'->>'recents_jours')::int, 60);$b$,

$a$   limit greatest(1, least(coalesce(p_limite, 5), 20));
end;$a$,
$b$   limit greatest(1, least(coalesce(p_limite, 5), 20));

  -- 0989 : puis les remakes à juger du label (catégorie `juger`), un compte par langue (0720).
  if v_remakes then
    return query
    with rk as materialized (
      select c.id, coalesce(c.vues_source, 0) as vues_source,
             case when to_timestamp(((substring(coalesce(c.source_url, '') || ' ' || coalesce(
                                  (select pl.transcription -> 'remake_de' ->> 'tiktok_id' from pod_livraisons pl
                                    where pl.contenu_id = c.id and pl.transcription ? 'remake_de' limit 1), '')
                                from '([0-9]{18,20})'))::numeric / 4294967296)::bigint)
                       >= now() - make_interval(days => v_recents_jours) then 0 else 1 end as rang
        from contenus c
       where (c.type_bleo = 'remake'
              or c.id in (select pl.contenu_id from pod_livraisons pl where pl.transcription ? 'remake_de'))
         and c.etat_bleo in ('a_juger', 'en_test')
         and c.statut = 'valide' and c.import_statut = 'done'
         and c.ugc_compatible = v_ugc
         and not (c.id = any(coalesce(p_exclure, '{}'::uuid[])))
         and exists (select 1 from compte_labels x join contenu_labels cl on cl.label_id = x.label_id
                      where x.compte_id = p_compte and cl.contenu_id = c.id)
         and (
           (v_slug = 'sophia'
            and not exists (select 1 from contenu_pertinences cp
                             where cp.contenu_id = c.id and cp.application_id = v_app and cp.eligible = false))
           or
           (v_slug <> 'sophia' and not v_ugc and c.ugc_compatible = false
            and exists (select 1 from contenu_pertinences cp
                         where cp.contenu_id = c.id and cp.application_id = v_app and cp.eligible)
            and not exists (select 1 from contenu_langue_decks d
                             where d.contenu_id = c.id and d.application_id = v_app
                               and d.langue = v_langue and d.variante = v_slug
                               and (d.statut = 'ineligible'
                                    or (d.statut = 'echec' and d.updated_at > now() - interval '24 hours'))))
         )
         and (not coalesce(c.livre, false)
              or (v_slug = 'sophia' and exists (
                    select 1 from contenu_langues l
                     where l.contenu_id = c.id and l.langue = any(bleo_langues_livre(v_langue))
                       and bleo_deck_livre_pret(l.slides)))
              or (v_slug <> 'sophia' and exists (
                    select 1 from contenu_langue_decks d
                     where d.contenu_id = c.id and d.variante = v_slug
                       and d.langue = any(bleo_langues_livre(v_langue))
                       and d.statut = 'pret' and bleo_deck_livre_pret(d.slides))))
         -- Jamais posté par ce compte, et pas prévu pour lui dans un plan à venir.
         and not exists (select 1 from passages p where p.compte_id = p_compte and p.contenu_id = c.id)
         and not exists (select 1 from bleo_ombre_passages o join bleo_runs r on r.id = o.run_id
                          where o.compte_id = p_compte and o.contenu_id = c.id
                            and r.jour_vise >= p_jour and r.fini_le is not null and r.erreur is null)
         -- 0720 : un remake ne va qu'à un compte par langue (passages, et plans du jour et à venir).
         and not exists (select 1 from passages p
                          where p.contenu_id = c.id and lower(p.langue) = lower(v_langue) and p.compte_id <> p_compte
                            and p.statut in ('assigne', 'valide_par_poster', 'publie')
                            and not coalesce(p.est_rappel, false))
         and not exists (select 1 from bleo_ombre_passages o join bleo_runs r on r.id = o.run_id
                          where o.contenu_id = c.id and lower(o.langue) = lower(v_langue) and o.compte_id <> p_compte
                            and r.jour_vise >= p_jour and r.fini_le is not null and r.erreur is null)
    )
    select rk.id, v_langue, v_app,
           (select bv.valeur from bleo_valeurs bv where bv.contenu_id = rk.id and bv.langue = v_langue),
           'juger'::text, null::text
      from rk
     -- 0988 : les remakes des posts récents d'abord ; puis tirés au hasard pondéré par les vues du post
     -- d'origine, pour que deux comptes hors plan servis en même temps prennent rarement le même.
     order by rk.rang,
              ln(greatest(random(), 1e-12)) / greatest(rk.vues_source, 1000)::double precision desc,
              rk.id
     limit greatest(1, least(coalesce(p_limite, 5), 20));
  end if;
end;$b$
]);
