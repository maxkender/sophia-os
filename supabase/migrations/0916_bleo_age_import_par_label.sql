-- 0916 : BLEO, file à juger : âge limite des imports par label.
--
-- Décision d'Adrien du 02/12 (analyse/rapports/2026-12-02-labels.md). Depuis 0660, un
-- import arrivé depuis plus de `file_juger.age_max_import_jours` (30) jours n'est plus
-- testé. Sur un label d'import pur dont la file à juger est pleine, un import attend
-- son tour sans que personne ne l'ait écarté : History a 173 imports à tester pour
-- 8 tests par jour (43 jours d'attente), psychologiefaits 203 pour 8 (50 jours). Les
-- plus anciens ont 15 et 18 jours : ils seraient gelés à partir de la mi-décembre.
-- Ces deux labels sont les meilleurs de la flotte (37,8 % et 60,6 % de posts à
-- 10 000 vues, posts mûrs du 15 au 29/11).
--
-- `file_juger.age_max_import_jours_labels` : l'âge limite des imports d'un label, par
-- slug, à la place du global. History et psychologiefaits à 60 jours. Le plafond de
-- tests (`part_max`, 30 % des créneaux du label) ne change pas.
--
-- La clé est facultative : sans elle, le tirage se comporte comme avant. Seule
-- `bleo_tirage` lit ce réglage.
--
-- Retour arrière : retirer la clé de `reglages.bleo.file_juger` (effet au tirage
-- suivant) ; la fonction peut rester.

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
      raise exception '0916 : % : bloc % trouvé % fois (attendu 1), rien n''est changé', p_fn, i, n;
    end if;
    d := replace(d, p_paires[2 * i - 1], p_paires[2 * i]);
  end loop;
  execute d;
end;
$function$;

select pg_temp.bleo_patcher('public.bleo_tirage(date, text)'::regprocedure, array[
$a$          or c.created_at >= now() - make_interval(days => v_age_max_import));$a$,
$b$          -- 0916 : âge limite propre au label (file_juger.age_max_import_jours_labels), sinon le global.
          or c.created_at >= now() - make_interval(days => coalesce(
               (select max((reg->'file_juger'->'age_max_import_jours_labels'->>l.slug)::int)
                  from contenu_labels cl join labels l on l.id = cl.label_id
                 where cl.contenu_id = c.id), v_age_max_import)));$b$
]);

update public.reglages
   set valeur = jsonb_set(valeur, '{file_juger,age_max_import_jours_labels}',
                          '{"history": 60, "psychologiefaits": 60}'::jsonb)
 where cle = 'bleo';
