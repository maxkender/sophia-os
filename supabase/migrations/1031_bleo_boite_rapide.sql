-- 1031 : la boîte BLEO rapide (09/12). ✅ Appliquée le 2026-12-09.
-- bleo_boite_posts tombait en statement timeout (57014) : la vue bleo_boite comptait, pour chacune
-- des ~1 000 familles gagnantes, les passages des 7 jours de son thème et de son label en relisant
-- tout `sept` (2 × 928 parcours de 10 000 lignes), et cherchait ses enfants en relisant `enfants`.
-- Même résultat, mais les comptes sont faits une fois (sept_theme, sept_label) et joints,
-- les enfants joints aussi, et le thème lu par jointure au lieu de bleo_theme_famille() par ligne.
create or replace view public.bleo_boite as
with reg as (
  select reglages.valeur from reglages where reglages.cle = 'bleo'
), dixk_cfg as (
  select coalesce(((reg.valeur -> 'boite') ->> 'dix_k_seulement')::boolean, false) as actif,
         coalesce(((reg.valeur -> 'verdict') ->> 'vues')::numeric, 10000::numeric) as vues
    from reg
), cent as (
  select z.label_id from labels_100_podz z
), dixk as (
  select distinct p.contenu_id, c.famille_id
    from passages p
    join contenus c on c.id = p.contenu_id
    cross join dixk_cfg d
   where d.actif and p.vues::numeric >= d.vues and not coalesce(p.est_rappel, false)
), fam as (
  select f_1.id, f_1.label_id, f_1.accroche_norm, f_1.racine_contenu_id, f_1.verdict, f_1.verdict_le,
         f_1.close, f_1.close_le, f_1.created_at,
         coalesce(f_1.theme_id, f_1.id) as theme_id,
         (f_1.label_id in (select cent.label_id from cent)) as cent
    from bleo_familles f_1
    join labels l on l.id = f_1.label_id
   where f_1.verdict = 'gagnante' and not f_1.close
     and (not (select d.actif from dixk_cfg d)
          or f_1.label_id in (select cent.label_id from cent)
          or f_1.id in (select dixk.famille_id from dixk))
), enfants as (
  select z.parent, count(*) as n
    from (select c.parent_bleo_id as parent
            from contenus c
           where c.parent_bleo_id is not null and c.statut <> 'rejete'
          union all
          select pl.parent_contenu_id
            from pod_livraisons pl
           where pl.parent_contenu_id is not null and pl.statut = 'a_valider') z
   group by z.parent
), sept as (
  select coalesce(bf.theme_id, bf.id, c.famille_id) as theme_id, cl.label_id
    from passages p
    join contenus c on c.id = p.contenu_id
    left join bleo_familles bf on bf.id = c.famille_id
    join contenu_labels cl on cl.contenu_id = p.contenu_id
   where p.date_publication_prevue >= ((now() at time zone 'Europe/Paris')::date - 6)
     and p.date_publication_prevue <= (now() at time zone 'Europe/Paris')::date
     and not coalesce(p.est_rappel, false)
), sept_theme as (
  select s.theme_id, count(*) as n from sept s group by s.theme_id
), sept_label as (
  select s.label_id, count(*) as n from sept s group by s.label_id
), budget as (
  select fam.id as famille_id,
         coalesce(st.n, 0)::numeric >= greatest(((reg.valeur -> 'garde_fous') ->> 'budget_plancher')::numeric,
                                                (((reg.valeur -> 'garde_fous') ->> 'budget_famille')::numeric) * coalesce(sl.n, 0)::numeric) as au_budget
    from fam
    cross join reg
    left join sept_theme st on st.theme_id = fam.theme_id
    left join sept_label sl on sl.label_id = fam.label_id
), g1 as (
  select fam.label_id, fam.id as famille_id, 'g1'::text as sorte, fam.racine_contenu_id as parent_contenu_id,
         coalesce(e.n, 0::bigint) as faites, fam.verdict_le
    from fam
    left join enfants e on e.parent = fam.racine_contenu_id
), g2 as (
  select fam.label_id, fam.id as famille_id, 'g2'::text as sorte, c.id as parent_contenu_id,
         coalesce(e.n, 0::bigint) as faites, fam.verdict_le
    from fam
    join contenus c on c.famille_id = fam.id and c.generation = 1 and c.statut = 'valide' and c.verdict = 'gagnant'
    left join enfants e on e.parent = c.id
   where not (select d.actif from dixk_cfg d) or fam.cent or c.id in (select dixk.contenu_id from dixk)
), tout as (
  select g1.label_id, g1.famille_id, g1.sorte, g1.parent_contenu_id, g1.faites, g1.verdict_le from g1
  union all
  select g2.label_id, g2.famille_id, g2.sorte, g2.parent_contenu_id, g2.faites, g2.verdict_le
    from g2
   where (select ((reg.valeur -> 'boite') ->> 'generation_max')::integer from reg) >= 2
), ouvertes as (
  select t.label_id, t.famille_id, t.sorte, t.parent_contenu_id, t.faites, t.verdict_le, b.au_budget, fam.theme_id,
         not exists (select 1 from contenus c2 where c2.famille_id = t.famille_id and c2.generation > 0) as jamais_declinee
    from tout t
    join budget b on b.famille_id = t.famille_id
    join fam on fam.id = t.famille_id
   where t.faites < (select ((reg.valeur -> 'boite') ->> 'declinaisons_par_parent')::integer from reg)
), une as (
  select o.label_id, o.famille_id, o.sorte, o.parent_contenu_id, o.faites, o.verdict_le, o.au_budget, o.theme_id,
         o.jamais_declinee,
         row_number() over (partition by o.theme_id
                            order by (o.sorte = 'g2') desc, o.faites, o.verdict_le desc nulls last, o.parent_contenu_id) as k
    from ouvertes o
)
select u.label_id, u.famille_id, coalesce(f.accroche_norm, pc.titre) as accroche, u.sorte, u.parent_contenu_id,
       u.faites, u.verdict_le, u.au_budget,
       row_number() over (partition by u.label_id
                          order by u.au_budget, (u.sorte = 'g2') desc, u.jamais_declinee desc,
                                   u.verdict_le desc nulls last, u.parent_contenu_id) as rang,
       case u.sorte when 'g1' then 'identique' else 'reformulee' end as accroche_attendue
  from une u
  join bleo_familles f on f.id = u.famille_id
  left join contenus pc on pc.id = u.parent_contenu_id
 where u.k = 1;
