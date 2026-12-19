-- 1143 : biendicho_bovary fermé le 19/12. Ses 4 comptes passent sur d'autres labels de Bovary, puis le label est
-- fermé pour Bovary et le podz 74 « Remakes @biendicho.app (Bovary) » arrêté.
--
-- Règle : fluency_bovary ou growthjohn_bovary s'il y reste une place dans la langue du compte (palier 1 : un compte
-- par langue), sinon un autre label de Bovary qui a de la place.
--   reedella944 (en)      → fluency_bovary    (en libre)
--   letiii9298 (pt-BR)    → growthjohn_bovary (pt-BR libre ; fluency a déjà son compte pt-BR)
--   brunogaia382 (it)     → myvocab_bovary    (fluency et growthjohn ont déjà leur compte it ; myvocab est « femme »)
--   navarro.oliviaaa (es) → art_vocab         (aucun podz de Bovary ne sert l'espagnol ; art_vocab, label d'import, oui)
-- Aucun des 4 n'avait encore posté (échauffement). Les 5 contenus du label restent en base, sans compte pour les servir.
-- Les déplacements passent par compte_deplacer (journal comptes_deplacements, annulable).
--
-- ✅ Appliquée le 2026-12-19 vers 9 h 50 UTC (MCP, nom fermer_biendicho_bovary_19_12) et vérifiée : plus aucun compte
-- sur biendicho_bovary, 4 lignes au journal, la clé dans labels_fermes_app, podz 74 à actif = false et
-- auto_validation = false. La routine du matin du podz 74 (13 h 56) est coupée.
--
-- Retour arrière : compte_deplacer en sens inverse pour les 4 comptes (raison « biendicho_bovary fermé le 19/12 »
-- au journal), retirer la clé de labels_fermes_app, puis :
--   update public.pods set actif = true, auto_validation = true where slug = 'remakes_biendicho';
-- et rallumer la routine du matin du podz 74.

set lock_timeout = '5s';

do $$
declare
  v_app constant uuid := '00000000-0000-4000-8000-000000000007';
  v_bd  constant uuid := 'e08866dd-39f4-463b-85a5-f935ab10c15b';
  v_cle constant jsonb := to_jsonb('00000000-0000-4000-8000-000000000007:e08866dd-39f4-463b-85a5-f935ab10c15b'::text);
  r record;
  v_res jsonb;
  v_pris integer;
  v_n integer := 0;
begin
  for r in
    select t.compte_id, t.handle, t.label_vers, t.place_podz, c.langue
      from (values
        ('01413e4a-f000-4554-91e0-d2b95592cc0f'::uuid, 'reedella944',      '47b5cc57-7f88-4f1f-9846-81a97ef0c408'::uuid, true),
        ('5f2ca238-b99a-40ef-b072-f86472b135c4'::uuid, 'letiii9298',       '437d76d8-6878-4a0a-bdf4-193d861984f0'::uuid, true),
        ('19dc54e8-3af6-4623-b8a4-f1d5af4a7eff'::uuid, 'brunogaia382',     '6831e1bb-72a9-4697-8dba-77710b75a104'::uuid, true),
        ('02b67774-a39f-41c6-8656-e3cdba10613f'::uuid, 'navarro.oliviaaa', '7adb71b4-e95b-40ea-9ffc-a66c0124a0fb'::uuid, false)
      ) as t(compte_id, handle, label_vers, place_podz)
      join comptes c on c.id = t.compte_id
  loop
    -- La place doit être encore libre dans la langue du compte (même compte que l'allocation, 1134 compris).
    if r.place_podz then
      select s.comptes_langue into v_pris
        from public.stats_choix_label(array[r.label_vers], v_app, r.langue, null, 7) s;
      if coalesce(v_pris, 0) > 0 then
        raise exception 'biendicho : la place % de % est prise entre-temps', r.langue, r.handle;
      end if;
    end if;
    v_res := public.compte_deplacer(r.compte_id, v_bd, r.label_vers, 'biendicho_bovary fermé le 19/12');
    if not coalesce((v_res ->> 'change')::boolean, false) then
      raise exception 'biendicho : % n''a pas bougé (%)', r.handle, v_res;
    end if;
    v_n := v_n + 1;
  end loop;

  -- Fermeture pour Bovary : plus aucun compte, même neuf, ne le reçoit.
  update reglages rg
     set valeur = jsonb_set(rg.valeur, '{labels_fermes_app}',
                            coalesce(rg.valeur -> 'labels_fermes_app', '[]'::jsonb) || jsonb_build_array(v_cle)),
         updated_at = now()
   where rg.cle = 'choix_labels'
     and not coalesce(rg.valeur -> 'labels_fermes_app', '[]'::jsonb) @> jsonb_build_array(v_cle);

  -- Podz 74 arrêté : guichet fermé, validation automatique décochée.
  update pods set actif = false, auto_validation = false
   where slug = 'remakes_biendicho' and (actif or auto_validation);

  -- Vérifications.
  if exists (select 1 from compte_labels cl join comptes c on c.id = cl.compte_id and c.is_active where cl.label_id = v_bd) then
    raise exception 'biendicho : il reste des comptes actifs sur le label';
  end if;
  if not exists (select 1 from reglages where cle = 'choix_labels'
                  and valeur -> 'labels_fermes_app' @> jsonb_build_array(v_cle)
                  and not coalesce(valeur -> 'labels_ouverts_app', '[]'::jsonb) @> jsonb_build_array(v_cle)) then
    raise exception 'biendicho : le label n''est pas fermé pour Bovary';
  end if;
  if exists (select 1 from pods where slug = 'remakes_biendicho' and (actif or auto_validation)) then
    raise exception 'biendicho : le podz 74 est encore ouvert';
  end if;

  raise notice 'biendicho : % comptes déplacés, label fermé pour Bovary, podz 74 arrêté', v_n;
end $$;
