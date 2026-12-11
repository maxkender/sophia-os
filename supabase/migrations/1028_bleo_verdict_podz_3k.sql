-- 1028 : dans les labels 100 % podz, un contenu est gagnant dès qu'un de ses posts fait 3 000 vues ; la règle
-- « r >= 2 » (2 fois la médiane du compte) n'y compte plus (décision de Max du 8/12).
--
-- POURQUOI (analyse du 8/12, 434 contenus de labels 100 % podz sur 100 jours, verdict sur leurs 2 posts de test,
-- résultat lu sur leurs reposts suivants, période coupée en deux) :
--   * aujourd'hui (un post à r >= 2, ou 10 k) : 100 / 73 gagnants ; vues moyennes de leurs reposts 2 748 / 2 970,
--     contre 1 276 / 1 328 pour les autres ;
--   * un post à 3 k : 97 / 59 gagnants ; reposts 2 759 / 3 390, contre 1 303 / 1 316 ; 26 % de leurs reposts à 3 k
--     ou plus sur la période récente, contre 7 % ;
--   * garder r >= 2 en plus (même sur les 2 posts) n'ajoute qu'un gagnant ; 5 k trie mieux mais n'en garde que 33.
--   Défaut connu : les posts de test anglais atteignent 3 k moins souvent (7 % contre 26 % en allemand), mais un
--   contenu est testé dans deux langues : 25 % des contenus testés en anglais gagnent, 28 % des autres.
--
-- CE QUI CHANGE (bleo_nuit, verdict des familles et des contenus) : pour une famille ou un contenu d'un label
-- 100 % podz, gagnant = un passage mûr à `reglages.bleo.verdict.vues_cent_podz` vues (3 000) ou plus. Le reste ne
-- change pas : non gagnant après `passages_min_non_gagnant` (2) passages mûrs sans gagner ; labels mixtes : 10 k,
-- ou r >= 2 confirmé sur 2 passages.
-- Les gagnants d'avant restent gagnants (choix de Max : 79 contenus de podz gagnants sans avoir jamais fait 3 k,
-- 526 récoltes) : la nuit ne révise jamais un verdict gagnant.
--
-- Retour arrière : retirer la clé (`update reglages set valeur = valeur #- '{verdict,vues_cent_podz}' where
-- cle = 'bleo'`) rend la règle d'avant, sans toucher à la fonction.

set lock_timeout = '5s';

update public.reglages
   set valeur = jsonb_set(valeur, '{verdict,vues_cent_podz}', '3000'::jsonb), updated_at = now()
 where cle = 'bleo';

do $patch$
declare
  d text := pg_get_functiondef('public.bleo_nuit(boolean)'::regprocedure);
  remplacements text[][] := array[
    [$a$  v_cent uuid[];
$a$,
     $b$  v_cent uuid[];
  v_seuil_cent numeric;
$b$],
    [$a$  v_cent := array(select z.label_id from labels_100_podz z);
$a$,
     $b$  v_cent := array(select z.label_id from labels_100_podz z);
  -- 1028 : dans les labels 100 % podz, gagnant = un passage à vues_cent_podz (3 000) ; r ne compte plus.
  -- Clé absente : la règle d'avant.
  v_seuil_cent := (reg->'verdict'->>'vues_cent_podz')::numeric;
$b$],
    [$a$           (bool_or(vues >= v_seuil_vues)
            or count(*) filter (where r >= v_seuil_r)
               >= case when famille_id in (select bf.id from bleo_familles bf where bf.label_id = any(v_cent))
                       then 1 else v_r_passages end) as gagne,$a$,
     $b$           (case when v_seuil_cent is not null
                      and famille_id in (select bf.id from bleo_familles bf where bf.label_id = any(v_cent))
                 then bool_or(vues >= v_seuil_cent)
                 else bool_or(vues >= v_seuil_vues)
                      or count(*) filter (where r >= v_seuil_r)
                         >= case when famille_id in (select bf.id from bleo_familles bf where bf.label_id = any(v_cent))
                                 then 1 else v_r_passages end end) as gagne,$b$],
    [$a$           (bool_or(p.vues >= v_seuil_vues)
            or count(*) filter (where p.r >= v_seuil_r)
               >= case when p.contenu_id in (select xl.contenu_id from contenu_labels xl where xl.label_id = any(v_cent))
                       then 1 else v_r_passages end) as gagne,$a$,
     $b$           (case when v_seuil_cent is not null
                      and p.contenu_id in (select xl.contenu_id from contenu_labels xl where xl.label_id = any(v_cent))
                 then bool_or(p.vues >= v_seuil_cent)
                 else bool_or(p.vues >= v_seuil_vues)
                      or count(*) filter (where p.r >= v_seuil_r)
                         >= case when p.contenu_id in (select xl.contenu_id from contenu_labels xl where xl.label_id = any(v_cent))
                                 then 1 else v_r_passages end end) as gagne,$b$]
  ];
  i integer;
begin
  if position('v_seuil_cent' in d) > 0 then
    raise notice '1028 déjà appliquée à bleo_nuit';
    return;
  end if;
  for i in 1 .. array_length(remplacements, 1) loop
    if position(remplacements[i][1] in d) = 0 then
      raise exception '1028 : passage % introuvable dans bleo_nuit', i;
    end if;
    d := replace(d, remplacements[i][1], remplacements[i][2]);
  end loop;
  execute d;
end
$patch$;
