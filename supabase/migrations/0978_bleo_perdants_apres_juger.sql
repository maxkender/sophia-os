-- 0978 : BLEO, dans un label 100 % podz, un contenu à juger passe avant un perdant (go de Max le 5/12, P80).
--
-- Plan du 6/12 : 56 tests contre 84 dans les labels 100 % podz, tous perdus dans quatre jeunes labels
-- Artura (dorian_art 8 → 0, thinkuke_art 19 → 7, scilla_art 10 → 3, charl 2 → 1). Leurs premiers
-- contenus venaient d'être jugés perdants, et le tirage prend un perdant dès le repli 0 (file `valeur`,
-- catégorie non_gagnant_neuve), alors qu'un contenu à juger n'arrive qu'au repli 4 (`hors_file`, 0645).
-- Leur file normale ne place presque rien : jusqu'au 5/12, leurs tests passaient par `hors_file`.
-- Dans ces labels, le podz est la seule source de gagnants : dorian_art ne testait plus rien.
--
-- Nouvel ordre des replis du tirage, pour un créneau de la file `valeur` :
--   0 à 3 comme avant, sans les perdants des labels 100 % podz ;
--   4 `hors_file` : un contenu à juger peut prendre le créneau (perdants des labels 100 % podz exclus) ;
--   5 `perdant` (nouveau) : les perdants des labels 100 % podz, garde-fous comme au repli 4
--     (budget, couverture et famille relâchés ; le même contenu reste interdit sur le compte
--     à moins de `meme_contenu_jours`) ;
--   6 `tout` (avant : 5) : un contenu déjà posté sur le compte peut revenir, jamais le même jour (D47).
-- Perdant = verdict `non_gagnant`. Label 100 % podz = `labels_100_podz`. Les autres labels ne changent pas.
--
-- Réglage : `reglages.bleo.valeur.perdants_cent_apres_juger` (true). Clé absente ou false : le repli 5
-- est sauté et la table des perdants reste vide, donc le tirage d'avant, à l'identique.
-- Le rapport du soir (`bleo_rapport`) accepte `perdant` là où la famille et la couverture sont relâchées.
--
-- Retour arrière : mettre `valeur.perdants_cent_apres_juger` à false (ou retirer la clé).

update public.reglages
   set valeur = jsonb_set(valeur, '{valeur,perdants_cent_apres_juger}', 'true'::jsonb)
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
      raise exception '0978 : % : bloc % trouvé % fois (attendu 1), rien n''est changé', p_fn, i, n;
    end if;
    d := replace(d, p_paires[2 * i - 1], p_paires[2 * i]);
  end loop;
  execute d;
end;
$function$;

-- Le tirage.
select pg_temp.bleo_patcher('public.bleo_tirage(date, text)'::regprocedure, array[
$a$v_niveau integer;$a$,
$b$v_niveau integer;
  v_perdant_apres boolean;$b$,

$a$v_dernieres := coalesce(array(select lower(x) from jsonb_array_elements_text(reg->'file_juger'->'langues_test'->'dernieres') x), '{}');$a$,
$b$v_dernieres := coalesce(array(select lower(x) from jsonb_array_elements_text(reg->'file_juger'->'langues_test'->'dernieres') x), '{}');
  -- 0978 : dans un label 100 % podz, un perdant ne vient qu'après les contenus à juger (repli 5).
  v_perdant_apres := coalesce((reg->'valeur'->>'perdants_cent_apres_juger')::boolean, false);$b$,

$a$create index on bt_val (famille_id, langue);$a$,
$b$create index on bt_val (famille_id, langue);

  -- 0978 : les perdants des labels 100 % podz (vide sans le réglage).
  create temp table bt_perdant_cent on commit drop as
  select distinct v.contenu_id
    from bt_val v
   where v_perdant_apres and v.verdict = 'non_gagnant'
     and exists (select 1 from contenu_labels xl join labels_100_podz z on z.label_id = xl.label_id
                  where xl.contenu_id = v.contenu_id);
  alter table bt_perdant_cent add primary key (contenu_id);$b$,

$a$for niveau in 0..5 loop$a$,
$b$for niveau in 0..6 loop
        -- 0978 : le repli 5 (perdants des labels 100 % podz) n'existe qu'avec le réglage.
        continue when niveau = 5 and not v_perdant_apres;$b$,

$a$and (v.etat = 'juge' or (niveau >= 4 and v.etat = 'a_juger')) and v.valeur > 0$a$,
$b$and (v.etat = 'juge' or (niveau >= 4 and v.etat = 'a_juger')) and v.valeur > 0
             -- 0978 : un perdant d'un label 100 % podz ne vient qu'au repli 5, après les contenus à juger.
             and (niveau >= 5 or not exists (select 1 from bt_perdant_cent pc where pc.contenu_id = v.contenu_id))$b$,

$a$case when niveau >= 5 then 1 else v_j_contenu end$a$,
$b$case when niveau >= 6 then 1 else v_j_contenu end$b$,

$a$when 4 then 'hors_file'$a$,
$b$when 4 then 'hors_file' when 5 then 'perdant'$b$
]);

-- Le rapport du soir : au repli `perdant`, la famille et la couverture sont relâchées.
select pg_temp.bleo_patcher('public.bleo_rapport(date)'::regprocedure, array[
$a$q.meme_theme and coalesce(q.relache, '') not in ('budget+couverture+famille', 'hors_file', 'tout')$a$,
$b$q.meme_theme and coalesce(q.relache, '') not in ('budget+couverture+famille', 'hors_file', 'perdant', 'tout')$b$,

$a$q.meme_couverture and coalesce(q.relache, '') not in ('budget+couverture', 'budget+couverture+famille', 'hors_file', 'tout')$a$,
$b$q.meme_couverture and coalesce(q.relache, '') not in ('budget+couverture', 'budget+couverture+famille', 'hors_file', 'perdant', 'tout')$b$
]);
