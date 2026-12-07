-- 0987 : BLEO, au tirage, les remakes des podz passent avant leurs full tests (go de Max le 6/12, P88).
--
-- 0986 fait livrer aux podz leurs remakes d'abord, mais le tirage ne faisait aucune différence entre
-- un remake et un full test (rapport §11.4). Plan du 7/12 (tiré le 6/12 à 14 h) : 101 créneaux de full
-- test, alors qu'environ 157 remakes livrés attendaient d'être jugés hors du plan. Dans la file à juger,
-- les contenus des podz passaient du plus récent au plus ancien, quel que soit leur type ; au repli
-- `hors_file` des labels 100 % podz, le tirage pondéré ne voyait que la valeur (la même pour tous au départ).
--
-- Nouvel ordre, pour les contenus des podz :
--   (1) file à juger (étape 3) : après les imports frais (0976, inchangé), les remakes des podz, puis
--       leurs déclinaisons et reprises (accroche déjà connue du label), puis les full tests et le reste ;
--       dans chaque rang, du plus récent au plus ancien, comme avant ;
--   (2) repli `hors_file` (et au-delà) des labels 100 % podz : un remake à juger pèse 10 000 fois plus
--       qu'un full test, une déclinaison ou une reprise 100 fois plus. Le tirage reste pondéré : un
--       full test ne passe que s'il n'y a plus de remake à placer sur le compte.
-- Remake = `type_bleo = 'remake'` (posé la nuit pour un livré tiré d'un post TikTok), ou une livraison
-- de la voie 1 qui déclare `remake_de` (0986). Les imports et les labels mixtes ne changent pas :
-- les imports frais passent toujours en premier dans la file à juger, et le repli `hors_file` d'un
-- label mixte garde son tirage d'avant.
--
-- Réglage : `reglages.bleo.file_juger.podz_remakes_d_abord` (true). Clé absente ou false : la table
-- des rangs reste vide et le rang n'entre pas dans le tri, donc le tirage d'avant, à l'identique.
--
-- Retour arrière : mettre `file_juger.podz_remakes_d_abord` à false (ou retirer la clé).
--
-- ✅ Appliquée le 2026-12-06 à 19 h 09 (heure de Paris, MCP), sur go de Max.

update public.reglages
   set valeur = jsonb_set(valeur, '{file_juger,podz_remakes_d_abord}', 'true'::jsonb)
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
      raise exception '0987 : % : bloc % trouvé % fois (attendu 1), rien n''est changé', p_fn, i, n;
    end if;
    d := replace(d, p_paires[2 * i - 1], p_paires[2 * i]);
  end loop;
  execute d;
end;
$function$;

-- Le tirage.
select pg_temp.bleo_patcher('public.bleo_tirage(date, text)'::regprocedure, array[
$a$v_perdant_apres boolean;$a$,
$b$v_perdant_apres boolean;
  v_remakes_dabord boolean;$b$,

$a$v_perdant_apres := coalesce((reg->'valeur'->>'perdants_cent_apres_juger')::boolean, false);$a$,
$b$v_perdant_apres := coalesce((reg->'valeur'->>'perdants_cent_apres_juger')::boolean, false);
  -- 0987 : parmi les contenus des podz à juger, les remakes d'abord, puis les déclinaisons.
  v_remakes_dabord := coalesce((reg->'file_juger'->>'podz_remakes_d_abord')::boolean, false);$b$,

$a$(c.pod is not null) as est_podz,$a$,
$b$(c.pod is not null) as est_podz,
         -- 0987 : le rang du type : remake (0), déclinaison ou reprise (1), full test et le reste (2).
         case when c.type_bleo = 'remake'
                or c.id in (select pl.contenu_id from pod_livraisons pl where pl.transcription ? 'remake_de') then 0
              when c.type_bleo in ('declinaison', 'reprise') then 1
              else 2 end as rang_type,$b$,

$a$  -- 0976 : imports frais, puis podz, puis imports plus anciens (sans import_frais_jours : comme avant).$a$,
$b$  -- 0987 : au repli hors_file des labels 100 % podz, le poids d'un remake et d'une déclinaison à juger
  -- (vide sans le réglage).
  create temp table bt_rang_type on commit drop as
  select t.contenu_id, max(case t.rang_type when 0 then 10000 when 1 then 100 else 1 end)::numeric as poids
    from bt_tests t
   where v_remakes_dabord and t.est_podz and t.rang_type < 2
     and exists (select 1 from contenu_labels xl join labels_100_podz z on z.label_id = xl.label_id
                  where xl.contenu_id = t.contenu_id)
   group by t.contenu_id;
  alter table bt_rang_type add primary key (contenu_id);

  -- 0976 : imports frais, puis podz, puis imports plus anciens (sans import_frais_jours : comme avant).$b$,

$a$created_at desc, contenu_id loop$a$,
$b$-- 0987 : parmi les contenus des podz, remakes, puis déclinaisons et reprises, puis full tests.
                     case when v_remakes_dabord and est_podz then rang_type else 0 end,
                     created_at desc, contenu_id loop$b$,

$a$power(v.valeur * case when v.verdict = 'gagnant' then 1 else v_facteur_ng end, v_exposant) as w$a$,
$b$power(v.valeur * case when v.verdict = 'gagnant' then 1 else v_facteur_ng end, v_exposant)
                 -- 0987 : au repli hors_file des labels 100 % podz, un remake d'abord, puis une déclinaison.
                 * case when niveau >= 4 and v.etat = 'a_juger'
                        then coalesce((select r.poids from bt_rang_type r where r.contenu_id = v.contenu_id), 1)
                        else 1 end as w$b$
]);
