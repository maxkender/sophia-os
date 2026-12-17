-- BROUILLON. Retour arrière de 1120 (fermeture d'alpha_male_yellow), à lancer seulement pour tout défaire.
-- Testé le 17/12 sur une copie locale des lignes touchées : 1120 puis ce retour rendent l'état d'avant
-- (sauf le journal comptes_deplacements, dont les lignes restent, marquées annulées).
--
-- Ce qu'il défait, à partir de sauvegarde_1120_alpha (écrite par 1120) :
--   a. yellow rouvert pour Sophia (de nouveau ouvert de force, retiré des fermés) ;
--   b. comptes : chaque déplacement 1120 annulé par compte_deplacement_annuler (refuse si les labels d'un compte ont
--      changé depuis : tout le retour s'arrête alors, rien n'est fait) ; yellow rendu à sofia.cultura4148 ;
--   c. podz 4 et 9 rouverts comme avant ;
--   d. sources : labels et allumage d'avant, sans propagation (comme à l'aller) ;
--   e. contenus : familles, labels et contenus chauds d'avant. Les réimports encore en file sont retirés de la file ;
--      ceux déjà passés restent ce qu'ils sont devenus, comme ce que les trois sources ont importé entre-temps.
-- Pas pendant les créneaux de nuit (21 h 50 – 23 h 15 et 3 h 55 – 4 h 15 UTC).

set lock_timeout = '5s';

do $$
declare
  v_y constant uuid := '4dfc3237-b289-4c1f-b580-28e06094ee2e';    -- alpha_male_yellow
  v_lot constant uuid := 'ccd5d9ee-0631-4f6c-92c8-bf9172498995';  -- lot des 38 réimports
  v_cle jsonb := to_jsonb('00000000-0000-4000-8000-000000000001:4dfc3237-b289-4c1f-b580-28e06094ee2e'::text);
  v_familles uuid[];
  v_cibles uuid[];
  v_annules int := 0;
  v_retires_file int;
  d record;
