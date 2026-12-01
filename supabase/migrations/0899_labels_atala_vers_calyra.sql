-- 0899 : les labels Atala hors podz passent sur Calyra (décision du 1/12).
--
-- Atala reste gelée et n'a plus de comptes depuis la bascule du 29/11 (0880).
-- Son stock dormait ; Calyra a les comptes. Deux gestes :
--
-- A. `male_gym` est FUSIONNÉ dans `go_muscu_1` (même genre, même sujet) :
--    ses 2 sources (@jaidenfitt_, @dailytoolswithsam), leurs 200 contenus et
--    leurs images prennent le label `go_muscu_1` (`set_labels_source`), ses
--    148 familles BLEO et ses 14 candidats de sources aussi, et sa carte de la
--    Bible est versée dans celle de `go_muscu_1` (même trace que
--    `bible_carte_fusionner`, donc annulable depuis le bloc cible). Le label
--    `male_gym` RESTE, vide et sans application cochée, rangé sous Calyra
--    (comme `blond_male_fit` et `blonde_female_fit` depuis le 30/11) : le
--    journal des déplacements et `bascule_atala_calyra` pointent dessus.
--
-- B. `classic_girl_run`, `clean_girl_run`, `debloat_food_girl`,
--    `looksmaxxing_man`, `male_run` et `manga_tok` sont DÉPLACÉS : ils servent
--    Calyra à la place d'Atala (application du label, case cochée, section et
--    applications de leurs blocs de la Bible). Chacun reçoit un angle de
--    placement Calyra ACTIF, écrit sur le modèle de son angle Atala (mêmes cas
--    IF, même ton, même persona), le plan de course remplacé par l'assiette, avec
--    les garde-fous de Calyra (jamais de kilos, d'objectif de calories, de
--    « manger moins », ni la course pour « brûler » un repas). Les angles
--    Atala restent en base : ils ne servent plus (une paire décochée ne lit
--    pas son angle), et reviennent si le label retourne sur Atala.
--
-- Pas touchés : les labels 100 % podz d'Atala (`dos_donts_run`, `built_run`,
-- `wellness_run`, `biomechanic_run`, `tracey`), dont les posts portent le logo
-- d'Atala.
--
-- Après la migration, à la main (fait le 1/12) : allumer le rattrapage de
-- pertinence de Calyra (`reglages.backfill_pertinence`), pour que le stock
-- déplacé soit noté avec `pertinence_calyra`. Tant qu'un contenu n'a pas sa
-- note Calyra, il n'est servi à personne.
--
-- ✅ Appliquée le 2026-12-01 (MCP).
--
-- Retour arrière :
--   A. select set_labels_source(id, array[(select id from labels where nom = 'male_gym')])
--        from comptes_reference where id in ('d7956368-3893-452d-8523-994b3bb4e893', '99f238b2-46f9-4699-b8b8-fbb78a51e8fd');
--      update bleo_familles set label_id = <male_gym> where racine_contenu_id in (contenus de ces 2 sources) ;
--      update sources_candidats set label_id = <male_gym> where id in (ceux de `rattachement.candidats` du bloc male_gym) ;
--      le bloc de la Bible : bouton « Rendre 3 comptes à male_gym » ;
--      update labels set application_id = <atala> where nom = 'male_gym' ; insert label_applications (male_gym, atala).
--   B. update labels set application_id = <atala> ; update label_applications set application_id = <atala> ;
--      update angles_placement set statut = 'test' pour les 6 angles Calyra ;
--      labels_proposes.section = 'atala', application_ids = {atala} ; bible_comptes.application_ids de même.

set lock_timeout = '5s';

begin;

-- ---------------------------------------------------------------------------
-- A. male_gym -> go_muscu_1
-- ---------------------------------------------------------------------------
do $$
declare
  v_atala  constant uuid := '00000000-0000-4000-8000-000000000004';
  v_calyra constant uuid := '00000000-0000-4000-8000-000000000006';
  v_de     uuid;
  v_vers   uuid;
  v_carte_de   public.labels_proposes;
  v_carte_vers public.labels_proposes;
  v_comptes uuid[];
  v_candidats uuid[];
  v_source uuid;
  n integer;
