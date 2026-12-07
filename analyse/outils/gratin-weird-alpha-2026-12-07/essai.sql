-- Essai à blanc de 0997 (gratin), à lancer par qui applique, AVANT d'appliquer pour de vrai.
-- Tout se passe dans une transaction annulée : le réglage, la fonction patchée et le tirage
-- « ombre » (bleo_runs, bleo_ombre_passages) disparaissent au rollback.
-- Prérequis : rien ne tire en même temps (pas pendant le tirage de 14 h).

begin;

-- 1) Le tirage tel qu'il est aujourd'hui, pour le jour visé (demain, heure de Paris).
select 'avant' as essai, r - 'run_id' as resume from public.bleo_tirage(null, 'ombre') r;
create temp table essai_avant on commit drop as
select o.* from bleo_ombre_passages o
 where o.run_id = (select id from bleo_runs order by demarre_le desc limit 1);

-- 2) Appliquer 0997 (coller ici le contenu de 0997_bleo_gratin.sql), puis retirer.
-- \i analyse/outils/gratin-weird-alpha-2026-12-07/0997_bleo_gratin.sql
select 'apres' as essai, r -> 'gratin' as gratin, r - 'run_id' as resume from public.bleo_tirage(null, 'ombre') r;
create temp table essai_apres on commit drop as
select o.* from bleo_ombre_passages o
 where o.run_id = (select id from bleo_runs order by demarre_le desc limit 1);

-- 3) Les créneaux weird_alpha avant et après, par catégorie et fraîcheur du dernier 10 k.
--    Attendu après : plus de « jamais 10 k » hors relâche hors_gratin, plus de test de podz,
--    au plus un test par import.
select x.essai, x.categorie, coalesce(x.relache, '-') relache,
       case when (select max(p.publie_at) from passages p where p.contenu_id = x.contenu_id and p.vues >= 10000)
                 >= now() - interval '30 days' then '10 k < 30 j'
            when exists (select 1 from passages p where p.contenu_id = x.contenu_id and p.vues >= 10000) then '10 k ancien'
            else 'jamais 10 k' end fraicheur,
       count(*) n
  from (select 'avant' essai, * from essai_avant union all select 'apres', * from essai_apres) x
  join labels l on l.id = x.label_id and l.nom = 'weird_alpha'
 group by 1, 2, 3, 4 order by 1 desc, 2, 3, 4;

-- 4) Les autres comptes ne bougent presque pas (même graine). Quelques créneaux alpha_male peuvent
--    changer : les comptes weird_alpha qui ont aussi alpha_male y prennent plus de créneaux, et le
--    budget de famille est commun. `creneaux_vides` du résumé ne doit pas monter.
select count(*) as creneaux_changes_hors_comptes_weird_alpha
  from essai_avant a
  full join essai_apres b on b.compte_id = a.compte_id and b.creneau = a.creneau
 where a.contenu_id is distinct from b.contenu_id
   and coalesce(a.compte_id, b.compte_id) not in (
         select cl.compte_id from compte_labels cl join labels l on l.id = cl.label_id where l.nom = 'weird_alpha');

rollback;
