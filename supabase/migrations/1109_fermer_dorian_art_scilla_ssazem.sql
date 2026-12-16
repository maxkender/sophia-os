-- 1109 : les labels dorian_art, scilla_art (Artura) et ssazem (Sophia) sont
-- fermés (décision de Max du 15/12, analyse P115 :
-- analyse/rapports/2026-12-15-labels-a-fermer.md).
--
-- Lancés le 27/11 au palier 2, ils n'ont fait AUCUN post à 10 k vues sur leurs
-- posts mûrs du 21/11 au 12/12 (dorian_art 0/115, scilla_art 0/104, ssazem
-- 0/99), pour 5,7 à 8,2 % attendus à âge de compte et langue égaux. Médianes :
-- 222, 374 et 218 vues.
--
-- Ce que fait la migration (comme les fermetures du 10/12 : mariadiana_art,
-- ivy_art, coolgirl_art, bitter_sophia) :
--   1. ferme chaque label pour son application (`labels_fermes_app` de
--      `reglages.choix_labels`, clé « application:label ») : plus aucun compte
--      ne le reçoit, et la nuit le retirerait à un compte qui le porterait ;
--   2. ferme le guichet de leurs podz (`pods.actif = false`) et décoche leur
--      validation automatique : originaux_dorian_art, originaux_scilla,
--      remakes_ssazem. Ils n'ont aucune livraison en attente ;
--   3. déplace leurs 34 comptes actifs, un par un, par `compte_deplacer`
--      (journal `comptes_deplacements`, annulable), vers le label choisi avec
--      Max le 15/12 : places libres des podz dans la langue du compte (un compte
--      par langue), puis les labels d'import les moins chargés dans cette
--      langue (part des posts qui reprennent un contenu déjà posté dans la même
--      langue sur 14 jours) ; deux comptes venus d'alpha_male le 06/12 y
--      retournent (médiane 1 400 et 1 550 vues là-bas, 670 depuis) ;
--   4. retire scilla_art à zoe.air576, qui porte déjà art_analyse (le même
--      geste que la nuit pour un compte qui garde un label : sans journal).
-- Les posts déjà assignés de ces labels (24 le 15/12) restent : ils partent ou
-- expirent comme les autres. Les contenus validés restent en base.
-- Idempotente : un compte déjà déplacé est sauté.
--
-- Retour arrière : retirer les trois clés de `labels_fermes_app`, remettre
-- `pods.actif` et `pods.auto_validation` à true, annuler les déplacements du
-- journal (raison « label … fermé le 15/12 (1109) ») et rendre scilla_art à
-- zoe.air576.

do $$
declare
  v_artura constant uuid := '00000000-0000-4000-8000-000000000005';
  v_sophia constant uuid := '00000000-0000-4000-8000-000000000001';
  v_cles jsonb := '[]'::jsonb;
  r record;
  v_res jsonb;
  v_deplaces int := 0;
  v_sautes int := 0;
