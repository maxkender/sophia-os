-- 0996 : Bible, « Importer » sur un label qui ne fait que du podz ajoute le compte comme compte modèle du podz.
--
-- Le 7/12 à 13 h 57, Max ajoute @anngela830 au label corpse_sophia_art (le label du podz « Remakes @corpseprize »)
-- et clique « Importer » pour qu'il devienne aussi un compte modèle du podz. Le bouton fait un import classique :
-- une source d'import dans le label, et ses 30 posts les plus vus dans la file d'import. Ça n'a aucun sens pour un
-- label qui ne fait que du podz. Et tant que la source est active, le label n'est plus « 100 % podz » pour le
-- tirage (`labels_100_podz` exclut un label qui a une source d'import active).
-- Fait à la main le 7/12, sur go de Max (« coupe vite l'import », puis « fais ») :
--   - source arrêtée (`comptes_reference.is_active` à false) ;
--   - ses 30 contenus rejetés : 17 l'étaient déjà par l'import, 13 l'ont été à la main ; leur reprise est bloquée
--     (`import_tentatives` à 8) ;
--   - aucun n'avait été validé, aucun n'est dans le plan du 8/12 ;
--   - @anngela830 ajoutée aux comptes modèles du podz `remakes_corpse` ;
--   - relevé de ses posts (`pods/manifestes.mjs --hebdo remakes_corpse`) : 41 posts, dont 10 à 10 k ou plus.
--
-- La règle, ici dans `bible_lancer_batch` (« Importer » d'une tuile et « Lancer l'import » du prochain batch) :
-- si le label de la carte du compte est dans `labels_100_podz` (il a un podz, aucun contenu importé, aucune source
-- d'import active), rien n'est importé. Le compte devient un compte modèle du podz actif du label
-- (`podz_modele`, 0985). La langue n'est pas demandée, et une source déjà créée pour ce compte ne bloque pas.
-- Son étape passe à `importe`. Le résultat dit `statut = 'modele'`, avec le podz (`pod`, `pod_nom`).
-- Un label 100 % podz dont le podz est arrêté : refusé (« son podz est arrêté »). Les labels qui ont un podz
-- d'originaux ET des imports (alpha_male, smart_girl, adhd…) ne sont pas dans `labels_100_podz` : « Importer »
-- y reste un import.
-- La page (Bible) le sait aussi : sur une tuile d'un label 100 % podz, « Importer » ajoute le compte au podz tout
-- de suite, sans la fenêtre de langue. Une fois compte modèle du podz de son label, le compte quitte « À importer ».
-- Elle envoie alors `podz_seulement` : si le label n'est plus 100 % podz entre-temps (une source d'import y a été
-- activée), la base refuse au lieu d'importer.
--
-- Retour arrière : reprendre `bible_lancer_batch` de 0786 (le chemin du podz en moins).

create or replace function public.bible_lancer_batch(p_comptes jsonb)
 returns jsonb
 language plpgsql
 security definer
 set search_path to 'public'
as $function$
declare
  e jsonb;
  b public.bible_comptes;
  v_label uuid;
  v_label_nom text;
  v_langue text;
  v_source uuid;
  v_existante uuid;
  v_file jsonb;
  v_refus text;
  v_resultats jsonb := '[]'::jsonb;
  -- 0996 : le podz du label, quand le label ne fait que du podz.
  v_pod text;
  v_pod_nom text;
  -- La source dont l'ajout a ouvert la séquence, et celles à y joindre.
  v_premiere uuid;
  v_suite jsonb := '[]'::jsonb;
  v_suite_ids uuid[] := '{}';
  v_semaine date := date_trunc('week', now() at time zone 'Europe/Paris')::date;
begin
  if not public.is_admin_strict() then
    raise exception 'réservé à l''admin' using errcode = '42501';
  end if;
  if p_comptes is null or jsonb_typeof(p_comptes) <> 'array' or jsonb_array_length(p_comptes) = 0 then
    raise exception 'bible : aucun compte à lancer';
  end if;
  if jsonb_array_length(p_comptes) > 200 then
    raise exception 'bible : 200 comptes au plus par lancement';
  end if;

  for e in select value from jsonb_array_elements(p_comptes) loop
    b := null;
    v_refus := null;
    v_label := null;
    v_label_nom := null;
    v_existante := null;
    v_pod := null;
    v_pod_nom := null;
    begin
      select * into b from bible_comptes where id = (e->>'id')::uuid for update;
      -- Pas de `lower` : certains codes ont une région en majuscules (pt-BR).
      v_langue := btrim(coalesce(e->>'langue', ''));

      if b.id is null then
        v_refus := 'compte introuvable';
      elsif b.supprime_at is not null then
        v_refus := 'à la corbeille';
      elsif exists (select 1 from labels_proposes lpz where lpz.id = b.label_propose_id and lpz.statut <> 'refuse' and lpz.a_podzer) then
        v_refus := 'label à podzer : pas d''import';
      else
        -- Le label est celui de la carte du compte, et seulement s'il existe pour de bon.
        select l.id, l.nom into v_label, v_label_nom
          from labels_proposes lp
          join labels l on l.id = lp.label_id
         where lp.id = b.label_propose_id and lp.statut <> 'refuse';
        if v_label is not null and exists (select 1 from labels_100_podz z where z.label_id = v_label) then
          -- 0996 : un label qui ne fait que du podz n'importe rien ; le compte sera un compte modèle de son podz.
          select p.slug, p.nom into v_pod, v_pod_nom
            from pods p
           where p.label_id = v_label and p.actif
           order by p.created_at, p.slug
           limit 1;
          if v_pod is null then
            v_refus := 'label 100 % podz, mais son podz est arrêté : pas d''import';
          end if;
        elsif coalesce((e->>'podz_seulement')::boolean, false) then
          -- La page croyait le label 100 % podz : jamais d'import à sa place.
          v_refus := 'le label n''est plus 100 % podz : pas d''import';
        elsif v_langue !~ '^[a-z]{2,3}(-[A-Za-z0-9]{2,4})?$' then
          v_refus := 'langue manquante';
        elsif v_label is null then
          v_refus := 'label à créer';
        else
          select id into v_existante
            from comptes_reference
           where public.bible_handle(handle_tiktok) = b.handle
           limit 1;
          if v_existante is not null then
            v_refus := 'déjà une source';
          end if;
        end if;
      end if;

      if v_refus is not null then
        v_resultats := v_resultats || jsonb_build_object(
          'id', e->>'id', 'handle', b.handle, 'statut', 'refuse', 'raison', v_refus);
      elsif v_pod is not null then
        -- 0996 : compte modèle du podz (la même fonction que la Bible et la page des podz), pas de source.
        perform public.podz_modele(v_pod, b.handle, 'ajouter');
        update bible_comptes
           set langue = coalesce(nullif(v_langue, ''), langue), etape = 'importe', etape_at = now()
         where id = b.id;
        v_resultats := v_resultats || jsonb_build_object(
          'id', b.id, 'handle', b.handle, 'statut', 'modele', 'label', v_label_nom, 'pod', v_pod, 'pod_nom', v_pod_nom);
      else
        insert into comptes_reference (handle_tiktok, niche, langue)
        values (b.handle, v_label_nom, v_langue)
        returning id into v_source;
        perform public.set_labels_source(v_source, array[v_label]);
        v_file := public.maj_sources_ajouter(v_source);
        update bible_comptes set langue = v_langue, etape = 'importe', etape_at = now() where id = b.id;

        v_resultats := v_resultats || jsonb_build_object(
          'id', b.id, 'handle', b.handle, 'statut', v_file->>'file', 'label', v_label_nom,
          'essai_max', v_file->'essai_max', 'prevu_le', v_file->>'prevu_le', 'compte_reference_id', v_source);
        if v_file->>'file' = 'lancee' then
          v_premiere := v_source;
        elsif v_premiere is not null then
          v_suite := v_suite || jsonb_build_object('id', v_source, 'handle', b.handle, 'langue', v_langue);
          v_suite_ids := v_suite_ids || v_source;
        end if;
      end if;
    exception when others then
      -- Un compte en erreur n'arrête pas le batch : ce qu'il avait écrit est défait, les autres passent.
      v_resultats := v_resultats || jsonb_build_object(
        'id', e->>'id', 'handle', b.handle, 'statut', 'erreur', 'raison', sqlerrm);
    end;
  end loop;

  -- Une seule séquence pour tout le batch. `maj_sources_ajouter` a ouvert la
  -- séquence avec la première source ; les suivantes l'ont trouvée en cours et
  -- attendraient le lot du lendemain. On les y joint ici, dans la même
  -- transaction : aucun worker n'a encore pu lire la séquence.
  if v_premiere is not null and jsonb_array_length(v_suite) > 0 then
    update reglages
       set valeur = jsonb_set(
             jsonb_set(valeur, '{comptes}', (valeur->'comptes') || v_suite),
             '{journal}',
             coalesce(valeur->'journal', '[]'::jsonb) || jsonb_build_array(jsonb_build_object(
               'at', now(), 'niveau', 'info',
               'message', format('Batch de la Bible : %s source(s) dans la séquence', jsonb_array_length(v_suite) + 1)))),
           updated_at = now()
     where cle = 'maj_sources_run'
       and valeur->>'statut' = 'running'
       and jsonb_array_length(valeur->'comptes') = 1
       and valeur->'comptes'->0->>'id' = v_premiere::text;
    if found then
      update bleo_sources_decisions set lancee_le = now()
       where semaine = v_semaine and compte_reference_id = any (v_suite_ids);
      select jsonb_agg(case when (r->>'compte_reference_id')::uuid = any (v_suite_ids)
                            then (r - 'prevu_le') || jsonb_build_object('statut', 'lancee')
                            else r end order by o)
        into v_resultats
        from jsonb_array_elements(v_resultats) with ordinality as t(r, o);
    end if;
  end if;

  return jsonb_build_object('resultats', v_resultats);
end;
$function$;
