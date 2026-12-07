-- 0988 : BLEO, au tirage, les remakes des posts récents d'abord, et les reposts avant les full tests
-- (go de Max le 6/12, P88).
--
-- Après 0987, le plan du 7/12 gardait 84 full tests et 23 remakes de posts de plus de 60 jours (certains
-- de janvier 2025) : le tirage ne regardait pas la date du post d'origine, et il testait les full tests
-- livrés avant 0986 même quand le podz avait encore des dizaines de posts prouvés à refaire.
--
-- (1) Les plus récents d'abord. Parmi les remakes des podz, ceux d'un post de moins de
--     `podz.remakes_d_abord.recents_jours` (60) jours passent en premier, puis les autres remakes ;
--     dans chaque rang, du plus vu au moins vu (`contenus.vues_source`), comme la liste des podz (0986).
--     La date du post d'origine vient de son identifiant TikTok (les 32 premiers bits sont l'heure de
--     publication), lu dans `contenus.source_url`, ou dans le `remake_de` déclaré en voie 1.
--     Rangs : remake récent (0), autre remake (1), déclinaison ou reprise (2), full test et le reste (3).
--     Au repli `hors_file` des labels 100 % podz : poids 100 000, 10 000, 100 et 1.
-- (2) Les reposts avant les full tests. Dans la file à juger, un full test n'est plus placé quand son
--     podz a encore des posts prouvés à refaire (`podz_remakes(null).restants > 0`) et que son label a
--     au moins `file_juger.full_tests_apres_refaire_gagnants_min` (5) gagnants à reposter. Le créneau
--     revient au reste du plan : la récolte d'abord. S'il n'y a rien à reposter sur ce compte, le repli
--     `hors_file` peut encore placer un contenu à juger (un remake d'abord, le full test en dernier),
--     plutôt qu'un perdant ou un contenu déjà posté. Les labels sans gagnant gardent leurs full tests.
--
-- Réglages : `file_juger.podz_remakes_d_abord` (0987, true) porte aussi (1) ;
-- `file_juger.full_tests_apres_refaire` (true) et `file_juger.full_tests_apres_refaire_gagnants_min` (5).
--
-- Retour arrière : (2) `file_juger.full_tests_apres_refaire` à false ; (1) et 0987 ensemble :
-- `file_juger.podz_remakes_d_abord` à false.
--
-- ✅ Appliquée le 2026-12-06 à 23 h 34 (heure de Paris, MCP), sur go de Max.

update public.reglages
   set valeur = jsonb_set(jsonb_set(valeur, '{file_juger,full_tests_apres_refaire}', 'true'::jsonb),
                          '{file_juger,full_tests_apres_refaire_gagnants_min}', '5'::jsonb)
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
      raise exception '0988 : % : bloc % trouvé % fois (attendu 1), rien n''est changé', p_fn, i, n;
    end if;
    d := replace(d, p_paires[2 * i - 1], p_paires[2 * i]);
  end loop;
  execute d;
end;
$function$;

-- Le tirage.
select pg_temp.bleo_patcher('public.bleo_tirage(date, text)'::regprocedure, array[
$a$v_remakes_dabord boolean;$a$,
$b$v_remakes_dabord boolean;
  v_recents_jours integer;
  v_ft_apres_refaire boolean;
  v_ft_gagnants_min integer;$b$,

$a$v_remakes_dabord := coalesce((reg->'file_juger'->>'podz_remakes_d_abord')::boolean, false);$a$,
$b$v_remakes_dabord := coalesce((reg->'file_juger'->>'podz_remakes_d_abord')::boolean, false);
  -- 0988 : les remakes des posts récents d'abord (la fenêtre des podz), et pas de full test dans la
  -- file à juger tant que le podz a des posts prouvés à refaire et que le label a des gagnants.
  v_recents_jours := coalesce((reg->'podz'->'remakes_d_abord'->>'recents_jours')::int, 60);
  v_ft_apres_refaire := coalesce((reg->'file_juger'->>'full_tests_apres_refaire')::boolean, false);
  v_ft_gagnants_min := coalesce((reg->'file_juger'->>'full_tests_apres_refaire_gagnants_min')::int, 5);$b$,

$a$-- 0987 : le rang du type : remake (0), déclinaison ou reprise (1), full test et le reste (2).
         case when c.type_bleo = 'remake'
                or c.id in (select pl.contenu_id from pod_livraisons pl where pl.transcription ? 'remake_de') then 0
              when c.type_bleo in ('declinaison', 'reprise') then 1
              else 2 end as rang_type,$a$,
$b$-- 0987, 0988 : le rang du type : remake d'un post récent (0), autre remake (1), déclinaison ou
         -- reprise (2), full test et le reste (3). La date du post d'origine vient de son identifiant TikTok.
         case when c.type_bleo = 'remake'
                or c.id in (select pl.contenu_id from pod_livraisons pl where pl.transcription ? 'remake_de')
              then case when to_timestamp(((substring(coalesce(c.source_url, '') || ' ' || coalesce(
                                   (select pl.transcription -> 'remake_de' ->> 'tiktok_id' from pod_livraisons pl
                                     where pl.contenu_id = c.id and pl.transcription ? 'remake_de' limit 1), '')
                                 from '([0-9]{18,20})'))::numeric / 4294967296)::bigint)
                             >= now() - make_interval(days => v_recents_jours) then 0 else 1 end
              when c.type_bleo in ('declinaison', 'reprise') then 2
              else 3 end as rang_type,
         coalesce(c.vues_source, 0) as vues_source,
         c.pod,$b$,

$a$max(case t.rang_type when 0 then 10000 when 1 then 100 else 1 end)::numeric as poids$a$,
$b$max(case t.rang_type when 0 then 100000 when 1 then 10000 when 2 then 100 else 1 end)::numeric as poids$b$,

$a$where v_remakes_dabord and t.est_podz and t.rang_type < 2$a$,
$b$where v_remakes_dabord and t.est_podz and t.rang_type < 3$b$,

$a$alter table bt_rang_type add primary key (contenu_id);$a$,
$b$alter table bt_rang_type add primary key (contenu_id);

  -- 0988 : les full tests que la file à juger laisse de côté : leur podz a encore des posts prouvés à
  -- refaire et leur label a des gagnants à reposter (vide sans le réglage).
  create temp table bt_ft_sautes on commit drop as
  with refaire as (select r.pod from public.podz_remakes(null) r where r.restants > 0),
       gagnants as (select v.label_id from bt_val v where v.verdict = 'gagnant'
                     group by v.label_id having count(distinct v.contenu_id) >= v_ft_gagnants_min)
  select distinct t.contenu_id
    from bt_tests t
   where v_ft_apres_refaire and t.est_podz and t.rang_type = 3
     and t.pod in (select pod from refaire)
     and t.label_id in (select label_id from gagnants);
  alter table bt_ft_sautes add primary key (contenu_id);$b$,

$a$for rt in select * from bt_tests where besoin > 0$a$,
$b$for rt in select * from bt_tests where besoin > 0
            -- 0988 : un full test dont le podz a encore des posts à refaire laisse le créneau aux reposts.
            and not exists (select 1 from bt_ft_sautes s where s.contenu_id = bt_tests.contenu_id)$b$,

$a$case when v_remakes_dabord and est_podz then rang_type else 0 end,$a$,
$b$case when v_remakes_dabord and est_podz then rang_type else 0 end,
                     -- 0988 : parmi les remakes, du plus vu au moins vu (le post d'origine).
                     case when v_remakes_dabord and est_podz and rang_type <= 1 then -vues_source else 0 end,$b$
]);