begin
  if not exists (select 1 from sauvegarde_1120_alpha) then
    raise exception '1120 retour : pas de sauvegarde, rien à défaire';
  end if;

  -- a. Réglage.
  update reglages rg
     set valeur = jsonb_set(
                    jsonb_set(rg.valeur, '{labels_fermes_app}',
                              coalesce((select jsonb_agg(e) from jsonb_array_elements(coalesce(rg.valeur -> 'labels_fermes_app', '[]'::jsonb)) e
                                         where e <> v_cle), '[]'::jsonb)),
                    '{labels_ouverts_app}',
                    coalesce(rg.valeur -> 'labels_ouverts_app', '[]'::jsonb)
                      || case when coalesce(rg.valeur -> 'labels_ouverts_app', '[]'::jsonb) @> jsonb_build_array(v_cle)
                              then '[]'::jsonb else jsonb_build_array(v_cle) end),
         updated_at = now()
   where rg.cle = 'choix_labels'
     and (not coalesce(rg.valeur -> 'labels_ouverts_app', '[]'::jsonb) @> jsonb_build_array(v_cle)
          or coalesce(rg.valeur -> 'labels_fermes_app', '[]'::jsonb) @> jsonb_build_array(v_cle));

  -- b. Comptes (le déclencheur coûteux coupé pendant la boucle, puis un seul appel, comme à l'aller).
  alter table public.compte_labels disable trigger bleo_valeurs_apres_label;
  for d in select id from comptes_deplacements where raison like '%(1120)' and annule_le is null order by id desc loop
    perform public.compte_deplacement_annuler(d.id);
    v_annules := v_annules + 1;
  end loop;
  insert into compte_labels (compte_id, label_id)
  select s.cle::uuid, (s.avant ->> 'label_id')::uuid from sauvegarde_1120_alpha s
   where s.objet = 'compte_retire' and exists (select 1 from comptes c where c.id = s.cle::uuid)
  on conflict do nothing;
  alter table public.compte_labels enable trigger bleo_valeurs_apres_label;
  if v_annules > 0 then
    begin
      perform public.bleo_nouveaux_avant_tirage();
    exception when others then
      raise warning '1120 retour : bleo_nouveaux_avant_tirage : %', sqlerrm;
    end;
  end if;

  -- c. Podz.
  update pods p
     set actif = (s.avant ->> 'actif')::boolean, auto_validation = (s.avant ->> 'auto_validation')::boolean
    from sauvegarde_1120_alpha s
   where s.objet = 'pod' and s.cle = p.slug
     and (p.actif, p.auto_validation) is distinct from ((s.avant ->> 'actif')::boolean, (s.avant ->> 'auto_validation')::boolean);

  -- e. Contenus. Les réimports encore en attente quittent la file.
  delete from import_file where batch_id = v_lot and statut = 'pending';
  get diagnostics v_retires_file = row_count;

  select coalesce(array_agg(s.cle::uuid), '{}') into v_familles from sauvegarde_1120_alpha s where s.objet = 'famille';
  update bleo_familles f
     set label_id = (s.avant ->> 'label_id')::uuid,
         theme_id = (s.avant ->> 'theme_id')::uuid,
         verdict = s.avant ->> 'verdict',
         verdict_le = (s.avant ->> 'verdict_le')::timestamptz,
         close = (s.avant ->> 'close')::boolean,
         close_le = (s.avant ->> 'close_le')::timestamptz
    from sauvegarde_1120_alpha s
   where s.objet = 'famille' and f.id = s.cle::uuid;
  -- Une famille rangée depuis sous une famille rendue à yellow, mais d'un autre label, devient son propre thème.
  update bleo_familles h set theme_id = h.id
    from bleo_familles t
   where t.id = h.theme_id and t.id = any (v_familles) and h.id <> t.id and h.label_id <> t.label_id;

  update contenus c set famille_id = (s.avant ->> 'famille_id')::uuid
    from sauvegarde_1120_alpha s
   where s.objet = 'contenu_famille' and c.id = s.cle::uuid and c.famille_id is distinct from (s.avant ->> 'famille_id')::uuid;

  -- Labels d'avant : les contenus déplacés, et les refusés pas encore repris (toujours refusés, pas en cours d'import).
  select coalesce(array_agg(s.cle::uuid), '{}') into v_cibles
    from sauvegarde_1120_alpha s
   where s.objet = 'contenu_labels'
     and (exists (select 1 from sauvegarde_1120_alpha s2 where s2.objet = 'contenu_famille' and s2.cle = s.cle)
          or exists (select 1 from contenus c where c.id = s.cle::uuid and c.statut::text = 'rejete'
                      and not exists (select 1 from import_file f where f.post_url = c.source_url and f.statut = 'running')));
  delete from contenu_labels x using sauvegarde_1120_alpha s
   where s.objet = 'contenu_labels' and s.cle::uuid = x.contenu_id and x.contenu_id = any (v_cibles)
     and not (s.avant -> 'labels' @> jsonb_build_array(x.label_id));
  insert into contenu_labels (contenu_id, label_id)
  select s.cle::uuid, l::uuid
    from sauvegarde_1120_alpha s, jsonb_array_elements_text(s.avant -> 'labels') l
   where s.objet = 'contenu_labels' and s.cle::uuid = any (v_cibles)
  on conflict do nothing;

  update bleo_chauds b set label_id = (s.avant ->> 'label_id')::uuid
    from sauvegarde_1120_alpha s
   where s.objet = 'chaud' and b.contenu_id = s.cle::uuid and b.label_id is distinct from (s.avant ->> 'label_id')::uuid;

  -- d. Sources, en dernier (même raison qu'à l'aller : le déclencheur coupé bloque les écritures sur la table).
  alter table public.compte_reference_labels disable trigger compte_reference_labels_propager;
  delete from compte_reference_labels x using sauvegarde_1120_alpha s
   where s.objet = 'source_labels' and x.compte_reference_id = s.cle::uuid
     and not (s.avant -> 'labels' @> jsonb_build_array(x.label_id));
  insert into compte_reference_labels (compte_reference_id, label_id)
  select s.cle::uuid, l::uuid
    from sauvegarde_1120_alpha s, jsonb_array_elements_text(s.avant -> 'labels') l
   where s.objet = 'source_labels'
  on conflict do nothing;
  alter table public.compte_reference_labels enable trigger compte_reference_labels_propager;
  update comptes_reference cr set is_active = (s.avant ->> 'is_active')::boolean
    from sauvegarde_1120_alpha s
   where s.objet = 'source_actif' and cr.id = s.cle::uuid and cr.is_active is distinct from (s.avant ->> 'is_active')::boolean;

  raise notice '1120 retour : % déplacements de comptes annulés, % réimports retirés de la file', v_annules, v_retires_file;
end $$;