begin
  select id into strict v_de   from public.labels where nom = 'male_gym';
  select id into strict v_vers from public.labels where nom = 'go_muscu_1';

  if exists (select 1 from public.compte_labels where label_id = v_de) then
    raise exception 'male_gym porte encore des comptes : les déplacer d''abord (compte_deplacer)';
  end if;

  -- Sources, contenus, images : le label de la source décide de tout le reste.
  -- (liste lue d'abord : `set_labels_source` fait un ALTER TABLE, refusé tant
  -- qu'une lecture de la table est ouverte.)
  foreach v_source in array coalesce(
    (select array_agg(compte_reference_id) from public.compte_reference_labels where label_id = v_de), '{}') loop
    if (select count(*) from public.compte_reference_labels where compte_reference_id = v_source) <> 1 then
      raise exception 'source % : plusieurs labels, fusion à faire à la main', v_source;
    end if;
    perform public.set_labels_source(v_source, array[v_vers]);
  end loop;

  select count(*) into n from public.contenu_labels where label_id = v_de;
  if n > 0 then
    raise exception 'il reste % contenus sur male_gym après la propagation', n;
  end if;
  delete from public.media_labels where label_id = v_de;

  -- Familles BLEO (aucune accroche commune aux deux labels, vérifié le 1/12).
  update public.bleo_familles set label_id = v_vers where label_id = v_de;

  -- Candidats de sources proposés pour male_gym.
  with d as (
    update public.sources_candidats set label_id = v_vers where label_id = v_de returning id)
  select coalesce(array_agg(id), '{}') into v_candidats from d;

  -- Bible : le bloc male_gym versé dans le bloc go_muscu_1 (trace de 0842).
  select * into v_carte_de   from public.labels_proposes where label_id = v_de   for update;
  select * into v_carte_vers from public.labels_proposes where label_id = v_vers for update;
  if v_carte_de.id is not null and v_carte_vers.id is not null then
    with d as (
      update public.bible_comptes
         set label_propose_id = v_carte_vers.id, label_id = v_vers,
             application_ids = v_carte_vers.application_ids,
             apps_attente = coalesce(v_carte_vers.apps_attente, '{}'),
             autres_cartes = array_remove(autres_cartes, v_carte_vers.id)
       where label_propose_id = v_carte_de.id
      returning id)
    select coalesce(array_agg(id), '{}') into v_comptes from d;

    update public.labels_proposes
       set rattachement = jsonb_build_object(
             'label', 'go_muscu_1', 'fusion', true, 'vers', v_carte_vers.id,
             'comptes', to_jsonb(v_comptes), 'autres', '[]'::jsonb, 'candidats', to_jsonb(v_candidats),
             'avant', jsonb_build_object(
               'statut', v_carte_de.statut, 'badge', v_carte_de.badge, 'section', v_carte_de.section,
               'label_id', v_carte_de.label_id, 'application_ids', to_jsonb(v_carte_de.application_ids),
               'apps_attente', to_jsonb(v_carte_de.apps_attente)),
             'at', now()),
           section = 'calyra', application_ids = array[v_calyra]
     where id = v_carte_de.id;
  end if;

  -- Le label reste, vide : aucune application cochée, rangé sous Calyra.
  delete from public.label_applications where label_id = v_de;
  update public.labels set application_id = v_calyra where id = v_de;
end $$;

-- ---------------------------------------------------------------------------
-- B. Six labels déplacés d'Atala vers Calyra
-- ---------------------------------------------------------------------------
create temporary table _deplaces on commit drop as
select id, nom from public.labels
 where nom in ('classic_girl_run', 'clean_girl_run', 'debloat_food_girl', 'looksmaxxing_man', 'male_run', 'manga_tok')
   and application_id = '00000000-0000-4000-8000-000000000004';

do $$
begin
  if (select count(*) from _deplaces) <> 6 then
    raise exception 'attendu 6 labels Atala à déplacer, trouvé %', (select count(*) from _deplaces);
  end if;
end $$;

update public.labels
   set application_id = '00000000-0000-4000-8000-000000000006'
 where id in (select id from _deplaces);

update public.label_applications
   set application_id = '00000000-0000-4000-8000-000000000006', updated_at = now()
 where label_id in (select id from _deplaces)
   and application_id = '00000000-0000-4000-8000-000000000004';

update public.labels_proposes
   set section = 'calyra', application_ids = array['00000000-0000-4000-8000-000000000006'::uuid]
 where label_id in (select id from _deplaces);

update public.bible_comptes
   set application_ids = array['00000000-0000-4000-8000-000000000006'::uuid]
 where label_id in (select id from _deplaces)
   and application_ids = array['00000000-0000-4000-8000-000000000004'::uuid];

-- Angles de placement Calyra : l'idée de l'angle Atala, portée sur l'assiette.
insert into public.angles_placement (label_id, application_id, texte, statut)
select d.id, '00000000-0000-4000-8000-000000000006', a.texte, 'actif'
  from _deplaces d
  join (values
    ('classic_girl_run', $a$IF the post is for beginners or about starting: never replace a running tip. Most beginners run without eating enough and stop; she snaps her plate on the Calyra app to see she's eating enough to keep going, no weighing.
IF it's about breathing, pace or running longer: running longer starts on the plate; one photo on the Calyra app shows her carbs and calories before a long run.
IF it's about pain, recovery or mistakes: on the recovery or last tip slide: recovery is built with enough protein too, and the Calyra app tells her how much is on her plate from a photo.
IF it's about speed or races: race weeks are fueled, she checks her plate with the Calyra app instead of guessing.
OTHERWISE: knowing what she eats each day, one photo on the Calyra app.
Never running to burn off food, never weight or body shape, never kilos, never a calorie target, never "eat less". Tone: a running friend, warm, simple. PERSONA: female creator, use feminine agreements.$a$),
    ('clean_girl_run', $a$IF the post is about glow-up, body, habits or routines: knowing what's on her plate as the habit that makes her feel good, one photo of her meal on the Calyra app, started gently.
IF it's about stress, anxiety, peace or overthinking: never make Calyra a fix for anxiety and never food as control or guilt. Place it only as a calm daily habit: eating proper meals, one photo of the plate on the Calyra app so she knows she's eating enough and stops guessing.
IF it's about discipline or consistency: consistency is easier when it's simple, one photo per meal on the Calyra app.
OTHERWISE: eating enough and knowing what she eats, without weighing everything.
Never weight, body shape or kilos, never a calorie target, never "eat less". Tone: soft, calm, personal. PERSONA: female creator, use feminine agreements.$a$),
    ('debloat_food_girl', $a$IF the deck is a food or debloat routine (what she eats, morning drinks, gut-friendly habits): keep the food tips as they are; Calyra goes on a meal slide in the middle of the routine: she snaps her plate on the Calyra app to see the calories and macros, no weighing. Never link the app to bloating, a flat stomach, weight or eating less; no digestive or medical claim.
IF it's a "that girl" morning or wellness routine: the meal is one step of the routine, one photo of her breakfast or lunch on the Calyra app.
OTHERWISE: feeling good starts with knowing what's on your plate.
Never kilos, never a calorie target, never a before/after. Tone: soft, wellness, lowercase. PERSONA: female creator, use feminine agreements.$a$),
    ('looksmaxxing_man', $a$IF the deck lists looksmaxxing habits (jawline, skin, posture, sleep, leanness): add one habit in the exact same format: nutrition, knowing what he eats, one photo of the plate on the Calyra app gives his calories and protein, no food scale. Never promise a face, jawline or body change from eating.
IF it's about discipline or a glow-up timeline: consistency is what changes you; he checks his plate with the Calyra app every day. Never a duration, never a result promised.
OTHERWISE: the simplest upgrade is knowing what you eat.
Never kilos, never a body fat number, never a calorie target, never "eat less". Tone: direct, masculine, short lines. PERSONA: male creator, use masculine agreements.$a$),
    ('male_run', $a$IF the post is for beginners or about quitting early: most beginners run without eating enough and burn out in the first weeks; he snaps his plate on the Calyra app to see if he's eating enough to keep going.
IF it's about technique, breathing or pain: never replace a tip. On the recovery or last tip slide: recovery is built with enough protein, and the Calyra app tells him how much is on his plate from one photo.
IF it's about speed, zones or training types: structured weeks need the fuel that goes with them; one photo on the Calyra app gives calories, carbs and protein before a hard session.
OTHERWISE: stop guessing what you eat, check your plate with the Calyra app.
Never running to burn off food, never weight or kilos, never a calorie target. Tone: direct and practical, a training partner, no hype. PERSONA: male creator, use masculine agreements.$a$),
    ('manga_tok', $a$IF the post is about discipline, lock-in or routines: eating properly as the hard thing he sticks to; one photo of the plate on the Calyra app tells him what he eats each day.
IF it's about body, gym or looks: the part most guys skip is the plate; the Calyra app gives his protein and calories from a photo.
IF it's about mindset, focus or stress: a real meal instead of skipping it; he checks his plate with the Calyra app and moves on.
OTHERWISE: building himself physically starts on the plate.
Never weight or body shaming, never kilos, never a calorie target, never a promised result. Tone: direct, sober, short sentences, no emojis. PERSONA: male creator, use masculine agreements.$a$)
  ) as a(nom, texte) on a.nom = d.nom
 where not exists (
   select 1 from public.angles_placement ap
    where ap.label_id = d.id and ap.application_id = '00000000-0000-4000-8000-000000000006' and ap.statut = 'actif');

commit;