begin
  -- 1. Fermeture pour leur application.
  select jsonb_agg(to_jsonb(x.app::text || ':' || l.id::text))
    into v_cles
    from (values ('dorian_art', v_artura), ('scilla_art', v_artura), ('ssazem', v_sophia)) x(nom, app)
    join public.labels l on l.nom = x.nom;
  if jsonb_array_length(coalesce(v_cles, '[]'::jsonb)) <> 3 then
    raise exception '1109 : les trois labels ne sont pas tous trouvés (%)', v_cles;
  end if;

  update public.reglages rg
     set valeur = jsonb_set(
           rg.valeur,
           '{labels_fermes_app}',
           coalesce(rg.valeur -> 'labels_fermes_app', '[]'::jsonb)
             || coalesce((select jsonb_agg(c)
                            from jsonb_array_elements(v_cles) c
                           where not (coalesce(rg.valeur -> 'labels_fermes_app', '[]'::jsonb) @> jsonb_build_array(c))),
                         '[]'::jsonb)),
         updated_at = now()
   where rg.cle = 'choix_labels';

  -- 2. Guichets fermés.
  update public.pods
     set actif = false,
         auto_validation = false
   where slug in ('originaux_dorian_art', 'originaux_scilla', 'remakes_ssazem')
     and (actif or auto_validation);

  -- 3. Déplacements.
  for r in
    select m.handle, m.de, m.vers, c.id as compte_id, ld.id as label_de, lv.id as label_vers,
           exists (select 1 from public.compte_labels cl where cl.compte_id = c.id and cl.label_id = ld.id) as porte_de
      from (values
        -- dorian_art (Artura)
        ('just_just_emilia',       'dorian_art', 'maelys_art'),
        ('simonaa',                'dorian_art', 'maelys_art'),
        ('biegrell24',             'dorian_art', 'typiskt_art'),
        ('fppptrajoss9',           'dorian_art', 'typiskt_art'),
        ('deryayldr5_',            'dorian_art', 'typiskt_art'),
        ('zozo92891',              'dorian_art', 'adhd'),
        ('carolina.serenidade504', 'dorian_art', 'art_analyse'),
        ('only.antonia891',        'dorian_art', 'art_analyse'),
        ('just_mornings',          'dorian_art', 'art_analyse'),
        ('colomboooo',             'dorian_art', 'art_analyse'),
        ('iamjustnikolina7725',    'dorian_art', 'art_analyse'),
        -- scilla_art (Artura)
        ('emmaahillsy5',           'scilla_art', 'typiskt_art'),
        ('steady.things277',       'scilla_art', 'adhd'),
        ('aana.reflexoes112',      'scilla_art', 'art_analyse'),
        ('sofija.solace654',       'scilla_art', 'art_analyse'),
        ('softt_sophie',           'scilla_art', 'art_analyse'),
        ('marie650',               'scilla_art', 'art_analyse'),
        ('vargas_paulina',         'scilla_art', 'art_analyse'),
        ('vyctoyreee108649',       'scilla_art', 'art_analyse'),
        ('selin_sahin',            'scilla_art', 'art_analyse'),
        -- ssazem (Sophia)
        ('balint.haladas157',      'ssazem', 'alpha_male'),
        ('sofia.intelepciune718',  'ssazem', 'alpha_male'),
        ('eabrazux66',             'ssazem', 'History'),
        ('antonio79527',           'ssazem', 'History'),
        ('ozolz_',                 'ssazem', 'History'),
        ('thee_blydem',            'ssazem', 'History'),
        ('itssimkoooz',            'ssazem', 'History'),
        ('justtoto14',             'ssazem', 'History'),
        ('jovan.um507',            'ssazem', 'History'),
        ('lukaspkrn',              'ssazem', 'psychologiefaits'),
        ('waves6190',              'ssazem', 'psychologiefaits'),
        ('enryco',                 'ssazem', 'psychologiefaits'),
        ('maciej43',               'ssazem', 'psychologiefaits'),
        ('rainy.moods91',          'ssazem', 'psych_art')
      ) m(handle, de, vers)
      left join public.comptes c on c.handle_tiktok = m.handle and c.is_active
      left join public.labels ld on ld.nom = m.de
      left join public.labels lv on lv.nom = m.vers
  loop
    if r.compte_id is null or r.label_de is null or r.label_vers is null then
      raise exception '1109 : % (% → %) introuvable (compte actif ou label)', r.handle, r.de, r.vers;
    end if;
    if not r.porte_de then
      v_sautes := v_sautes + 1;
      continue;
    end if;
    v_res := public.compte_deplacer(r.compte_id, r.label_de, r.label_vers,
                                    'label ' || r.de || ' fermé le 15/12 (1109)');
    if not coalesce((v_res ->> 'change')::boolean, false) then
      raise exception '1109 : % porte déjà % (%)', r.handle, r.vers, v_res;
    end if;
    v_deplaces := v_deplaces + 1;
  end loop;

  -- 4. zoe.air576 garde art_analyse.
  delete from public.compte_labels cl
   using public.comptes c, public.labels l
   where cl.compte_id = c.id and c.handle_tiktok = 'zoe.air576'
     and cl.label_id = l.id and l.nom = 'scilla_art'
     and exists (select 1 from public.compte_labels k join public.labels la on la.id = k.label_id
                  where k.compte_id = c.id and la.nom = 'art_analyse');

  -- Plus aucun compte actif sur les trois labels.
  if exists (select 1 from public.compte_labels cl
               join public.comptes c on c.id = cl.compte_id and c.is_active
               join public.labels l on l.id = cl.label_id
              where l.nom in ('dorian_art', 'scilla_art', 'ssazem')) then
    raise exception '1109 : il reste des comptes actifs sur dorian_art, scilla_art ou ssazem';
  end if;

  raise notice '1109 : % comptes déplacés, % déjà faits', v_deplaces, v_sautes;
end $$;
